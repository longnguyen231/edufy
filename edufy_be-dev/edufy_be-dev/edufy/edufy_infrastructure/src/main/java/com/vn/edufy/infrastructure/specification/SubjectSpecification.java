package com.vn.edufy.infrastructure.specification;

import com.vn.edufy.business.dto.subject.SubjectSearchCriteria;
import com.vn.edufy.infrastructure.entity.SubjectSql;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.util.StringUtils;

import java.util.ArrayList;

public final class SubjectSpecification {
    private SubjectSpecification() {}

    public static Specification<SubjectSql> buildSpecification(SubjectSearchCriteria criteria) {
        return (root, query, cb) -> {
            var predicates = new ArrayList<jakarta.persistence.criteria.Predicate>();
            predicates.add(cb.isFalse(cb.coalesce(root.get("isDeleted"), cb.literal(false))));
            if (criteria != null) {
                if (StringUtils.hasText(criteria.getKeyword())) {
                    String like = "%" + criteria.getKeyword().trim().toLowerCase() + "%";
                    predicates.add(cb.or(
                            cb.like(cb.lower(root.get("name")), like),
                            cb.like(cb.lower(root.get("title")), like)
                    ));
                }
                if (StringUtils.hasText(criteria.getGradeId())) {
                    predicates.add(cb.equal(root.get("gradeId"), criteria.getGradeId()));
                }
            }
            return cb.and(predicates.toArray(new jakarta.persistence.criteria.Predicate[0]));
        };
    }
}
