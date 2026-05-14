package com.vn.edufy.infrastructure.specification;

import com.vn.edufy.business.dto.tutor.admin.AdminTutorSearchCriteria;
import com.vn.edufy.common.enums.tutor.Status;
import com.vn.edufy.common.enums.tutor_subscription.TutorSubscriptionStatus;
import com.vn.edufy.infrastructure.entity.TutorSql;
import com.vn.edufy.infrastructure.entity.TutorSubjectSql;
import com.vn.edufy.infrastructure.entity.TutorSubscriptionSql;
import jakarta.persistence.criteria.Expression;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
import org.springframework.data.jpa.domain.Specification;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Set;

public final class TutorAdminSpecification {

    private TutorAdminSpecification() {
    }

    public static Specification<TutorSql> buildSpecification(AdminTutorSearchCriteria criteria) {
        Specification<TutorSql> spec = isNotDeleted();
        if (criteria == null) {
            return spec;
        }
        spec = spec.and(keyword(criteria.getKeyword()));
        spec = spec.and(statuses(criteria.getStatuses()));
        spec = spec.and(subjects(criteria.getSubjectIds()));
        spec = spec.and(verified(criteria.getVerified()));
        spec = spec.and(createdRange(criteria.getCreatedFrom(), criteria.getCreatedTo()));
        spec = spec.and(ratingRange(criteria.getRatingFrom(), criteria.getRatingTo()));
        spec = spec.and(subscription(criteria.getHasActiveSubscription(), criteria.getSubscriptionStatuses(), criteria.getPlanIds()));
        spec = spec.and(banned(criteria.getBanned()));
        return spec;
    }

    private static Specification<TutorSql> isNotDeleted() {
        return (root, query, cb) -> cb.isFalse(cb.coalesce(root.get("isDeleted"), cb.literal(false)));
    }

    private static Specification<TutorSql> keyword(String keyword) {
        return (root, query, cb) -> {
            if (keyword == null || keyword.isBlank()) {
                return cb.conjunction();
            }
            String normalized = "%" + keyword.toLowerCase(Locale.ROOT).trim() + "%";
            Expression<String> firstName = cb.lower(cb.coalesce(root.get("firstName"), cb.literal("")));
            Expression<String> lastName = cb.lower(cb.coalesce(root.get("lastName"), cb.literal("")));
            Expression<String> username = cb.lower(cb.coalesce(root.get("username"), cb.literal("")));
            Expression<String> email = cb.lower(cb.coalesce(root.get("email"), cb.literal("")));
            Expression<String> phone = cb.lower(cb.coalesce(root.get("phoneNumber"), cb.literal("")));
            Expression<String> address = cb.lower(cb.coalesce(root.get("address"), cb.literal("")));
            Expression<String> fullName = cb.lower(
                    cb.concat(
                            cb.concat(cb.coalesce(root.get("firstName"), cb.literal("")), " "),
                            cb.coalesce(root.get("lastName"), cb.literal(""))
                    )
            );
            return cb.or(
                    cb.like(firstName, normalized),
                    cb.like(lastName, normalized),
                    cb.like(fullName, normalized),
                    cb.like(username, normalized),
                    cb.like(email, normalized),
                    cb.like(phone, normalized),
                    cb.like(address, normalized)
            );
        };
    }

    private static Specification<TutorSql> statuses(Set<Status> statuses) {
        return (root, query, cb) -> {
            if (statuses == null || statuses.isEmpty()) {
                return cb.conjunction();
            }
            return root.get("status").in(statuses);
        };
    }

    private static Specification<TutorSql> subjects(Set<String> subjectIds) {
        return (root, query, cb) -> {
            if (subjectIds == null || subjectIds.isEmpty() || query == null) {
                return cb.conjunction();
            }
            Subquery<String> sub = query.subquery(String.class);
            Root<TutorSubjectSql> tutorSubject = sub.from(TutorSubjectSql.class);
            sub.select(tutorSubject.get("tutorId"))
                    .where(
                            tutorSubject.get("subjectId").in(subjectIds),
                            cb.isFalse(tutorSubject.get("isDeleted"))
                    );
            return root.get("id").in(sub);
        };
    }

    private static Specification<TutorSql> verified(Boolean verified) {
        return (root, query, cb) -> {
            if (verified == null) {
                return cb.conjunction();
            }
            return verified ? cb.isTrue(root.get("isVerified")) : cb.isFalse(root.get("isVerified"));
        };
    }

    private static Specification<TutorSql> createdRange(Instant from, Instant to) {
        return (root, query, cb) -> {
            if (from == null && to == null) {
                return cb.conjunction();
            }
            List<Predicate> predicates = new ArrayList<>();
            if (from != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("createdDate"), from));
            }
            if (to != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("createdDate"), to));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }

    private static Specification<TutorSql> ratingRange(Double min, Double max) {
        return (root, query, cb) -> {
            if (min == null && max == null) {
                return cb.conjunction();
            }
            Expression<Double> ratingExpr = cb.coalesce(root.get("averageRating"), 0d);
            List<Predicate> predicates = new ArrayList<>();
            if (min != null) {
                predicates.add(cb.greaterThanOrEqualTo(ratingExpr, min));
            }
            if (max != null) {
                predicates.add(cb.lessThanOrEqualTo(ratingExpr, max));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }

    private static Specification<TutorSql> subscription(Boolean hasActiveSubscription,
                                                        Set<TutorSubscriptionStatus> statuses,
                                                        Set<String> planIds) {
        return (root, query, cb) -> {
            boolean requireExists = Boolean.TRUE.equals(hasActiveSubscription)
                    || (statuses != null && !statuses.isEmpty())
                    || (planIds != null && !planIds.isEmpty());
            boolean requireNotExists = Boolean.FALSE.equals(hasActiveSubscription)
                    && (statuses == null || statuses.isEmpty())
                    && (planIds == null || planIds.isEmpty());
            if (!requireExists && !requireNotExists) {
                return cb.conjunction();
            }
            if (query == null) {
                return cb.conjunction();
            }
            Subquery<String> sub = query.subquery(String.class);
            Root<TutorSubscriptionSql> subRoot = sub.from(TutorSubscriptionSql.class);
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.equal(subRoot.get("tutorId"), root.get("id")));
            Expression<Boolean> currentExpr = cb.coalesce(subRoot.get("isCurrent"), cb.literal(false));
            Expression<Boolean> deletedExpr = cb.coalesce(subRoot.get("isDeleted"), cb.literal(false));
            predicates.add(cb.isTrue(currentExpr));
            predicates.add(cb.isFalse(deletedExpr));
            if (statuses != null && !statuses.isEmpty()) {
                predicates.add(subRoot.get("status").in(statuses));
            }
            if (planIds != null && !planIds.isEmpty()) {
                predicates.add(subRoot.get("planId").in(planIds));
            }
            sub.select(subRoot.get("tutorId"))
                    .where(predicates.toArray(new Predicate[0]));
            Predicate existsPredicate = root.get("id").in(sub);
            if (requireNotExists) {
                return cb.not(existsPredicate);
            }
            return existsPredicate;
        };
    }

    private static Specification<TutorSql> banned(Boolean banned) {
        return (root, query, cb) -> {
            if (banned == null) {
                return cb.conjunction();
            }
            Instant now = Instant.now();
            if (Boolean.TRUE.equals(banned)) {
                return cb.greaterThan(root.get("bannedUntil"), now);
            }
            return cb.or(
                    cb.isNull(root.get("bannedUntil")),
                    cb.lessThanOrEqualTo(root.get("bannedUntil"), now)
            );
        };
    }
}
