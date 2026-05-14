package com.vn.edufy.infrastructure.specification;

import com.vn.edufy.business.dto.orderitem.OrderItemFilterDTO;
import com.vn.edufy.common.enums.orderitem.Status;
import com.vn.edufy.infrastructure.entity.OrderItemSql;
import com.vn.edufy.infrastructure.entity.OrderSql;
import org.springframework.data.jpa.domain.Specification;

import java.math.BigDecimal;
import java.time.Instant;


public class OrderItemSpecification {

    public static Specification<OrderItemSql> filterBySessionId(String sessionId) {
        return (root, query, cb) -> {
            if (sessionId == null || sessionId.isBlank()) {
                return cb.conjunction();
            }
            return cb.equal(root.get("sessionId"), sessionId);
        };
    }

    public static Specification<OrderItemSql> filterByStatus(Status status) {
        return (root, query, cb) -> {
            if (status == null) {
                return cb.conjunction();
            }
            return cb.equal(root.get("status"), status);
        };
    }

    public static Specification<OrderItemSql> filterByPriceRange(BigDecimal minPrice, BigDecimal maxPrice) {
        return (root, query, cb) -> {
            if (minPrice == null && maxPrice == null) {
                return cb.conjunction();
            }
            if (minPrice != null && maxPrice != null) {
                return cb.between(root.get("price"), minPrice, maxPrice);
            }
            if (minPrice != null) {
                return cb.greaterThanOrEqualTo(root.get("price"), minPrice);
            }
            return cb.lessThanOrEqualTo(root.get("price"), maxPrice);
        };
    }

    public static Specification<OrderItemSql> filterByCreatedDate(Instant from, Instant to) {
        return (root, query, cb) -> {
            if (from == null && to == null) {
                return cb.conjunction();
            }
            if (from != null && to != null) {
                return cb.between(root.get("createdDate"), from, to);
            }
            if (from != null) {
                return cb.greaterThanOrEqualTo(root.get("createdDate"), from);
            }
            return cb.lessThanOrEqualTo(root.get("createdDate"), to);
        };
    }

    public static Specification<OrderItemSql> isNotDeleted() {
        return (root, query, cb) -> cb.isFalse(root.get("isDeleted"));
    }

    public static Specification<OrderItemSql> filterByStudentId(String studentId) {
        return (root, query, cb) -> {
            if (studentId == null || studentId.isBlank()) {
                return cb.conjunction();
            }
            var subquery = query.subquery(String.class);
            var orderRoot = subquery.from(OrderSql.class);
            subquery.select(orderRoot.get("id"))
                    .where(
                            cb.equal(orderRoot.get("studentId"), studentId),
                            cb.isFalse(orderRoot.get("isDeleted"))
                    );
            return root.get("orderId").in(subquery);
        };
    }

    public static Specification<OrderItemSql> buildSpecification(OrderItemFilterDTO filter) {
        Specification<OrderItemSql> spec = Specification.allOf(isNotDeleted());
        if (filter == null) {
            return spec;
        }
        spec = spec.and(filterBySessionId(filter.getSessionId()));
        spec = spec.and(filterByStatus(filter.getStatus()));
        spec = spec.and(filterByPriceRange(filter.getMinPrice(), filter.getMaxPrice()));
        spec = spec.and(filterByCreatedDate(filter.getCreatedFrom(), filter.getCreatedTo()));
        return spec;
    }

    public static Specification<OrderItemSql> buildSpecificationForStudent(OrderItemFilterDTO filter, String studentId) {
        Specification<OrderItemSql> spec = Specification.allOf(isNotDeleted())
                .and(filterByStudentId(studentId));
        if (filter == null) {
            return spec;
        }
        spec = spec.and(filterBySessionId(filter.getSessionId()));
        spec = spec.and(filterByStatus(filter.getStatus()));
        spec = spec.and(filterByPriceRange(filter.getMinPrice(), filter.getMaxPrice()));
        spec = spec.and(filterByCreatedDate(filter.getCreatedFrom(), filter.getCreatedTo()));
        return spec;
    }
}
