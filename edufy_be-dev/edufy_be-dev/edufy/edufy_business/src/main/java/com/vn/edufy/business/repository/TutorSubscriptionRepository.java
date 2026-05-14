package com.vn.edufy.business.repository;

import com.vn.edufy.business.domain.TutorSubscription;
import com.vn.edufy.business.dto.subscription.SubscriptionPlanMetricsDTO;
import com.vn.edufy.common.enums.tutor_subscription.TutorSubscriptionStatus;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.Set;

public interface TutorSubscriptionRepository {
    TutorSubscription save(TutorSubscription tutorSubscription);

    boolean existsOtherCurrentSubscription(String tutorId, String excludeSubscriptionId);

    Optional<TutorSubscription> findCurrentByTutorId(String tutorId);

    Optional<TutorSubscription> findPendingPaymentByTutorId(String tutorId);

    Optional<TutorSubscription> getTutorSubscriptionForUpdateById(String tutorSubscriptionId);

    List<TutorSubscription> findByStatus(TutorSubscriptionStatus status);

    List<TutorSubscription> findCurrentByTutorIds(Set<String> tutorIds);

    boolean existsCurrentByPlanId(String planId);

    SubscriptionPlanMetricsDTO getPlanMetrics(String planId);

    List<SubscriptionPlanMetricsDTO> getAllPlanMetrics();

    List<TutorSubscription> findExpiredActiveSubscriptions(Instant now);
}
