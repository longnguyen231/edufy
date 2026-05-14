package com.vn.edufy.application.controller;

import com.vn.common_core.response.BaseResponse;
import com.vn.edufy.business.dto.payroll.*;
import com.vn.edufy.business.dto.session.SessionSearchDTO;
import com.vn.edufy.business.service.PayrollRequestService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Slf4j
@RestController
@RequestMapping("/v1/payrolls")
@RequiredArgsConstructor
public class PayrollRequestController {
    private final PayrollRequestService payrollRequestService;

    @PostMapping
    @PreAuthorize("hasRole('TUTOR')")
    public BaseResponse<Void> create(@RequestBody @Valid CreatePayrollRequestDTO createPayrollRequestDTO) {
        payrollRequestService.createRequest(createPayrollRequestDTO);
        return BaseResponse.success();
    }

    @PatchMapping("{id}")
    @PreAuthorize("hasRole('ADMIN') or hasRole('FINANCE')")
    public BaseResponse<Void> update(@PathVariable String id, @RequestBody EditPayrollRequestDTO editPayrollRequestDTO) {
        payrollRequestService.editRequest(id, editPayrollRequestDTO);
        return BaseResponse.success();
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN') or hasRole('FINANCE')")
    public BaseResponse<List<PayrollRequestDTO>> getPayrollRequests(@ModelAttribute PayrollRequestSearchDTO payrollRequestSearchDTO) {
        return BaseResponse.success(payrollRequestService.getRequests(payrollRequestSearchDTO));
    }

    @GetMapping("trash")
    @PreAuthorize("hasRole('ADMIN') or hasRole('FINANCE')")
    public BaseResponse<List<PayrollRequestDTO>> getPayrollRequestsInTrash(@ModelAttribute PayrollRequestSearchDTO payrollRequestSearchDTO) {
        return BaseResponse.success(payrollRequestService.getRequestsInTrash(payrollRequestSearchDTO));
    }

    @GetMapping("/tutor")
    @PreAuthorize("hasRole('TUTOR')")
    public BaseResponse<List<PayrollRequestDTO>> getPayrollRequestsByTutor(@ModelAttribute PayrollRequestSearchDTO payrollRequestSearchDTO) {
        return BaseResponse.success(payrollRequestService.getTutorRequests(payrollRequestSearchDTO));
    }

    @GetMapping("{id}/sessions")
    @PreAuthorize("hasRole('ADMIN') or hasRole('FINANCE') or hasRole('TUTOR')")
    public BaseResponse<List<PayrollSessionDTO>> getPayrollSessions(@PathVariable String id,
                                                                    @ModelAttribute SessionSearchDTO sessionSearchDTO) {
        return BaseResponse.success(payrollRequestService.getPayrollSessions(id, sessionSearchDTO));
    }

    @GetMapping("{id}/payment")
    @PreAuthorize("hasRole('ADMIN') or hasRole('FINANCE')")
    public BaseResponse<PayrollPaymentInfoDTO> getPayrollPaymentInfo(@PathVariable String id) {
        return BaseResponse.success(payrollRequestService.getPayrollPaymentInfo(id));
    }

    @GetMapping("{id}/attachment")
    public BaseResponse<List<PayrollAttachmentDTO>> getPayrollAttachment(@PathVariable String id) {
        return BaseResponse.success(payrollRequestService.getPayrollAttachment(id));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN') or hasRole('FINANCE')")
    public BaseResponse<Void> softDelete(@PathVariable String id) {
        payrollRequestService.softDeleteById(id);
        return BaseResponse.success();
    }

    @PutMapping("/{id}/restore")
    @PreAuthorize("hasRole('ADMIN') or hasRole('FINANCE')")
    public BaseResponse<Void> restore(@PathVariable String id) {
        payrollRequestService.restoreById(id);
        return BaseResponse.success();
    }

    @DeleteMapping("/{id}/hard")
    @PreAuthorize("hasRole('ADMIN') or hasRole('FINANCE')")
    public BaseResponse<Void> hardDelete(@PathVariable String id) {
        payrollRequestService.hardDeleteById(id);
        return BaseResponse.success();
    }
}
