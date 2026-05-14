package com.vn.edufy.infrastructure.specification;

import com.vn.edufy.business.dto.support.SupportRequestSearchCriteria;
import com.vn.edufy.common.enums.support.EntityType;
import com.vn.edufy.common.enums.support.SupportStatus;
import com.vn.edufy.infrastructure.entity.SupportRequestSql;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.util.StringUtils;

import java.util.ArrayList;

public final class SupportRequestSpecification {
    private SupportRequestSpecification() {
    }

    public static Specification<SupportRequestSql> buildSpecification(SupportRequestSearchCriteria criteria) {
        return (root, query, cb) -> {
            var predicates = new ArrayList<jakarta.persistence.criteria.Predicate>();
            predicates.add(cb.isFalse(cb.coalesce(root.get("isDeleted"), cb.literal(false))));
            if (criteria != null) {
                if (StringUtils.hasText(criteria.getKeyword())) {
                    String like = "%" + criteria.getKeyword().trim().toLowerCase() + "%";
                    predicates.add(cb.or(
                            cb.like(cb.lower(root.get("fullName")), like),
                            cb.like(cb.lower(root.get("phone")), like),
                            cb.like(cb.lower(root.get("email")), like),
                            cb.like(cb.lower(root.get("message")), like)
                    ));
                }
                if (criteria.getEntityTypes() != null && !criteria.getEntityTypes().isEmpty()) {
                    jakarta.persistence.criteria.CriteriaBuilder.In<EntityType> inClause = cb.in(root.get("entityType"));
                    criteria.getEntityTypes().forEach(inClause::value);
                    predicates.add(inClause);
                }
                if (criteria.getStatuses() != null && !criteria.getStatuses().isEmpty()) {
                    jakarta.persistence.criteria.CriteriaBuilder.In<SupportStatus> inClause = cb.in(root.get("status"));
                    criteria.getStatuses().forEach(inClause::value);
                    predicates.add(inClause);
                }
                if (criteria.getCreatedFrom() != null) {
                    predicates.add(cb.greaterThanOrEqualTo(root.get("createdDate"), criteria.getCreatedFrom()));
                }
                if (criteria.getCreatedTo() != null) {
                    predicates.add(cb.lessThanOrEqualTo(root.get("createdDate"), criteria.getCreatedTo()));
                }
            }
            return cb.and(predicates.toArray(new jakarta.persistence.criteria.Predicate[0]));
        };
    }
}
