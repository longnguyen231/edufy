package com.vn.edufy.infrastructure.specification;

import com.vn.edufy.business.dto.student.admin.AdminStudentSearchCriteriaDTO;
import com.vn.edufy.business.dto.student.admin.StudentAdminStatusDTO;
import com.vn.edufy.infrastructure.entity.StudentSql;
import jakarta.persistence.criteria.Expression;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Locale;
import java.util.Set;

public final class StudentAdminSpecification {

    private StudentAdminSpecification() {
    }

    public static Specification<StudentSql> buildSpecification(AdminStudentSearchCriteriaDTO criteria) {
        Specification<StudentSql> spec = notDeleted();
        if (criteria == null) {
            return spec;
        }
        spec = spec.and(keyword(criteria.getKeyword()));
        spec = spec.and(createdDateBetween(
                criteria.getAdminCriteria().getCreatedFrom(),
                criteria.getAdminCriteria().getCreatedTo()));
        spec = spec.and(statuses(criteria.getStatuses()));
        spec = spec.and(verified(criteria.getAdminCriteria().getVerified()));
        spec = spec.and(lastActiveBetween(
                criteria.getAdminCriteria().getLastActiveFrom(),
                criteria.getAdminCriteria().getLastActiveTo()));
        spec = spec.and(spendingRange(
                criteria.getAdminCriteria().getMinTotalSpent(),
                criteria.getAdminCriteria().getMaxTotalSpent()));
        spec = spec.and(completedSessionsRange(
                criteria.getAdminCriteria().getMinCompletedSessions(),
                criteria.getAdminCriteria().getMaxCompletedSessions()));
        spec = spec.and(vipFlag(criteria.getVip()));
        spec = spec.and(highRiskFlag(criteria.getHighRisk()));
        spec = spec.and(lockedFlag(criteria.getLocked()));
        return spec;
    }

    private static Specification<StudentSql> notDeleted() {
        return (root, query, cb) -> cb.isFalse(cb.coalesce(root.get("isDeleted"), cb.literal(false)));
    }

    private static Specification<StudentSql> keyword(String keyword) {
        return (root, query, cb) -> {
            if (keyword == null || keyword.isBlank()) {
                return cb.conjunction();
            }
            String like = "%" + keyword.trim().toLowerCase(Locale.ROOT) + "%";
            Expression<String> first = cb.lower(cb.coalesce(root.get("firstName"), cb.literal("")));
            Expression<String> last = cb.lower(cb.coalesce(root.get("lastName"), cb.literal("")));
            Expression<String> username = cb.lower(cb.coalesce(root.get("username"), cb.literal("")));
            Expression<String> email = cb.lower(cb.coalesce(root.get("email"), cb.literal("")));
            Expression<String> phone = cb.lower(cb.coalesce(root.get("phone"), cb.literal("")));
            Expression<String> full = cb.lower(
                    cb.concat(
                            cb.concat(cb.coalesce(root.get("firstName"), cb.literal("")), " "),
                            cb.coalesce(root.get("lastName"), cb.literal(""))
                    )
            );
            return cb.or(
                    cb.like(first, like),
                    cb.like(last, like),
                    cb.like(full, like),
                    cb.like(username, like),
                    cb.like(email, like),
                    cb.like(phone, like)
            );
        };
    }

    private static Specification<StudentSql> createdDateBetween(Instant from, Instant to) {
        return (root, query, cb) -> {
            if (from == null && to == null) {
                return cb.conjunction();
            }
            java.util.List<Predicate> predicates = new ArrayList<>();
            if (from != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("createdDate"), from));
            }
            if (to != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("createdDate"), to));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }

    private static Specification<StudentSql> statuses(Set<StudentAdminStatusDTO> statuses) {
        return (root, query, cb) -> {
            if (statuses == null || statuses.isEmpty()) {
                return cb.conjunction();
            }
            Expression<Boolean> verifiedExpr = cb.coalesce(root.get("verified"), cb.literal(false));
            Predicate predicate = cb.disjunction();
            if (statuses.contains(StudentAdminStatusDTO.VERIFIED)) {
                predicate = cb.or(predicate, cb.isTrue(verifiedExpr));
            }
            if (statuses.contains(StudentAdminStatusDTO.PENDING)) {
                predicate = cb.or(predicate, cb.isFalse(verifiedExpr));
            }
            return predicate;
        };
    }

    private static Specification<StudentSql> verified(Boolean verified) {
        return (root, query, cb) -> {
            if (verified == null) {
                return cb.conjunction();
            }
            return verified ? cb.isTrue(root.get("verified")) : cb.isFalse(root.get("verified"));
        };
    }

    private static Specification<StudentSql> lastActiveBetween(Instant from, Instant to) {
        return (root, query, cb) -> {
            if (from == null && to == null) {
                return cb.conjunction();
            }
            java.util.List<Predicate> predicates = new ArrayList<>();
            if (from != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("lastModifiedDate"), from));
            }
            if (to != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("lastModifiedDate"), to));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }

    private static Specification<StudentSql> spendingRange(Double min, Double max) {
        return (root, query, cb) -> {
            // TODO: Implement spending range filter once aggregated spending data is available.
            return cb.conjunction();
        };
    }

    private static Specification<StudentSql> completedSessionsRange(Long min, Long max) {
        return (root, query, cb) -> {
            // TODO: Implement completed sessions filter using order/session aggregates.
            return cb.conjunction();
        };
    }

    private static Specification<StudentSql> vipFlag(Boolean vip) {
        return (root, query, cb) -> {
            // TODO: Implement VIP flag filter when the underlying column is introduced.
            return cb.conjunction();
        };
    }

    private static Specification<StudentSql> highRiskFlag(Boolean highRisk) {
        return (root, query, cb) -> {
            // TODO: Implement high-risk flag filter when data is available.
            return cb.conjunction();
        };
    }

    private static Specification<StudentSql> lockedFlag(Boolean locked) {
        return (root, query, cb) -> {
            // TODO: Implement locked account filter when state tracking is available.
            return cb.conjunction();
        };
    }
}
