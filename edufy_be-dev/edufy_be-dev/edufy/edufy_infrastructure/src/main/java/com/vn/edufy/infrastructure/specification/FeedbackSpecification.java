package com.vn.edufy.infrastructure.specification;


import com.vn.edufy.business.dto.feedback.FeedbackSearchCriteriaDTO;
import com.vn.edufy.infrastructure.entity.FeedbackSql;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.util.StringUtils;

public class FeedbackSpecification {
    private FeedbackSpecification() {}

    public static Specification<FeedbackSql> buildSpecification(String tutorId) {
        return buildSpecification(FeedbackSearchCriteriaDTO.builder().tutorId(tutorId).build());
    }

    public static Specification<FeedbackSql> buildSpecification(FeedbackSearchCriteriaDTO criteria) {
        return (root, query, cb) -> {
            var predicates = new java.util.ArrayList<jakarta.persistence.criteria.Predicate>();
            predicates.add(cb.isFalse(cb.coalesce(root.get("isDeleted"), cb.literal(false))));
            if (criteria != null) {
                if (StringUtils.hasText(criteria.getTutorId())) {
                    predicates.add(cb.equal(root.get("tutorId"), criteria.getTutorId()));
                }
                if (StringUtils.hasText(criteria.getStudentId())) {
                    predicates.add(cb.equal(root.get("studentId"), criteria.getStudentId()));
                }
                if (criteria.getMinStar() != null) {
                    predicates.add(cb.greaterThanOrEqualTo(root.get("star"), criteria.getMinStar()));
                }
                if (criteria.getMaxStar() != null) {
                    predicates.add(cb.lessThanOrEqualTo(root.get("star"), criteria.getMaxStar()));
                }
                if (criteria.getCreatedFrom() != null) {
                    predicates.add(cb.greaterThanOrEqualTo(root.get("createdDate"), criteria.getCreatedFrom()));
                }
                if (criteria.getCreatedTo() != null) {
                    predicates.add(cb.lessThanOrEqualTo(root.get("createdDate"), criteria.getCreatedTo()));
                }
                if (StringUtils.hasText(criteria.getKeyword())) {
                    String like = "%" + criteria.getKeyword().trim().toLowerCase() + "%";
                    predicates.add(cb.like(cb.lower(root.get("content")), like));
                }
            }
            return cb.and(predicates.toArray(new jakarta.persistence.criteria.Predicate[0]));
        };
    }
}
