package com.vn.edufy.application.controller.admin;

import com.vn.common_core.response.BaseResponse;
import com.vn.edufy.application.dto.request.common.DeleteRequest;
import com.vn.edufy.application.dto.response.common.PageResponse;
import com.vn.edufy.application.dto.response.common.RecycleResponse;
import com.vn.edufy.business.dto.recyclebin.DeletionMetadataDTO;
import com.vn.edufy.business.dto.subscription.AdminSubscriptionPlanCreateRequestDTO;
import com.vn.edufy.business.dto.subscription.AdminSubscriptionPlanDetailResponseDTO;
import com.vn.edufy.business.dto.subscription.AdminSubscriptionPlanResponse;
import com.vn.edufy.business.dto.subscription.AdminSubscriptionPlanSearchRequestDTO;
import com.vn.edufy.business.dto.subscription.AdminSubscriptionPlanUpdateRequestDTO;
import com.vn.edufy.business.dto.subscription.PlanPopularityItemViewDTO;
import com.vn.edufy.business.service.SubscriptionService;
import com.vn.edufy.common.constant.DateTimeConstant;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;

@RestController
@RequestMapping("/v1/admin/subscription-plans")
@RequiredArgsConstructor
@Validated
@PreAuthorize("hasRole('FINANCE') or hasRole('ADMIN') or hasRole('SCHEDULE')")
public class AdminSubscriptionPlanController {

    private final SubscriptionService subscriptionService;

    @PostMapping
    public BaseResponse<AdminSubscriptionPlanResponse> createPlan(
            @Valid @RequestBody AdminSubscriptionPlanCreateRequestDTO request
    ) {
        return BaseResponse.success(subscriptionService.createAdminPlan(request));
    }

    @PutMapping("/{id}")
    public BaseResponse<AdminSubscriptionPlanResponse> updatePlan(
            @PathVariable String id,
            @Valid @RequestBody AdminSubscriptionPlanUpdateRequestDTO request
    ) {
        return BaseResponse.success(subscriptionService.updateAdminPlan(id, request));
    }

    @DeleteMapping("/{id}")
    public BaseResponse<RecycleResponse> deletePlan(@PathVariable String id, @RequestBody(required = false) DeleteRequest request) {
        DeleteRequest working = request != null ? request : new DeleteRequest();
        var record = subscriptionService.deleteSubscriptionPlan(id, buildMetadata("SUBSCRIPTION_PLAN", id, working));
        return BaseResponse.success(new RecycleResponse(record != null ? record.getId() : null));
    }

    @PostMapping("/{id}/restore")
    public BaseResponse<Void> restorePlan(@PathVariable String id) {
        subscriptionService.restoreSubscriptionPlan(id);
        return BaseResponse.success();
    }

    @GetMapping("/{id}")
    public BaseResponse<AdminSubscriptionPlanDetailResponseDTO> getDetail(@PathVariable String id) {
        return BaseResponse.success(subscriptionService.getDetail(id));
    }

    @GetMapping
    public BaseResponse<PageResponse<AdminSubscriptionPlanResponse>> search(
            @ModelAttribute @Valid AdminSubscriptionPlanSearchRequestDTO searchRequest,
            @RequestParam(value = "page", required = false) Integer page,
            @RequestParam(value = "size", required = false) Integer size,
            @RequestParam(value = "sort", required = false) String sort
    ) {
        if (searchRequest != null) {
            if (page != null) {
                searchRequest.setPage(page);
            }
            if (size != null) {
                searchRequest.setSize(size);
            }
            if (sort != null) {
                searchRequest.setSort(sort);
            }
        }
        return BaseResponse.success(PageResponse.from(subscriptionService.search(searchRequest)));
    }

    @GetMapping("/metrics/popularity")
    public BaseResponse<List<PlanPopularityItemViewDTO>> popularity(
            @RequestParam(value = "limit", defaultValue = "5") int limit
    ) {
        return BaseResponse.success(subscriptionService.getPopularityView(limit));
    }

    @GetMapping("/export")
    public org.springframework.http.ResponseEntity<byte[]> exportPlans(
            @ModelAttribute @Valid AdminSubscriptionPlanSearchRequestDTO searchRequest,
            @RequestParam(value = "sort", required = false) String sort
    ) {
        if (searchRequest != null && sort != null) {
            searchRequest.setSort(sort);
        }
        byte[] data = subscriptionService.exportPlans(searchRequest);
        String filename = "subscription_plans_" + LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID)
                .format(DateTimeFormatter.ofPattern("yyyyMMdd_HHmmss")) + ".xlsx";
        return org.springframework.http.ResponseEntity.ok()
                .header(org.springframework.http.HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                .contentType(org.springframework.http.MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                .body(data);
    }

    private DeletionMetadataDTO buildMetadata(String entityType, String id, DeleteRequest request) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        String adminId = auth != null ? auth.getName() : "unknown";
        return DeletionMetadataDTO.builder()
                .entityType(entityType)
                .entityId(id)
                .module(request.getModule())
                .reason(request.getReason())
                .deletedBy(adminId)
                .build();
    }
}
