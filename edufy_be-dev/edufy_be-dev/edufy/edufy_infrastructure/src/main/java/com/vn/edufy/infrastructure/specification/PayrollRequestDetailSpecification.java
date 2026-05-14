package com.vn.edufy.infrastructure.specification;

import com.vn.edufy.infrastructure.entity.PayrollRequestDetailSql;
import org.springframework.data.jpa.domain.Specification;

public class PayrollRequestDetailSpecification {

    public static Specification<PayrollRequestDetailSql> isNotDeleted() {
        return (root, query, cb) -> cb.isFalse(root.get("isDeleted"));
    }

    public static Specification<PayrollRequestDetailSql> filterByPayrollRequestId(String payrollRequestId) {
        return (root, query, cb) -> {
            if (payrollRequestId == null || payrollRequestId.isBlank()) {
                return cb.conjunction();
            }
            return cb.equal(root.get("payrollRequestId"), payrollRequestId);
        };
    }

    public static Specification<PayrollRequestDetailSql> buildSpecification(String payrollRequestId) {
        return filterByPayrollRequestId(payrollRequestId)
                .and(isNotDeleted());
    }
}
