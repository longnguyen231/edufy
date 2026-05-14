package com.vn.edufy.business.service.impl;

import lombok.RequiredArgsConstructor;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

import java.time.Duration;

@Component
@RequiredArgsConstructor
public class TutorPaidRenewCache {
    private static final String KEY = "tutor:renew:paid";
    private static final Duration TTL = Duration.ofDays(7);

    private final StringRedisTemplate redisTemplate;

    public void markRenewing(String tutorId) {
        if (!StringUtils.hasText(tutorId)) {
            return;
        }
        redisTemplate.opsForValue().set(buildKey(tutorId), "1", TTL);
    }

    public boolean isRenewing(String tutorId) {
        if (!StringUtils.hasText(tutorId)) {
            return false;
        }
        return Boolean.TRUE.equals(redisTemplate.hasKey(buildKey(tutorId)));
    }

    private String buildKey(String tutorId) {
        return "%s:%s".formatted(KEY, tutorId);
    }
}
