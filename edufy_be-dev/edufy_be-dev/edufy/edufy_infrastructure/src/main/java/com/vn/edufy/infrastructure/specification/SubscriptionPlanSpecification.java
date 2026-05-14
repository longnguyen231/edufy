package com.vn.edufy.infrastructure.specification;

import com.vn.edufy.business.dto.subscription.SubscriptionPlanSearchCriteria;
import com.vn.edufy.infrastructure.entity.SubscriptionPlanSql;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.util.StringUtils;

import java.util.ArrayList;
import java.util.List;

public final class SubscriptionPlanSpecification {

    private SubscriptionPlanSpecification() {
    }

    public static Specification<SubscriptionPlanSql> buildSpecification(SubscriptionPlanSearchCriteria criteria) {
        return (root, query, cb) -> {
            List<jakarta.persistence.criteria.Predicate> predicates = new ArrayList<>();
            boolean includeDeleted = criteria != null && Boolean.TRUE.equals(criteria.getIncludeDeleted());
            if (!includeDeleted) {
                predicates.add(cb.isFalse(cb.coalesce(root.get("isDeleted"), cb.literal(false))));
            }
            if (criteria != null) {
                if (StringUtils.hasText(criteria.getKeyword())) {
                    String like = "%" + criteria.getKeyword().trim().toLowerCase() + "%";
                    predicates.add(cb.or(
                            cb.like(cb.lower(root.get("code")), like),
                            cb.like(cb.lower(root.get("name")), like)
                    ));
                }
                if (criteria.getDurationFrom() != null) {
                    predicates.add(cb.greaterThanOrEqualTo(root.get("durationMonths"), criteria.getDurationFrom()));
                }
                if (criteria.getDurationTo() != null) {
                    predicates.add(cb.lessThanOrEqualTo(root.get("durationMonths"), criteria.getDurationTo()));
                }
                if (criteria.getWeeklyMaxSessions() != null) {
                    predicates.add(cb.equal(root.get("weeklyMaxSessions"), criteria.getWeeklyMaxSessions()));
                }
                if (criteria.getSearchBoostWeightFrom() != null) {
                    predicates.add(cb.greaterThanOrEqualTo(root.get("searchBoostWeight"), criteria.getSearchBoostWeightFrom()));
                }
                if (criteria.getSearchBoostWeightTo() != null) {
                    predicates.add(cb.lessThanOrEqualTo(root.get("searchBoostWeight"), criteria.getSearchBoostWeightTo()));
                }
                if (StringUtils.hasText(criteria.getRefundAmountType())) {
                    predicates.add(cb.equal(root.get("refundAmountType"), criteria.getRefundAmountType()));
                }
            }
            return cb.and(predicates.toArray(new jakarta.persistence.criteria.Predicate[0]));
        };
    }
}
