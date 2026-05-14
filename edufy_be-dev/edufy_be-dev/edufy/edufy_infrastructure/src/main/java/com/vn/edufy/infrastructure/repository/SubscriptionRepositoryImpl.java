package com.vn.edufy.infrastructure.repository;

import com.vn.edufy.business.domain.SubscriptionPlan;
import com.vn.edufy.business.repository.SubscriptionRepository;
import com.vn.edufy.infrastructure.entity.SubscriptionPlanSql;
import com.vn.edufy.infrastructure.specification.SubscriptionPlanSpecification;
import com.vn.edufy.business.dto.subscription.SubscriptionPlanSearchCriteria;
import com.vn.edufy.infrastructure.jpa.SubscriptionRepositorySql;
import com.vn.edufy.infrastructure.mapper.SubscriptionSqlMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class SubscriptionRepositoryImpl implements SubscriptionRepository {
    private final SubscriptionRepositorySql subscriptionRepositorySql;
    private final SubscriptionSqlMapper subscriptionSqlMapper;

    @Override
    public SubscriptionPlan saveSubscriptionPlan(SubscriptionPlan subscriptionPlan) {
        var subscriptionPlanSql = subscriptionSqlMapper.to(subscriptionPlan);
        var savedSubscriptionPlanSql = subscriptionRepositorySql.save(subscriptionPlanSql);
        return subscriptionSqlMapper.from(savedSubscriptionPlanSql);
    }

    @Override
    public Optional<SubscriptionPlan> getSubscriptionPlanById(String subscriptionPlanId) {
        return subscriptionRepositorySql.findByIdAndIsDeletedFalse(subscriptionPlanId)
                .map(subscriptionSqlMapper::from);
    }

    @Override
    public Optional<SubscriptionPlan> getSubscriptionPlanByIdIncludingDeleted(String subscriptionPlanId) {
        return subscriptionRepositorySql.getSubscriptionPlanSqlById(subscriptionPlanId)
                .map(subscriptionSqlMapper::from);
    }

    @Override
    public Optional<SubscriptionPlan> getSubscriptionPlanByCode(String subscriptionPlanCode) {
        return subscriptionRepositorySql.getSubscriptionPlanSqlByCode(subscriptionPlanCode)
                .map(subscriptionSqlMapper::from);
    }

    @Override
    public List<SubscriptionPlan> getAll() {
        return subscriptionRepositorySql.findAllByIsDeletedFalse().stream()
                .map(subscriptionSqlMapper::from)
                .toList();
    }

    @Override
    public Page<SubscriptionPlan> search(SubscriptionPlanSearchCriteria criteria, Pageable pageable) {
        Specification<SubscriptionPlanSql> spec = SubscriptionPlanSpecification.buildSpecification(criteria);
        return subscriptionRepositorySql.findAll(spec, pageable)
                .map(subscriptionSqlMapper::from);
    }

    @Override
    public void restore(String id) {
        subscriptionRepositorySql.findById(id).ifPresent(sql -> {
            sql.setIsDeleted(false);
            subscriptionRepositorySql.save(sql);
        });
    }

    @Override
    public void hardDelete(String id) {
        subscriptionRepositorySql.deleteById(id);
    }
}
