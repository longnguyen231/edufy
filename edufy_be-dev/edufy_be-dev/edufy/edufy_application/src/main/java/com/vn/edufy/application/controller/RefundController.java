package com.vn.edufy.application.controller;

import com.vn.common_core.response.BaseResponse;
import com.vn.edufy.application.dto.request.refund.RefundDecisionRequestDTO;
import com.vn.edufy.application.dto.request.refund.RefundRequestDTO;
import com.vn.edufy.application.mapper.RefundReqResMapper;
import com.vn.edufy.business.dto.refund.RefundDetailDTO;
import com.vn.edufy.business.dto.refund.RefundListDTO;
import com.vn.edufy.business.dto.refund.RefundSearchDTO;
import com.vn.edufy.business.service.RefundService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Slf4j
@RestController
@RequestMapping("/v1/refunds")
@RequiredArgsConstructor
public class RefundController {
    private final RefundService refundService;
    private final RefundReqResMapper refundReqResMapper;

    @PostMapping
    @PreAuthorize("hasRole('STUDENT')")
    public BaseResponse<String> createRefundByStudent(@RequestBody @Valid RefundRequestDTO refundRequestDTO) {
        refundService.createRefundRequestByStudent(refundReqResMapper.from(refundRequestDTO));
        return BaseResponse.success();
    }

    @PutMapping("{id}")
    @PreAuthorize("hasRole('ADMIN') or hasRole('FINANCE')")
    public BaseResponse<String> responseRefundRequest(@PathVariable String id, @RequestBody @Valid RefundDecisionRequestDTO request) {
        refundService.responseRefundRequest(id, refundReqResMapper.from(request));
        return BaseResponse.success();
    }

    @GetMapping("{id}")
    @PreAuthorize("hasRole('STUDENT') or hasRole('ADMIN') or hasRole('FINANCE')")
    public BaseResponse<RefundDetailDTO> getRefund(@PathVariable String id) {
        return BaseResponse.success(refundService.getRefundDetail(id));
    }

    @GetMapping("student")
    @PreAuthorize("hasRole('STUDENT')")
    public BaseResponse<List<RefundListDTO>> getRefundsByStudent(@ModelAttribute RefundSearchDTO refundRequestDTO) {
        return BaseResponse.success(refundService.getRefundsByStudent(refundRequestDTO));
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN') or hasRole('FINANCE')")
    public BaseResponse<List<RefundListDTO>> getRefunds(@ModelAttribute RefundSearchDTO refundRequestDTO) {
        return BaseResponse.success(refundService.getRefunds(refundRequestDTO));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN') or hasRole('FINANCE')")
    public BaseResponse<Void> softDelete(@PathVariable String id) {
        refundService.softDelete(id);
        return BaseResponse.success();
    }

    @PutMapping("/{id}/restore")
    @PreAuthorize("hasRole('ADMIN') or hasRole('FINANCE')")
    public BaseResponse<Void> restore(@PathVariable String id) {
        refundService.restore(id);
        return BaseResponse.success();
    }

    @DeleteMapping("/{id}/hard")
    @PreAuthorize("hasRole('ADMIN') or hasRole('FINANCE')")
    public BaseResponse<Void> hardDelete(@PathVariable String id) {
        refundService.hardDelete(id);
        return BaseResponse.success();
    }

    @GetMapping("trash")
    @PreAuthorize("hasRole('ADMIN') or hasRole('FINANCE')")
    public BaseResponse<List<RefundListDTO>> getRefundInTrash(@ModelAttribute RefundSearchDTO refundRequestDTO) {
        return BaseResponse.success(refundService.getRefundsInTrash(refundRequestDTO));
    }
}
