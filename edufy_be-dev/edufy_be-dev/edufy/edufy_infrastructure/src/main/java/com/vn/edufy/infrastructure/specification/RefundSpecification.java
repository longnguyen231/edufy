package com.vn.edufy.infrastructure.specification;

import com.vn.edufy.business.dto.refund.RefundFilterDTO;
import com.vn.edufy.common.enums.refund.Status;
import com.vn.edufy.infrastructure.entity.RefundSql;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.jpa.domain.Specification;

import java.math.BigDecimal;

@Slf4j
public class RefundSpecification {

    public static Specification<RefundSql> filterByBankName(String bankName) {
        return (root, query, cb) -> {
            if (bankName == null || bankName.isBlank()) {
                return cb.conjunction();
            }
            return cb.like(cb.lower(root.get("bankName")), "%" + bankName.toLowerCase() + "%");
        };
    }

    public static Specification<RefundSql> filterByAccountName(String accountName) {
        return (root, query, cb) -> {
            if (accountName == null || accountName.isBlank()) {
                return cb.conjunction();
            }
            return cb.like(cb.lower(root.get("accountName")), "%" + accountName.toLowerCase() + "%");
        };
    }

    public static Specification<RefundSql> filterByAccountNumber(String accountNumber) {
        return (root, query, cb) -> {
            if (accountNumber == null || accountNumber.isBlank()) {
                return cb.conjunction();
            }
            return cb.like(cb.lower(root.get("accountNumber")), "%" + accountNumber.toLowerCase() + "%");
        };
    }

    public static Specification<RefundSql> filterByAmount(BigDecimal minAmount, BigDecimal maxAmount) {
        return (root, query, cb) -> {
            if (minAmount == null && maxAmount == null) {
                return cb.conjunction();
            } else if (minAmount != null && maxAmount != null) {
                return cb.between(root.get("amount"), minAmount, maxAmount);
            } else if (minAmount != null) {
                return cb.greaterThanOrEqualTo(root.get("amount"), minAmount);
            } else {
                return cb.lessThanOrEqualTo(root.get("amount"), maxAmount);
            }
        };
    }


    public static Specification<RefundSql> filterByStatus(Status status) {
        return (root, query, cb) -> {
            if (status == null) {
                return cb.conjunction();
            }
            return cb.equal(root.get("status"), status);
        };
    }

    public static Specification<RefundSql> filterByStudentId(String studentId) {
        return (root, query, cb) -> {
            if (studentId == null || studentId.isBlank()) {
                return cb.conjunction();
            }
            return cb.equal(root.get("studentId"), studentId);
        };
    }

    public static Specification<RefundSql> isNotDeleted() {
        return (root, query, cb) -> cb.isFalse(root.get("isDeleted"));
    }
    public static Specification<RefundSql> isDeleted() {
        return (root, query, cb) -> cb.isTrue(root.get("isDeleted"));
    }
    public static Specification<RefundSql> buildSpecification(RefundFilterDTO filter) {
        Specification<RefundSql> spec = isNotDeleted();
        return applyCommonFilters(filter, spec);
    }

    public static Specification<RefundSql> buildDeletedSpecification(RefundFilterDTO filter) {
        Specification<RefundSql> spec = isDeleted();
        return applyCommonFilters(filter, spec);
    }
    public static Specification<RefundSql> buildSpecificationForStudent(RefundFilterDTO filter, String studentId) {
        Specification<RefundSql> spec = filterByStudentId(studentId)
                .and(isNotDeleted());
        return applyCommonFilters(filter, spec);
    }

    private static Specification<RefundSql> applyCommonFilters(RefundFilterDTO filter, Specification<RefundSql> spec) {
        if (filter == null) {
            return spec;
        }
        spec = spec.and(filterByBankName(filter.getBankName()));
        spec = spec.and(filterByAccountName(filter.getAccountName()));
        spec = spec.and(filterByAccountNumber(filter.getAccountNumber()));
        spec = spec.and(filterByAmount(filter.getMinAmount(), filter.getMaxAmount()));
        spec = spec.and(filterByStatus(filter.getStatus()));
        return spec;
    }
}
