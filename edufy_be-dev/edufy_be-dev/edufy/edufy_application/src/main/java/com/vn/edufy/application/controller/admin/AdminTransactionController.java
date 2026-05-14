package com.vn.edufy.application.controller.admin;

import com.vn.common_core.response.BaseResponse;
import com.vn.edufy.application.dto.response.common.PageResponse;
import com.vn.edufy.business.dto.admin.AdminTransactionDetailDTO;
import com.vn.edufy.business.dto.admin.TransactionAdminSummaryDTO;
import com.vn.edufy.business.dto.admin.criteria.AdminTransactionSearchCriteriaDTO;
import com.vn.edufy.business.service.admin.AdminTransactionService;
import com.vn.edufy.common.constant.DateTimeConstant;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;

@RestController
@RequiredArgsConstructor
@RequestMapping("/v1/admin/transactions")
public class AdminTransactionController {

    private final AdminTransactionService adminTransactionService;

    @GetMapping
    public BaseResponse<PageResponse<TransactionAdminSummaryDTO>> searchTransactions(
            @ModelAttribute @Valid AdminTransactionSearchCriteriaDTO criteria) {
        return BaseResponse.success(PageResponse.from(adminTransactionService.searchTransactions(criteria)));
    }

    @GetMapping("/{id}")
    public BaseResponse<AdminTransactionDetailDTO> getTransactionDetail(@PathVariable String id) {
        return BaseResponse.success(adminTransactionService.getDetail(id));
    }

    @PatchMapping("/{id}/confirm")
    public BaseResponse<AdminTransactionDetailDTO> confirmTransaction(@PathVariable String id) {
        return BaseResponse.success(adminTransactionService.confirmReceived(id));
    }

    @GetMapping("/export")
    public ResponseEntity<byte[]> exportTransactions(
            @ModelAttribute AdminTransactionSearchCriteriaDTO criteria) {
        byte[] data = adminTransactionService.exportTransactions(criteria);
        String filename = "transactions_" + LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID)
                .format(DateTimeFormatter.ofPattern("yyyyMMdd_HHmmss")) + ".xlsx";
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                .contentType(MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                .body(data);
    }
}
