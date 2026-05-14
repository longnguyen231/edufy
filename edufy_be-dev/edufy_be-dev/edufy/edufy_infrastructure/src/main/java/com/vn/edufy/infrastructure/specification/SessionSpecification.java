package com.vn.edufy.infrastructure.specification;

import com.vn.edufy.business.dto.session.SessionFilterDTO;
import com.vn.edufy.business.dto.session.SessionTutorFilterDTO;
import com.vn.edufy.common.enums.session.Status;
import com.vn.edufy.infrastructure.entity.OrderItemSql;
import com.vn.edufy.infrastructure.entity.OrderSql;
import com.vn.edufy.infrastructure.entity.SessionSql;
import com.vn.edufy.infrastructure.entity.TransactionSql;
import jakarta.persistence.criteria.*;
import org.springframework.data.jpa.domain.Specification;


import java.math.BigDecimal;
import com.vn.edufy.common.constant.DateTimeConstant;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZonedDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;

public class SessionSpecification {

    public static Specification<SessionSql> filterByNameContaining(String name) {
        return (root, query, cb) -> {
            if (name == null || name.isBlank()) {
                return cb.conjunction();
            }
            String search = name.toLowerCase().trim().replaceAll("\\s+", " ");
            if (search.isEmpty()) {
                return cb.conjunction();
            }

            Expression<String> nameExpr = cb.lower(root.get("name"));
            String[] terms = search.split(" ");
            List<Predicate> predicates = new ArrayList<>();
            for (String term : terms) {
                if (!term.isBlank()) {
                    predicates.add(cb.like(nameExpr, "%" + term + "%"));
                }
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }

    public static Specification<SessionSql> filterByStatus(Status status) {
        return (root, query, cb) -> {
            if (status == null) return cb.conjunction();
            return cb.equal(root.get("status"), status);
        };
    }

    public static Specification<SessionSql> filterByHoldOrNullStatus() {
        return (root, query, cb) -> cb.or(
                cb.isNull(root.get("status")),
                cb.equal(root.get("status"), Status.HOLDING)
        );
    }


    public static Specification<SessionSql> filterByTutorId(String tutorId) {
        return (root, query, cb) -> {
            if (tutorId == null || tutorId.isBlank()) return cb.conjunction();
            return cb.equal(root.get("tutorId"), tutorId);
        };
    }

    public static Specification<SessionSql> filterByStudentId(String studentId) {
        return (root, query, cb) -> {
            if (studentId == null || studentId.isBlank() || query == null) {
                return cb.conjunction();
            }
            Root<OrderItemSql> orderItemRoot = query.from(OrderItemSql.class);
            Root<OrderSql> orderRoot = query.from(OrderSql.class);
            Root<TransactionSql> transactionRoot = query.from(TransactionSql.class);
            Predicate joinSession = cb.equal(orderItemRoot.get("sessionId"), root.get("id"));
            Predicate joinOrder = cb.equal(orderItemRoot.get("orderId"), orderRoot.get("id"));
            Predicate joinTransaction = cb.equal(orderRoot.get("id"), transactionRoot.get("entityId"));
            Predicate matchStudent = cb.equal(orderRoot.get("studentId"), studentId);
            Predicate notFailed = cb.notEqual(
                    orderItemRoot.get("status"),
                    com.vn.edufy.common.enums.orderitem.Status.FAILED
            );
            Predicate notExpired = cb.notEqual(
                    transactionRoot.get("status"),
                    com.vn.edufy.common.enums.transaction.Status.EXPIRED
            );
            Predicate notCancelled = cb.notEqual(
                    transactionRoot.get("status"),
                    com.vn.edufy.common.enums.transaction.Status.CANCELLED
            );
            Predicate notHold = cb.or(
                    cb.isNull(root.get("status")),
                    cb.notEqual(root.get("status"), Status.HOLDING)
            );
            query.distinct(true);
            return cb.and(joinSession, joinOrder, joinTransaction, matchStudent, notFailed, notHold, notExpired, notCancelled);
        };
    }


    public static Specification<SessionSql> filterBySubjectId(String subjectId) {
        return (root, query, cb) -> {
            if (subjectId == null || subjectId.isBlank()) return cb.conjunction();
            return cb.equal(root.get("subjectId"), subjectId);
        };
    }

    public static Specification<SessionSql> filterByPriceBetween(BigDecimal minPrice, BigDecimal maxPrice) {
        return (root, query, cb) -> {
            if (minPrice == null && maxPrice == null) return cb.conjunction();

            List<Predicate> result = new ArrayList<>();
            if (minPrice != null) result.add(cb.greaterThanOrEqualTo(root.get("price"), minPrice));
            if (maxPrice != null) result.add(cb.lessThanOrEqualTo(root.get("price"), maxPrice));

            return cb.and(result.toArray(new Predicate[0]));
        };
    }

    public static Specification<SessionSql> filterByTimeBetween(LocalTime startHour, LocalTime endHour) {
        return (root, query, cb) -> {
            if (startHour == null && endHour == null) return cb.conjunction();

            List<Predicate> preds = new ArrayList<>();
            if (startHour != null) preds.add(cb.greaterThanOrEqualTo(root.get("startHour"), startHour));
            if (endHour != null) preds.add(cb.lessThanOrEqualTo(root.get("endHour"), endHour));

            return cb.and(preds.toArray(new Predicate[0]));
        };
    }

    public static Specification<SessionSql> filterByDateBetween(LocalDate startDate, LocalDate endDate) {
        return (root, query, cb) -> {
            if (startDate == null && endDate == null) return cb.conjunction();

            if (startDate != null && endDate != null)
                return cb.between(root.get("date"), startDate, endDate);
            if (startDate != null)
                return cb.greaterThanOrEqualTo(root.get("date"), startDate);
            return cb.lessThanOrEqualTo(root.get("date"), endDate);
        };
    }
    public static Specification<SessionSql> isNotDeleted() {
        return (root, query, cb) -> cb.isFalse(root.get("isDeleted"));
    }

    public static Specification<SessionSql> filterBySessionIds(Set<String> sessionIds) {
        return (root, query, cb) -> {
            if (sessionIds == null || sessionIds.isEmpty()) {
                return cb.disjunction();
            }
            CriteriaBuilder.In<String> inClause = cb.in(root.get("id"));
            sessionIds.forEach(inClause::value);
            return inClause;
        };
    }

    public static Specification<SessionSql> filterFromInstant(Instant instant) {
        return (root, query, cb) -> {
            if (instant == null) {
                return cb.conjunction();
            }
            ZonedDateTime startDateTime = ZonedDateTime.ofInstant(instant, DateTimeConstant.VIETNAM_ZONE_ID);
            LocalDate startDate = startDateTime.toLocalDate();
            LocalTime startTime = startDateTime.toLocalTime();
            Predicate futureDate = cb.greaterThan(root.get("date"), startDate);
            Predicate sameDateAndTime = cb.and(
                    cb.equal(root.get("date"), startDate),
                    cb.greaterThanOrEqualTo(root.get("startHour"), startTime)
            );
            return cb.or(futureDate, sameDateAndTime);
        };
    }

    public static Specification<SessionSql> filterUntilInstant(Instant instant) {
        return (root, query, cb) -> {
            if (instant == null) {
                return cb.conjunction();
            }
            LocalDate endDate = ZonedDateTime.ofInstant(instant, DateTimeConstant.VIETNAM_ZONE_ID).toLocalDate();
            return cb.lessThanOrEqualTo(root.get("date"), endDate);
        };
    }

    public static Specification<SessionSql> buildSpecificationTutor(SessionFilterDTO filter, String tutorId) {
        Specification<SessionSql> spec = filterByTutorId(tutorId)
                .and(isNotDeleted());
        if (filter == null) {
            return spec;
        }
        spec = spec.and(filterByNameContaining(filter.getName()));
        spec = spec.and(filterByStatus(filter.getStatus()));
        spec = spec.and(filterBySubjectId(filter.getSubjectId()));
        spec = spec.and(filterByDateBetween(filter.getStartDate(), filter.getEndDate()));
        spec = spec.and(filterByTimeBetween(filter.getStartHour(), filter.getEndHour()));
        spec = spec.and(filterByPriceBetween(filter.getMinPrice(), filter.getMaxPrice()));
        return spec;
    }
    public static Specification<SessionSql> buildSpecificationTutor(SessionTutorFilterDTO filter, String tutorId) {
        Specification<SessionSql> spec = filterByTutorId(tutorId)
                .and(isNotDeleted());
        if (filter == null) {
            return spec;
        }
        spec = spec.and(filterByNameContaining(filter.getName()));
        spec = spec.and(filterBySubjectId(filter.getSubjectId()));
        spec = spec.and(filterByDateBetween(filter.getStartDate(), filter.getEndDate()));
        spec = spec.and(filterByTimeBetween(filter.getStartHour(), filter.getEndHour()));
        spec = spec.and(filterByPriceBetween(filter.getMinPrice(), filter.getMaxPrice()));
        return spec;
    }
    public static Specification<SessionSql> buildSpecificationStudent(SessionFilterDTO filter, String studentId) {
        Specification<SessionSql> spec = filterByStudentId(studentId)
                .and(isNotDeleted());
        if (filter == null) {
            return spec;
        }
        spec = spec.and(filterByNameContaining(filter.getName()));
        spec = spec.and(filterBySubjectId(filter.getSubjectId()));
        spec = spec.and(filterByDateBetween(filter.getStartDate(), filter.getEndDate()));
        spec = spec.and(filterByTimeBetween(filter.getStartHour(), filter.getEndHour()));
        spec = spec.and(filterByPriceBetween(filter.getMinPrice(), filter.getMaxPrice()));
        return spec;
    }

    public static Specification<SessionSql> buildSpecificationForPayroll(SessionFilterDTO filter, Set<String> sessionIds) {
        Specification<SessionSql> spec = filterBySessionIds(sessionIds)
                .and(isNotDeleted())
                .and(filterByStatus(Status.COMPLETED));
        if (filter == null) {
            return spec;
        }
        spec = spec.and(filterByNameContaining(filter.getName()));
        spec = spec.and(filterBySubjectId(filter.getSubjectId()));
        spec = spec.and(filterByDateBetween(filter.getStartDate(), filter.getEndDate()));
        spec = spec.and(filterByTimeBetween(filter.getStartHour(), filter.getEndHour()));
        spec = spec.and(filterByPriceBetween(filter.getMinPrice(), filter.getMaxPrice()));
        return spec;
    }
}
