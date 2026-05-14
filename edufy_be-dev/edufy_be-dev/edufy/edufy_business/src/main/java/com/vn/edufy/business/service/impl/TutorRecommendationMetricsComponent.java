package com.vn.edufy.business.service.impl;

import lombok.RequiredArgsConstructor;
import io.lettuce.core.RedisReadOnlyException;
import org.springframework.data.redis.RedisSystemException;
import org.springframework.data.redis.core.HashOperations;
import org.springframework.data.redis.core.SessionCallback;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.script.DefaultRedisScript;
import org.springframework.data.redis.core.script.RedisScript;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

import com.vn.edufy.common.constant.DateTimeConstant;
import java.time.Duration;
import java.time.LocalDate;
import java.time.ZonedDateTime;
import java.util.List;

@Component
@RequiredArgsConstructor
public class TutorRecommendationMetricsComponent {

    private static final String KEY_PATTERN_PREFIX = "metrics:tutor:"; // tutorKey = prefix + tutorId + ":" + date
    private static final String SESSION_SET_PATTERN = "metrics:session:%s:%s"; // sessionId:date
    private static final String FIELD_RECOMMENDED = "recommended";
    private static final String FIELD_BOOSTED = "boosted";

    private final StringRedisTemplate redis; // dùng StringRedisTemplate để script nhận ARGV chuẩn

    private static final RedisScript<Long> DEDUPE_AND_INCR_SCRIPT =
            new DefaultRedisScript<>("""
                        local sessionKey = KEYS[1]
                        local ttl = tonumber(ARGV[1])
                        local dateKey = ARGV[2]
                        local prefix = ARGV[3]
                        local fRec = ARGV[4]
                        local fBoost = ARGV[5]
                    
                        for i = 6, #ARGV, 2 do
                            local tutorId = ARGV[i]
                            local boosted = ARGV[i + 1]
                            local tutorKey = prefix .. tutorId .. ":" .. dateKey
                    
                            local added = redis.call('SADD', sessionKey, tutorId)
                            if added == 1 then
                                redis.call('HINCRBY', tutorKey, fRec, 1)
                                if boosted == '1' then
                                    redis.call('HINCRBY', tutorKey, fBoost, 1)
                                end
                                redis.call('EXPIRE', tutorKey, ttl)
                            end
                        end
                    
                        redis.call('EXPIRE', sessionKey, ttl)
                        return 1
                    """, Long.class);

    /**
     * Dedupe theo sessionId: mỗi tutor chỉ được tăng count 1 lần / session / ngày.
     */
    public void recordRecommendations(String sessionId,
                                      List<String> tutorIds,
                                      List<Boolean> boostedFlags) {

        if (tutorIds == null || tutorIds.isEmpty()
                || boostedFlags == null
                || boostedFlags.size() != tutorIds.size()) {
            return;
        }

        String dateKey = LocalDate.now(DateTimeConstant.VIETNAM_ZONE_ID).toString();
        ZonedDateTime tomorrow = LocalDate.now(DateTimeConstant.VIETNAM_ZONE_ID)
                .plusDays(1).atStartOfDay(DateTimeConstant.VIETNAM_ZONE_ID);
        long ttlSeconds = Math.max(
                60,
                tomorrow.toEpochSecond() - ZonedDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID).toEpochSecond()
        );

        if (!StringUtils.hasText(sessionId)) {
            recordWithoutDedupe(dateKey, ttlSeconds, tutorIds, boostedFlags);
            return;
        }

        String sessionKey = SESSION_SET_PATTERN.formatted(sessionId, dateKey);

        // build ARGV: ttl, date, prefix, fields, rồi (tutorId, boostedFlag)...
        Object[] argv = new Object[5 + tutorIds.size() * 2];
        argv[0] = String.valueOf(ttlSeconds);
        argv[1] = dateKey;
        argv[2] = KEY_PATTERN_PREFIX;
        argv[3] = FIELD_RECOMMENDED;
        argv[4] = FIELD_BOOSTED;

        int p = 5;
        for (int i = 0; i < tutorIds.size(); i++) {
            argv[p++] = tutorIds.get(i);
            argv[p++] = Boolean.TRUE.equals(boostedFlags.get(i)) ? "1" : "0";
        }

        try {
            redis.execute(DEDUPE_AND_INCR_SCRIPT, List.of(sessionKey), argv);
        } catch (RedisReadOnlyException | RedisSystemException ex) {
            // Redis replica cannot accept writes; skip metrics
        }
    }

    private void recordWithoutDedupe(String dateKey,
                                     long ttlSeconds,
                                     List<String> tutorIds,
                                     List<Boolean> boostedFlags) {

        if (tutorIds == null || tutorIds.isEmpty() || boostedFlags == null || boostedFlags.size() != tutorIds.size()) {
            return;
        }

        try {
            redis.executePipelined(new SessionCallback<>() {
                @Override
                public Object execute(org.springframework.data.redis.core.RedisOperations operations) {
                    HashOperations hashOps = operations.opsForHash();

                    for (int i = 0; i < tutorIds.size(); i++) {
                        String key = KEY_PATTERN_PREFIX + tutorIds.get(i) + ":" + dateKey;

                        hashOps.increment(key, FIELD_RECOMMENDED, 1L);
                        if (Boolean.TRUE.equals(boostedFlags.get(i))) {
                            hashOps.increment(key, FIELD_BOOSTED, 1L);
                        }

                        operations.expire(key, Duration.ofSeconds(ttlSeconds));
                    }
                    return null;
                }
            });
        } catch (RedisReadOnlyException | RedisSystemException ex) {
            // Redis replica cannot accept writes; skip metrics
        }
    }


    public TutorRecommendationMetrics getTodayMetrics(String tutorId) {
        if (tutorId == null) return TutorRecommendationMetrics.empty();
        String key = KEY_PATTERN_PREFIX + tutorId + ":" + LocalDate.now(DateTimeConstant.VIETNAM_ZONE_ID);

        List<Object> values = redis.opsForHash()
                .multiGet(key, List.of(FIELD_RECOMMENDED, FIELD_BOOSTED));

        long recommended = parseLong(values.get(0));
        long boosted = parseLong(values.get(1));
        return new TutorRecommendationMetrics(recommended, boosted);
    }

    private long parseLong(Object value) {
        if (value == null) return 0L;
        try {
            return Long.parseLong(value.toString());
        } catch (NumberFormatException ex) {
            return 0L;
        }
    }

    public record TutorRecommendationMetrics(long recommendedCount, long boostedCount) {
        public static TutorRecommendationMetrics empty() {
            return new TutorRecommendationMetrics(0L, 0L);
        }
    }
}
