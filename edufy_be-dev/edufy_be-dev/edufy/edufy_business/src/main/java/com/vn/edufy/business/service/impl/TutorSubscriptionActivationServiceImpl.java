package com.vn.edufy.business.service.impl;

import com.vn.common_core.exception.BusinessException;
import com.vn.edufy.business.domain.TutorSubscription;
import com.vn.edufy.business.repository.SubscriptionRepository;
import com.vn.edufy.business.repository.TransactionRepository;
import com.vn.edufy.business.repository.TutorSubscriptionRepository;
import com.vn.edufy.business.service.TutorSubscriptionActivationService;
import com.vn.edufy.common.enums.transaction.Status;
import com.vn.edufy.common.constant.DateTimeConstant;
import com.vn.edufy.common.enums.tutor_subscription.TutorSubscriptionStatus;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.time.ZonedDateTime;


/// This is an assistant service for TransactionService. (avoid circular dependency)
@Service
@RequiredArgsConstructor
@Slf4j
public class TutorSubscriptionActivationServiceImpl implements TutorSubscriptionActivationService {
    private final TransactionRepository transactionRepository;
    private final TutorSubscriptionRepository tutorSubscriptionRepository;
    private final SubscriptionRepository subscriptionRepository;

    @Override
    @Transactional
    public void activateByTransactionId(String transactionId) {
        var transaction = transactionRepository.getTransactionForUpdateById(transactionId).orElseThrow(() ->
                new BusinessException(
                        HttpStatus.NOT_FOUND.value(),
                        "Transaction not found",
                        HttpStatus.NOT_FOUND
                ));
        var tutorSubscriptionId = transaction.getEntityId();
        if (tutorSubscriptionId == null) {
            throw new BusinessException(
                    HttpStatus.NOT_FOUND.value(),
                    "Transaction does not reference a tutor subscription",
                    HttpStatus.NOT_FOUND
            );
        }

        var tutorSubscription = tutorSubscriptionRepository.getTutorSubscriptionForUpdateById(tutorSubscriptionId).orElseThrow(() ->
                new BusinessException(
                        HttpStatus.NOT_FOUND.value(),
                        "Tutor subscription not found for transaction",
                        HttpStatus.NOT_FOUND
                ));

        if (isAlreadyActive(tutorSubscription)) {
            log.info("Tutor subscription {} already active; skipping", tutorSubscription.getId());
            return;
        }

        if (tutorSubscription.getStatus() != TutorSubscriptionStatus.PENDING_PAYMENT) {
            throw new BusinessException(
                    HttpStatus.CONFLICT.value(),
                    "Tutor subscription is not in pending payment status",
                    HttpStatus.CONFLICT
            );
        }

        if (tutorSubscriptionRepository.existsOtherCurrentSubscription(tutorSubscription.getTutorId(), tutorSubscription.getId())) {
            throw new BusinessException(
                    HttpStatus.CONFLICT.value(),
                    "Tutor already has an active subscription",
                    HttpStatus.CONFLICT
            );
        }

        if (transaction.getAmount() == null || tutorSubscription.getPriceSnapshot() == null
                || transaction.getAmount().compareTo(tutorSubscription.getPriceSnapshot()) != 0) {
            throw new BusinessException(
                    HttpStatus.UNPROCESSABLE_ENTITY.value(),
                    "Transaction amount mismatches subscription price snapshot",
                    HttpStatus.UNPROCESSABLE_ENTITY
            );
        }

        var plan = subscriptionRepository.getSubscriptionPlanById(tutorSubscription.getPlanId()).orElseThrow(() ->
                new BusinessException(
                        HttpStatus.NOT_FOUND.value(),
                        "Subscription plan not found",
                        HttpStatus.NOT_FOUND
                ));

        var now = Instant.now();
        var endAt = calculateEndAt(now, tutorSubscription);
        var refundDeadlineAt = calculateRefundDeadline(now, plan.getRefundEligibilityDays());

        transaction.setStatus(Status.SUCCESS);
        transactionRepository.save(transaction);

        tutorSubscription.setStatus(TutorSubscriptionStatus.ACTIVE);
        tutorSubscription.setStartAt(now);
        tutorSubscription.setEndAt(endAt);
        tutorSubscription.setRefundDeadlineAt(refundDeadlineAt);
        tutorSubscription.setCurrent(true);
        tutorSubscriptionRepository.save(tutorSubscription);

        log.info("Tutor subscription {} activated for tutor {}", tutorSubscription.getId(), tutorSubscription.getTutorId());
    }

    private static boolean isAlreadyActive(TutorSubscription tutorSubscription) {
        return tutorSubscription.getStatus() == TutorSubscriptionStatus.ACTIVE && tutorSubscription.isCurrent();
    }

    private static Instant calculateEndAt(Instant startAt, TutorSubscription tutorSubscription) {
        Integer durationMonths = tutorSubscription.getDurationMonthsSnapshot();
        if (durationMonths == null || durationMonths < 0) {
            throw new BusinessException(
                    HttpStatus.UNPROCESSABLE_ENTITY.value(),
                    "Subscription duration snapshot is invalid",
                    HttpStatus.UNPROCESSABLE_ENTITY
            );
        }
        if (durationMonths == 0) {
            return startAt;
        }
        return ZonedDateTime.ofInstant(startAt, DateTimeConstant.VIETNAM_ZONE_ID)
                .plusMonths(durationMonths.longValue())
                .toInstant();
    }

    private static Instant calculateRefundDeadline(Instant startAt, Integer refundEligibilityDays) {
        if (refundEligibilityDays == null || refundEligibilityDays <= 0) {
            return null;
        }
        return startAt.plus(Duration.ofDays(refundEligibilityDays.longValue()));
    }
}
