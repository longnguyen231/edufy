package com.vn.edufy.business.repository;

import com.vn.edufy.business.domain.SubscriptionPlan;
import com.vn.edufy.business.dto.subscription.SubscriptionPlanSearchCriteria;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;
import java.util.Optional;

public interface SubscriptionRepository {
    SubscriptionPlan saveSubscriptionPlan(SubscriptionPlan subscriptionPlan);
    Optional<SubscriptionPlan> getSubscriptionPlanById(String subscriptionPlanId);
    Optional<SubscriptionPlan> getSubscriptionPlanByIdIncludingDeleted(String subscriptionPlanId);
    Optional<SubscriptionPlan> getSubscriptionPlanByCode(String subscriptionPlanCode);
    List<SubscriptionPlan> getAll();

    Page<SubscriptionPlan> search(SubscriptionPlanSearchCriteria criteria, Pageable pageable);

    void restore(String id);

    void hardDelete(String id);
}
