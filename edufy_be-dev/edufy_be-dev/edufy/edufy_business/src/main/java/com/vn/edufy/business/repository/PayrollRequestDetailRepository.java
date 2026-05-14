package com.vn.edufy.business.repository;

import com.vn.edufy.business.domain.PayrollRequestDetail;

import java.util.List;

public interface PayrollRequestDetailRepository {
    void saveAll(List<PayrollRequestDetail> details);
    List<PayrollRequestDetail> findByPayrollRequestId(String payrollRequestId);
}
