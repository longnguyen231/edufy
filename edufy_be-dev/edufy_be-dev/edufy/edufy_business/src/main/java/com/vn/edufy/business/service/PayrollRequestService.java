package com.vn.edufy.business.service;

import com.vn.edufy.business.dto.payroll.*;
import com.vn.edufy.business.dto.session.SessionSearchDTO;
import org.springframework.data.domain.Page;

import java.util.List;

public interface PayrollRequestService {
    void createRequest(CreatePayrollRequestDTO createPayrollRequestDTO);
    void editRequest(String id, EditPayrollRequestDTO editPayrollRequestDTO);
    Page<PayrollRequestDTO> getRequests(PayrollRequestSearchDTO payrollRequestSearchDTO);
    Page<PayrollSessionDTO> getPayrollSessions(String payrollRequestId, SessionSearchDTO sessionSearchDTO);
    PayrollPaymentInfoDTO getPayrollPaymentInfo(String payrollRequestId);
    Page<PayrollRequestDTO> getTutorRequests(PayrollRequestSearchDTO payrollRequestSearchDTO);
    List<PayrollAttachmentDTO> getPayrollAttachment(String id);
    Page<PayrollRequestDTO> getRequestsInTrash(PayrollRequestSearchDTO payrollRequestSearchDTO);
    void softDeleteById(String id);
    void restoreById(String id);
    void hardDeleteById(String id);
}
