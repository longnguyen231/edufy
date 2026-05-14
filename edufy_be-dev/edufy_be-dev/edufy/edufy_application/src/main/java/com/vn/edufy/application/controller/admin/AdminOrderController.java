package com.vn.edufy.application.controller.admin;

import com.vn.common_core.response.BaseResponse;
import com.vn.edufy.application.dto.admin.AdminOrderDetailDTO;
import com.vn.edufy.application.dto.admin.AdminOrderSummaryDTO;
import com.vn.edufy.application.dto.admin.TransactionAdminSummaryDTO;
import com.vn.edufy.application.dto.admin.command.AdminOrderReconcileCommandDTO;
import com.vn.edufy.application.dto.admin.criteria.AdminOrderSearchCriteriaDTO;
import com.vn.edufy.application.dto.response.common.PageResponse;
import com.vn.edufy.application.mapper.admin.AdminCriteriaMapper;
import com.vn.edufy.application.mapper.admin.AdminOrderApiMapper;
import com.vn.edufy.business.service.admin.AdminOrderService;
import com.vn.edufy.common.constant.DateTimeConstant;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/v1/admin/orders")
@PreAuthorize("hasRole('FINANCE') or hasRole('ADMIN') or hasRole('SCHEDULE')")
public class AdminOrderController {

    private final AdminOrderService adminOrderService;
    private final AdminCriteriaMapper adminCriteriaMapper;
    private final AdminOrderApiMapper adminOrderApiMapper;

    @GetMapping
    public BaseResponse<PageResponse<AdminOrderSummaryDTO>> searchOrders(
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "size", defaultValue = "20") int size,
            @RequestParam(value = "sort", required = false) String sort,
            @ModelAttribute @Valid AdminOrderSearchCriteriaDTO criteria) {
        var businessCriteria = adminCriteriaMapper.toBusiness(criteria);
        var result = adminOrderService.searchOrders(businessCriteria, page, size, sort)
                .map(adminOrderApiMapper::toApi);
        return BaseResponse.success(PageResponse.from(result));
    }

    @GetMapping("/{orderId}")
    public BaseResponse<AdminOrderDetailDTO> getOrderDetail(@PathVariable String orderId) {
        return BaseResponse.success(adminOrderApiMapper.toApi(adminOrderService.getOrderDetail(orderId)));
    }

    @GetMapping("/{orderId}/transactions")
    public BaseResponse<List<TransactionAdminSummaryDTO>> getOrderTransactions(@PathVariable String orderId) {
        return BaseResponse.success(adminOrderService.getOrderTransactions(orderId).stream()
                .map(adminOrderApiMapper::toApi)
                .toList());
    }

    @PatchMapping("/{orderId}/reconcile")
    public BaseResponse<Void> reconcileOrder(@PathVariable String orderId,
                                             @RequestBody @Valid AdminOrderReconcileCommandDTO request) {
        request.setOrderId(orderId);
        adminOrderService.reconcileOrder(adminOrderApiMapper.toBiz(request));
        return BaseResponse.success();
    }

    @GetMapping("/export")
    public org.springframework.http.ResponseEntity<byte[]> exportOrders(
            @RequestParam(value = "page", required = false) Integer page,
            @RequestParam(value = "size", required = false) Integer size,
            @RequestParam(value = "sort", required = false) String sort,
            @ModelAttribute AdminOrderSearchCriteriaDTO criteria) {
        byte[] data = adminOrderService.exportOrders(adminCriteriaMapper.toBusiness(criteria), page, size, sort);
        String filename = "orders_" + LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID)
                .format(DateTimeFormatter.ofPattern("yyyyMMdd_HHmmss")) + ".xlsx";
        return org.springframework.http.ResponseEntity.ok()
                .header(org.springframework.http.HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                .contentType(org.springframework.http.MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                .body(data);
    }
}
