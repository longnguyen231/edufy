package com.vn.edufy.business.repository;

import com.vn.edufy.business.domain.PayrollRequest;
import com.vn.edufy.business.dto.payroll.PayrollRequestFilterDTO;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface PayrollRequestRepository {
    PayrollRequest findFirstByTutorIdAndMonthAndYearAndStatus(String tutorId, int month, int year);
    PayrollRequest save(PayrollRequest payrollRequest);
    PayrollRequest findById(String id);
    Page<PayrollRequest> findPayrollRequests(Pageable pageable, PayrollRequestFilterDTO filter);
    Page<PayrollRequest> findPayrollRequestsByTutor(Pageable pageable, PayrollRequestFilterDTO filter, String tutorId);
    Page<PayrollRequest> findPayrollRequestsInTrash(Pageable pageable, PayrollRequestFilterDTO filter);
    int softDeleteById(String id);
    int restoreById(String id);
    int hardDeleteById(String id);
}
