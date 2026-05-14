package com.vn.edufy.business.service.impl;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import io.lettuce.core.RedisReadOnlyException;
import org.springframework.data.redis.RedisSystemException;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

import java.time.Duration;
import java.util.Collections;
import java.util.List;

/**
 * Shared cache helper to store and retrieve recommendationId keyed by sessionId.
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class RecommendationCacheSupporter {
    private static final String RECOMMENDATION_CACHE_KEY = "recommendation:session:%s";
    private static final String PR_RANKING_CACHE_KEY = "recommendation:pr:ranking:%s";
    private static final Duration RECOMMENDATION_TTL = Duration.ofMinutes(30);
    private static final Duration PERSONALIZED_TTL = Duration.ofSeconds(20);
    private static final ObjectMapper MAPPER = new ObjectMapper();

    private final StringRedisTemplate redisTemplate;

    public void cacheRecommendationId(String key, String recommendationId) {
        if (!StringUtils.hasText(key) || !StringUtils.hasText(recommendationId)) {
            return;
        }
        try {
            redisTemplate.opsForValue().set(
                    RECOMMENDATION_CACHE_KEY.formatted(key),
                    recommendationId,
                    RECOMMENDATION_TTL
            );
        } catch (RedisReadOnlyException ex) {
            log.warn("Skip caching recommendationId because Redis is read-only for key {}", key);
        } catch (Exception ex) {
            log.warn("Failed to cache recommendationId for key {}", key, ex);
        }
    }

    public String resolveRecommendationId(String key) {
        if (!StringUtils.hasText(key)) {
            return null;
        }
        try {
            return redisTemplate.opsForValue().get(RECOMMENDATION_CACHE_KEY.formatted(key));
        } catch (Exception ex) {
            log.warn("Failed to resolve recommendationId from cache for key {}", key, ex);
            return null;
        }
    }

    public void cachePersonalizedRanking(String key, PersonalizedRankingCache cache) {
        if (!StringUtils.hasText(key) || cache == null || cache.itemIds == null) {
            return;
        }
        try {
            String serialized = MAPPER.writeValueAsString(cache);
            redisTemplate.opsForValue().set(
                    PR_RANKING_CACHE_KEY.formatted(key),
                    serialized,
                    PERSONALIZED_TTL
            );
        } catch (JsonProcessingException e) {
            log.warn("Failed to serialize ranking cache for key {}", key, e);
        } catch (RedisReadOnlyException | RedisSystemException ex) {
            log.warn("Skip caching ranking because Redis is read-only for key {}", key);
        } catch (Exception ex) {
            log.warn("Failed to cache ranking for key {}", key, ex);
        }
    }

    public PersonalizedRankingCache resolvePersonalizedRanking(String key) {
        if (!StringUtils.hasText(key)) {
            return null;
        }
        try {
            String val = redisTemplate.opsForValue().get(PR_RANKING_CACHE_KEY.formatted(key));
            if (!StringUtils.hasText(val)) {
                return null;
            }
            PersonalizedRankingCache cache = MAPPER.readValue(val, PersonalizedRankingCache.class);
            cache.itemIds = cache.itemIds == null ? List.of() : cache.itemIds;
            cache.boostedFlags = cache.boostedFlags == null
                    ? Collections.nCopies(cache.itemIds.size(), Boolean.FALSE)
                    : cache.boostedFlags;
            return cache;
        } catch (Exception ex) {
            log.warn("Failed to resolve ranking cache for key {}", key, ex);
            return null;
        }
    }

    /**
     * Simple DTO for cached PR ranking.
     */
    public static class PersonalizedRankingCache {
        public String campaignArn;
        public String variant;
        public String recommendationId;
        public List<String> itemIds;
        public List<Boolean> boostedFlags;

        public PersonalizedRankingCache() {}

        public PersonalizedRankingCache(String campaignArn,
                                        String variant,
                                        String recommendationId,
                                        List<String> itemIds,
                                        List<Boolean> boostedFlags) {
            this.campaignArn = campaignArn;
            this.variant = variant;
            this.recommendationId = recommendationId;
            this.itemIds = itemIds;
            this.boostedFlags = boostedFlags;
        }
    }
}
