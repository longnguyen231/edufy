package com.vn.edufy.business.service.impl;

import com.vn.common_core.exception.BusinessException;
import com.vn.edufy.business.domain.TutorSubscription;
import com.vn.edufy.business.repository.SubscriptionRepository;
import com.vn.edufy.business.repository.TutorSubscriptionRepository;
import com.vn.edufy.common.constant.DateTimeConstant;
import com.vn.edufy.common.enums.tutor_subscription.TutorSubscriptionStatus;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.util.CollectionUtils;
import org.springframework.util.StringUtils;

import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.Comparator;
import java.util.Optional;

@Component
@RequiredArgsConstructor
public class TutorSubscriptionSupporter {
    private static final ZoneId ZONE_ID = DateTimeConstant.VIETNAM_ZONE_ID;
    private final TutorSubscriptionRepository tutorSubscriptionRepository;
    private final SubscriptionRepository subscriptionRepository;

    public TutorSubscription renewSubscription(TutorSubscription subscription) {
        if (subscription == null || !StringUtils.hasText(subscription.getTutorId())) {
            throw new BusinessException(HttpStatus.BAD_REQUEST.value(),
                    "Thiếu thông tin gói đăng ký gia sư để gia hạn.",
                    HttpStatus.BAD_REQUEST);
        }
        var plan = subscriptionRepository
                .getSubscriptionPlanById(subscription.getPlanId())
                .orElseThrow(() -> new BusinessException(HttpStatus.BAD_REQUEST.value(),
                        "Gói đăng ký không tồn tại.",
                        HttpStatus.BAD_REQUEST));
        subscription.setStatus(TutorSubscriptionStatus.ACTIVE);
        subscription.setStartAt(LocalDateTime.now(ZONE_ID).atZone(ZONE_ID).toInstant());
        subscription.setEndAt(LocalDateTime.now(ZONE_ID)
                .plusMonths(plan.getDurationMonths())
                .atZone(ZONE_ID)
                .toInstant());
        subscription.setRefundDeadlineAt(null);
        subscription.setCurrent(true);
        return tutorSubscriptionRepository.save(subscription);
    }

    public TutorSubscription resolveSubscriptionForRenewal(String tutorId) {
        if (!StringUtils.hasText(tutorId)) {
            throw new BusinessException(HttpStatus.BAD_REQUEST.value(),
                    "Thiếu thông tin gia sư để gia hạn gói đăng ký.",
                    HttpStatus.BAD_REQUEST);
        }
        Optional<TutorSubscription> current = tutorSubscriptionRepository.findCurrentByTutorId(tutorId);
        if (current.isPresent()) {
            return current.get();
        }
        var expired = tutorSubscriptionRepository.findByStatus(TutorSubscriptionStatus.EXPIRED);
        if (CollectionUtils.isEmpty(expired)) {
            throw new BusinessException(HttpStatus.BAD_REQUEST.value(),
                    "Gia sư không có gói đăng ký để gia hạn.",
                    HttpStatus.BAD_REQUEST);
        }
        return expired.stream()
                .filter(ts -> tutorId.equals(ts.getTutorId()))
                .max(Comparator.comparing(TutorSubscription::getEndAt, Comparator.nullsLast(Comparator.naturalOrder())))
                .orElseThrow(() -> new BusinessException(HttpStatus.BAD_REQUEST.value(),
                        "Gia sư không có gói đăng ký để gia hạn.",
                        HttpStatus.BAD_REQUEST));
    }
}
