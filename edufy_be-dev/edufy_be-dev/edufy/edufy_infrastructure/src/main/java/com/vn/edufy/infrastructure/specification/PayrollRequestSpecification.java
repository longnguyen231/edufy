package com.vn.edufy.infrastructure.specification;

import com.vn.edufy.business.dto.payroll.PayrollRequestFilterDTO;
import com.vn.edufy.common.enums.payroll.PayrollStatus;
import com.vn.edufy.infrastructure.entity.PayrollRequestSql;
import org.springframework.data.jpa.domain.Specification;

import java.math.BigDecimal;

public class PayrollRequestSpecification {

    public static Specification<PayrollRequestSql> payrollIsNotDeleted() {
        return (root, query, cb) -> cb.isFalse(root.get("isDeleted"));
    }

    public static Specification<PayrollRequestSql> payrollIsDeleted() {
        return (root, query, cb) -> cb.isTrue(root.get("isDeleted"));
    }

    public static Specification<PayrollRequestSql> filterPayrollByBankName(String bankName) {
        return (root, query, cb) -> {
            if (bankName == null || bankName.isBlank()) {
                return cb.conjunction();
            }
            return cb.like(cb.lower(root.get("bankName")), "%" + bankName.toLowerCase() + "%");
        };
    }

    public static Specification<PayrollRequestSql> filterPayrollByAccountName(String accountName) {
        return (root, query, cb) -> {
            if (accountName == null || accountName.isBlank()) {
                return cb.conjunction();
            }
            return cb.like(cb.lower(root.get("accountName")), "%" + accountName.toLowerCase() + "%");
        };
    }

    public static Specification<PayrollRequestSql> filterPayrollByAccountNumber(String accountNumber) {
        return (root, query, cb) -> {
            if (accountNumber == null || accountNumber.isBlank()) {
                return cb.conjunction();
            }
            return cb.like(cb.lower(root.get("accountNumber")), "%" + accountNumber.toLowerCase() + "%");
        };
    }

    public static Specification<PayrollRequestSql> filterPayrollByAmount(BigDecimal minAmount, BigDecimal maxAmount) {
        return (root, query, cb) -> {
            if (minAmount == null && maxAmount == null) {
                return cb.conjunction();
            } else if (minAmount != null && maxAmount != null) {
                return cb.between(root.get("totalAmount"), minAmount, maxAmount);
            } else if (minAmount != null) {
                return cb.greaterThanOrEqualTo(root.get("totalAmount"), minAmount);
            } else {
                return cb.lessThanOrEqualTo(root.get("totalAmount"), maxAmount);
            }
        };
    }

    public static Specification<PayrollRequestSql> filterPayrollByStatus(PayrollStatus status) {
        return (root, query, cb) -> {
            if (status == null) {
                return cb.conjunction();
            }
            return cb.equal(root.get("status"), status);
        };
    }

    public static Specification<PayrollRequestSql> filterPayrollByMonth(Integer month) {
        return (root, query, cb) -> {
            if (month == null) {
                return cb.conjunction();
            }
            return cb.equal(root.get("month"), month);
        };
    }

    public static Specification<PayrollRequestSql> filterPayrollByYear(Integer year) {
        return (root, query, cb) -> {
            if (year == null) {
                return cb.conjunction();
            }
            return cb.equal(root.get("year"), year);
        };
    }

    public static Specification<PayrollRequestSql> filterPayrollByTutorId(String tutorId) {
        return (root, query, cb) -> {
            if (tutorId == null || tutorId.isBlank()) {
                return cb.conjunction();
            }
            return cb.equal(root.get("tutorId"), tutorId);
        };
    }

    public static Specification<PayrollRequestSql> buildPayrollSpecification(PayrollRequestFilterDTO filter) {
        Specification<PayrollRequestSql> spec = payrollIsNotDeleted();
        if (filter == null) {
            return spec;
        }
        spec = spec.and(filterPayrollByBankName(filter.getBankName()));
        spec = spec.and(filterPayrollByAccountName(filter.getAccountName()));
        spec = spec.and(filterPayrollByAccountNumber(filter.getAccountNumber()));
        spec = spec.and(filterPayrollByAmount(filter.getMinAmount(), filter.getMaxAmount()));
        spec = spec.and(filterPayrollByStatus(filter.getStatus()));
        spec = spec.and(filterPayrollByMonth(filter.getMonth()));
        spec = spec.and(filterPayrollByYear(filter.getYear()));
        return spec;
    }

    public static Specification<PayrollRequestSql> buildDeletedSpecification(PayrollRequestFilterDTO filter) {
        Specification<PayrollRequestSql> spec = payrollIsDeleted();
        if (filter == null) {
            return spec;
        }
        spec = spec.and(filterPayrollByBankName(filter.getBankName()));
        spec = spec.and(filterPayrollByAccountName(filter.getAccountName()));
        spec = spec.and(filterPayrollByAccountNumber(filter.getAccountNumber()));
        spec = spec.and(filterPayrollByAmount(filter.getMinAmount(), filter.getMaxAmount()));
        spec = spec.and(filterPayrollByStatus(filter.getStatus()));
        spec = spec.and(filterPayrollByMonth(filter.getMonth()));
        spec = spec.and(filterPayrollByYear(filter.getYear()));
        return spec;
    }

    public static Specification<PayrollRequestSql> buildPayrollSpecificationForTutor(PayrollRequestFilterDTO filter, String tutorId) {
        Specification<PayrollRequestSql> spec = payrollIsNotDeleted()
                .and(filterPayrollByTutorId(tutorId));
        if (filter == null) {
            return spec;
        }
        spec = spec.and(filterPayrollByBankName(filter.getBankName()));
        spec = spec.and(filterPayrollByAccountName(filter.getAccountName()));
        spec = spec.and(filterPayrollByAccountNumber(filter.getAccountNumber()));
        spec = spec.and(filterPayrollByAmount(filter.getMinAmount(), filter.getMaxAmount()));
        spec = spec.and(filterPayrollByStatus(filter.getStatus()));
        spec = spec.and(filterPayrollByMonth(filter.getMonth()));
        spec = spec.and(filterPayrollByYear(filter.getYear()));
        return spec;
    }
}
