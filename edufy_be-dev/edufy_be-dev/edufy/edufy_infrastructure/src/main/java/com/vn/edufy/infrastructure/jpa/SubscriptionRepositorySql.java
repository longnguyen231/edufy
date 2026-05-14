package com.vn.edufy.infrastructure.jpa;

import com.vn.edufy.infrastructure.entity.SubscriptionPlanSql;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.List;
import java.util.Optional;

public interface SubscriptionRepositorySql extends JpaRepository<SubscriptionPlanSql, String>,
        JpaSpecificationExecutor<SubscriptionPlanSql> {
    Optional<SubscriptionPlanSql> getSubscriptionPlanSqlById(String subscriptionPlanId);

    Optional<SubscriptionPlanSql> findByIdAndIsDeletedFalse(String subscriptionPlanId);

    Optional<SubscriptionPlanSql> getSubscriptionPlanSqlByCode(String subscriptionPlanCode);

    Optional<SubscriptionPlanSql> getSubscriptionPlanSqlByCodeAndIsDeletedFalse(String subscriptionPlanCode);

    List<SubscriptionPlanSql> findAllByIsDeletedFalse();
}
