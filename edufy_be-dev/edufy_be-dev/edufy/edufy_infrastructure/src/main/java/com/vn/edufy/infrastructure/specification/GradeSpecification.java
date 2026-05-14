package com.vn.edufy.infrastructure.specification;

import com.vn.edufy.infrastructure.entity.GradeSql;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.util.StringUtils;

import java.util.ArrayList;

public final class GradeSpecification {
    private GradeSpecification() {}

    public static Specification<GradeSql> build(String keyword) {
        return (root, query, cb) -> {
            var predicates = new ArrayList<jakarta.persistence.criteria.Predicate>();
            predicates.add(cb.isFalse(cb.coalesce(root.get("isDeleted"), cb.literal(false))));
            if (StringUtils.hasText(keyword)) {
                String like = "%" + keyword.trim().toLowerCase() + "%";
                predicates.add(cb.like(cb.lower(root.get("name")), like));
            }
            return cb.and(predicates.toArray(new jakarta.persistence.criteria.Predicate[0]));
        };
    }
}
