package com.vn.edufy.business.service.impl;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.vn.common_core.exception.BusinessException;
import com.vn.edufy.business.domain.RecycleBinRecord;
import com.vn.edufy.business.domain.SubscriptionPlan;
import com.vn.edufy.business.dto.recyclebin.DeletionMetadataDTO;
import com.vn.edufy.business.dto.subscription.AdminSubscriptionPlanCreateRequestDTO;
import com.vn.edufy.business.dto.subscription.AdminSubscriptionPlanDetailResponseDTO;
import com.vn.edufy.business.dto.subscription.AdminSubscriptionPlanResponse;
import com.vn.edufy.business.dto.subscription.AdminSubscriptionPlanSearchRequestDTO;
import com.vn.edufy.business.dto.subscription.AdminSubscriptionPlanUpdateRequestDTO;
import com.vn.edufy.business.dto.subscription.PlanPopularityItemViewDTO;
import com.vn.edufy.business.dto.subscription.SubscriptionPlanMetricsDTO;
import com.vn.edufy.business.dto.subscription.SubscriptionPlanMetricsViewDTO;
import com.vn.edufy.business.dto.subscription.SubscriptionPlanPopularity;
import com.vn.edufy.business.dto.subscription.SubscriptionPlanSearchCriteria;
import com.vn.edufy.business.port.ExcelExportPort;
import com.vn.edufy.business.repository.SubscriptionRepository;
import com.vn.edufy.business.repository.TutorSubscriptionRepository;
import com.vn.edufy.business.service.SubscriptionService;
import com.vn.edufy.business.service.RecycleBinService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class SubscriptionServiceImpl implements SubscriptionService {
    private final SubscriptionRepository subscriptionRepository;
    private final TutorSubscriptionRepository tutorSubscriptionRepository;
    private final ExcelExportPort excelExportPort;
    private final RecycleBinService recycleBinService;
    private final ObjectMapper objectMapper;
    private static final int EXPORT_BATCH = 2000;
    private static final java.util.Map<String, String> SORT_FIELDS = java.util.Map.of(
            "createddate", "createdDate",
            "lastmodifieddate", "lastModifiedDate",
            "code", "code",
            "name", "name",
            "depositamount", "depositAmount",
            "durationmonths", "durationMonths",
            "searchboostweight", "searchBoostWeight"
    );

    @Override
    public AdminSubscriptionPlanResponse createAdminPlan(AdminSubscriptionPlanCreateRequestDTO request) {
        SubscriptionPlan plan = toDomain(request);
        SubscriptionPlan saved = createSubscriptionPlan(plan);
        return toAdminResponse(saved, getMetrics(saved.getId()));
    }

    @Override
    public AdminSubscriptionPlanResponse updateAdminPlan(String id, AdminSubscriptionPlanUpdateRequestDTO request) {
        SubscriptionPlan plan = toDomain(request);
        SubscriptionPlan updated = updateSubscriptionPlan(id, plan);
        return toAdminResponse(updated, getMetrics(updated.getId()));
    }

    @Override
    public SubscriptionPlan createSubscriptionPlan(SubscriptionPlan subscriptionPlan) {
        subscriptionRepository.getSubscriptionPlanByCode(subscriptionPlan.getCode())
                .ifPresent(existingPlan -> {
                    throw new BusinessException(
                            HttpStatus.CONFLICT.value(),
                            "Subscription code is already existed",
                            HttpStatus.CONFLICT
                    );
                });
        return subscriptionRepository.saveSubscriptionPlan(subscriptionPlan);
    }

    @Override
    public List<SubscriptionPlan> getAllSubscriptionPlan() {
        return subscriptionRepository.getAll();
    }

    @Override
    public SubscriptionPlan updateSubscriptionPlan(String id, SubscriptionPlan subscriptionPlan) {
        SubscriptionPlan existing = getById(id, true);
        if (subscriptionPlan.getCode() != null && !subscriptionPlan.getCode().equals(existing.getCode())) {
            subscriptionRepository.getSubscriptionPlanByCode(subscriptionPlan.getCode())
                    .filter(plan -> !Objects.equals(plan.getId(), id))
                    .ifPresent(plan -> {
                        throw new BusinessException(
                                HttpStatus.CONFLICT.value(),
                                "Subscription code is already existed",
                                HttpStatus.CONFLICT
                        );
                    });
            existing.setCode(subscriptionPlan.getCode());
        }
        if (subscriptionPlan.getName() != null) {
            existing.setName(subscriptionPlan.getName());
        }
        if (subscriptionPlan.getDescription() != null) {
            existing.setDescription(subscriptionPlan.getDescription());
        }
        if (subscriptionPlan.getDurationMonths() != null) {
            existing.setDurationMonths(subscriptionPlan.getDurationMonths());
        }
        if (subscriptionPlan.getWeeklyMaxSessions() != null) {
            existing.setWeeklyMaxSessions(subscriptionPlan.getWeeklyMaxSessions());
        }
        if (subscriptionPlan.getDepositAmount() != null) {
            existing.setDepositAmount(subscriptionPlan.getDepositAmount());
        }
        if (subscriptionPlan.getSearchBoostWeight() != null) {
            existing.setSearchBoostWeight(subscriptionPlan.getSearchBoostWeight());
        }
        if (subscriptionPlan.getRefundEligibilityDays() != null) {
            existing.setRefundEligibilityDays(subscriptionPlan.getRefundEligibilityDays());
        }
        if (subscriptionPlan.getRefundAmountType() != null) {
            existing.setRefundAmountType(subscriptionPlan.getRefundAmountType());
        }
        if (subscriptionPlan.getRefundAmountValue() != null) {
            existing.setRefundAmountValue(subscriptionPlan.getRefundAmountValue());
        }
        return subscriptionRepository.saveSubscriptionPlan(existing);
    }

    @Override
    public RecycleBinRecord deleteSubscriptionPlan(String id, DeletionMetadataDTO metadata) {
        SubscriptionPlan existing = getById(id, true);
        if (Boolean.TRUE.equals(existing.getIsDeleted())) {
            return null;
        }
        if (tutorSubscriptionRepository.existsCurrentByPlanId(id)) {
            throw new BusinessException(
                    HttpStatus.CONFLICT.value(),
                    "Không thể xóa gói đăng ký hiện đang sử dụng",
                    HttpStatus.CONFLICT
            );
        }
        existing.setIsDeleted(true);
        subscriptionRepository.saveSubscriptionPlan(existing);
        return recycleBinService.softDelete(metadata, new RecycleBinService.SnapshotData(
                toJson(existing),
                null
        ));
    }

    @Override
    public void restoreSubscriptionPlan(String id) {
        SubscriptionPlan existing = getById(id, true);
        if (!Boolean.TRUE.equals(existing.getIsDeleted())) {
            return;
        }
        existing.setIsDeleted(false);
        subscriptionRepository.saveSubscriptionPlan(existing);
    }

    @Override
    public SubscriptionPlan getById(String id, boolean includeDeleted) {
        Optional<SubscriptionPlan> planOpt = includeDeleted
                ? subscriptionRepository.getSubscriptionPlanByIdIncludingDeleted(id)
                : subscriptionRepository.getSubscriptionPlanById(id);
        return planOpt.orElseThrow(() -> new BusinessException(
                HttpStatus.NOT_FOUND.value(),
                "Subscription not found",
                HttpStatus.NOT_FOUND
        ));
    }

    @Override
    public Page<SubscriptionPlan> search(SubscriptionPlanSearchCriteria criteria, Pageable pageable) {
        return subscriptionRepository.search(criteria, pageable);
    }

    @Override
    public Page<AdminSubscriptionPlanResponse> search(AdminSubscriptionPlanSearchRequestDTO request) {
        AdminSubscriptionPlanSearchRequestDTO working = normalizeSearchRequest(request);
        Pageable pageable = buildPageable(working);
        SubscriptionPlanSearchCriteria criteria = toCriteria(working);
        return subscriptionRepository.search(criteria, pageable)
                .map(plan -> toAdminResponse(plan, getMetrics(plan.getId())));
    }

    @Override
    public AdminSubscriptionPlanDetailResponseDTO getDetail(String id) {
        SubscriptionPlan plan = getById(id, true);
        SubscriptionPlanMetricsDTO metrics = getMetrics(id);
        AdminSubscriptionPlanDetailResponseDTO detail = new AdminSubscriptionPlanDetailResponseDTO();
        applyAdminResponse(detail, plan, metrics);
        detail.setMetrics(toMetricsView(metrics));
        return detail;
    }

    @Override
    public SubscriptionPlanMetricsDTO getMetrics(String planId) {
        SubscriptionPlan plan = getById(planId, true);
        SubscriptionPlanMetricsDTO metrics = tutorSubscriptionRepository.getPlanMetrics(plan.getId());
        return metrics != null ? metrics : SubscriptionPlanMetricsDTO.empty(planId);
    }

    @Override
    public List<SubscriptionPlanPopularity> getPopularity(int limit) {
        List<SubscriptionPlanMetricsDTO> metrics = tutorSubscriptionRepository.getAllPlanMetrics();
        if (metrics.isEmpty()) {
            return List.of();
        }
        return metrics.stream()
                .sorted((a, b) -> Long.compare(b.getTotalRegistrations(), a.getTotalRegistrations()))
                .limit(limit > 0 ? limit : metrics.size())
                .map(m -> SubscriptionPlanPopularity.builder()
                        .planId(m.getPlanId())
                        .totalRegistrations(m.getTotalRegistrations())
                        .build())
                .collect(Collectors.toList());
    }

    @Override
    public List<PlanPopularityItemViewDTO> getPopularityView(int limit) {
        List<SubscriptionPlanPopularity> popularity = getPopularity(limit);
        if (popularity.isEmpty()) {
            return List.of();
        }
        java.util.Map<String, SubscriptionPlanPopularity> popularityMap = popularity.stream()
                .collect(Collectors.toMap(SubscriptionPlanPopularity::getPlanId, p -> p));
        return popularity.stream()
                .map(item -> {
                    SubscriptionPlan plan = getById(item.getPlanId(), true);
                    return new PlanPopularityItemViewDTO(
                            toAdminResponse(plan, getMetrics(plan.getId())),
                            item.getTotalRegistrations()
                    );
                })
                .toList();
    }

    @Override
    public byte[] exportPlans(SubscriptionPlanSearchCriteria criteria) {
        SubscriptionPlanSearchCriteria working = criteria != null ? criteria : SubscriptionPlanSearchCriteria.builder().build();
        int page = 0;
        java.util.List<java.util.List<Object>> rows = new java.util.ArrayList<>();
        Page<SubscriptionPlan> result;
        do {
            result = subscriptionRepository.search(working, PageRequest.of(page, EXPORT_BATCH));
            result.getContent().forEach(plan -> {
                SubscriptionPlanMetricsDTO metrics = tutorSubscriptionRepository.getPlanMetrics(plan.getId());
                rows.add(java.util.List.of(
                        plan.getId(),
                        plan.getCode(),
                        plan.getName(),
                        plan.getDurationMonths(),
                        plan.getWeeklyMaxSessions(),
                        plan.getDepositAmount(),
                        plan.getSearchBoostWeight(),
                        plan.getRefundAmountType(),
                        plan.getRefundAmountValue(),
                        metrics != null ? metrics.getTotalRegistrations() : 0,
                        metrics != null ? metrics.getActiveCount() : 0,
                        metrics != null ? metrics.getPendingPaymentCount() : 0,
                        metrics != null ? metrics.getRefundedCount() : 0,
                        metrics != null ? metrics.getCurrentUsageCount() : 0,
                        plan.getCreatedDate(),
                        plan.getLastModifiedDate()
                ));
            });
            page++;
        } while (result.hasNext());

        var columns = java.util.List.of(
                ExcelExportPort.Column.builder().header("Plan ID").type(ExcelExportPort.ColumnType.TEXT).build(),
                ExcelExportPort.Column.builder().header("Code").type(ExcelExportPort.ColumnType.TEXT).build(),
                ExcelExportPort.Column.builder().header("Name").type(ExcelExportPort.ColumnType.TEXT).build(),
                ExcelExportPort.Column.builder().header("Duration (months)").type(ExcelExportPort.ColumnType.INTEGER).build(),
                ExcelExportPort.Column.builder().header("Weekly Max Sessions").type(ExcelExportPort.ColumnType.INTEGER).build(),
                ExcelExportPort.Column.builder().header("Deposit Amount").type(ExcelExportPort.ColumnType.CURRENCY).currencySymbol("₫").build(),
                ExcelExportPort.Column.builder().header("Search Boost Weight").type(ExcelExportPort.ColumnType.INTEGER).build(),
                ExcelExportPort.Column.builder().header("Refund Type").type(ExcelExportPort.ColumnType.TEXT).build(),
                ExcelExportPort.Column.builder().header("Refund Value").type(ExcelExportPort.ColumnType.NUMBER).build(),
                ExcelExportPort.Column.builder().header("Total Registrations").type(ExcelExportPort.ColumnType.INTEGER).build(),
                ExcelExportPort.Column.builder().header("Active").type(ExcelExportPort.ColumnType.INTEGER).build(),
                ExcelExportPort.Column.builder().header("Pending Payment").type(ExcelExportPort.ColumnType.INTEGER).build(),
                ExcelExportPort.Column.builder().header("Refunded").type(ExcelExportPort.ColumnType.INTEGER).build(),
                ExcelExportPort.Column.builder().header("Current Usage").type(ExcelExportPort.ColumnType.INTEGER).build(),
                ExcelExportPort.Column.builder().header("Created Date").type(ExcelExportPort.ColumnType.DATE_TIME).build(),
                ExcelExportPort.Column.builder().header("Last Modified Date").type(ExcelExportPort.ColumnType.DATE_TIME).build()
        );

        return excelExportPort.exportRevenueReport(ExcelExportPort.ExcelExportRequest.builder()
                .fileName("subscription_plans.xlsx")
                .sheetName("Subscription Plans")
                .title("Báo cáo gói đăng ký")
                .companyName("Edufy")
                .reportPeriod("Tất cả thời gian")
                .columns(columns)
                .rows(new java.util.ArrayList<>(rows))
                .build());
    }

    @Override
    public byte[] exportPlans(AdminSubscriptionPlanSearchRequestDTO request) {
        AdminSubscriptionPlanSearchRequestDTO working = normalizeSearchRequest(request);
        SubscriptionPlanSearchCriteria criteria = toCriteria(working);
        return exportPlans(criteria);
    }

    private String toJson(Object value) {
        try {
            return objectMapper.writeValueAsString(value);
        } catch (JsonProcessingException e) {
            return null;
        }
    }

    private SubscriptionPlan toDomain(AdminSubscriptionPlanCreateRequestDTO request) {
        SubscriptionPlan plan = new SubscriptionPlan();
        plan.setCode(request.getCode());
        plan.setName(request.getName());
        plan.setDescription(request.getDescription());
        plan.setDurationMonths(request.getDurationMonths());
        plan.setWeeklyMaxSessions(request.getWeeklyMaxSessions());
        plan.setDepositAmount(request.getDepositAmount());
        plan.setSearchBoostWeight(request.getSearchBoostWeight());
        plan.setRefundEligibilityDays(request.getRefundEligibilityDays());
        plan.setRefundAmountType(request.getRefundAmountType());
        plan.setRefundAmountValue(request.getRefundAmountValue());
        return plan;
    }

    private SubscriptionPlan toDomain(AdminSubscriptionPlanUpdateRequestDTO request) {
        SubscriptionPlan plan = new SubscriptionPlan();
        plan.setCode(request.getCode());
        plan.setName(request.getName());
        plan.setDescription(request.getDescription());
        plan.setDurationMonths(request.getDurationMonths());
        plan.setWeeklyMaxSessions(request.getWeeklyMaxSessions());
        plan.setDepositAmount(request.getDepositAmount());
        plan.setSearchBoostWeight(request.getSearchBoostWeight());
        plan.setRefundEligibilityDays(request.getRefundEligibilityDays());
        plan.setRefundAmountType(request.getRefundAmountType());
        plan.setRefundAmountValue(request.getRefundAmountValue());
        return plan;
    }

    private AdminSubscriptionPlanSearchRequestDTO normalizeSearchRequest(AdminSubscriptionPlanSearchRequestDTO request) {
        AdminSubscriptionPlanSearchRequestDTO working = Objects.requireNonNullElseGet(request, AdminSubscriptionPlanSearchRequestDTO::new);
        if (working.getPage() == null || working.getPage() < 0) {
            working.setPage(0);
        }
        if (working.getSize() == null || working.getSize() < 1) {
            working.setSize(20);
        } else if (working.getSize() > 200) {
            working.setSize(200);
        }
        if (!StringUtils.hasText(working.getSort())) {
            working.setSort("createdDate,desc");
        }
        return working;
    }

    private Pageable buildPageable(AdminSubscriptionPlanSearchRequestDTO request) {
        return PageRequest.of(request.getPage(), request.getSize(), parseSort(request.getSort()));
    }

    private Sort parseSort(String sortParam) {
        if (!StringUtils.hasText(sortParam)) {
            return Sort.by(Sort.Order.desc("createdDate"));
        }
        String[] parts = sortParam.split(",");
        String property = parts[0].trim().toLowerCase();
        String sortField = SORT_FIELDS.getOrDefault(property, "createdDate");
        Sort.Direction direction = parts.length > 1 && "asc".equalsIgnoreCase(parts[1])
                ? Sort.Direction.ASC
                : Sort.Direction.DESC;
        return Sort.by(new Sort.Order(direction, sortField));
    }

    private SubscriptionPlanSearchCriteria toCriteria(AdminSubscriptionPlanSearchRequestDTO request) {
        return SubscriptionPlanSearchCriteria.builder()
                .keyword(request.getKeyword())
                .durationFrom(request.getDurationFrom())
                .durationTo(request.getDurationTo())
                .weeklyMaxSessions(request.getWeeklyMaxSessions())
                .searchBoostWeightFrom(request.getSearchBoostWeightFrom())
                .searchBoostWeightTo(request.getSearchBoostWeightTo())
                .refundAmountType(request.getRefundAmountType())
                .includeDeleted(request.getIncludeDeleted())
                .build();
    }

    private AdminSubscriptionPlanResponse toAdminResponse(SubscriptionPlan subscriptionPlan, SubscriptionPlanMetricsDTO metrics) {
        AdminSubscriptionPlanResponse response = new AdminSubscriptionPlanResponse();
        applyAdminResponse(response, subscriptionPlan, metrics);
        return response;
    }

    private void applyAdminResponse(AdminSubscriptionPlanResponse target, SubscriptionPlan subscriptionPlan, SubscriptionPlanMetricsDTO metrics) {
        target.setId(subscriptionPlan.getId());
        target.setCode(subscriptionPlan.getCode());
        target.setName(subscriptionPlan.getName());
        target.setDescription(subscriptionPlan.getDescription());
        target.setDurationMonths(subscriptionPlan.getDurationMonths());
        target.setWeeklyMaxSessions(subscriptionPlan.getWeeklyMaxSessions());
        target.setDepositAmount(subscriptionPlan.getDepositAmount());
        target.setSearchBoostWeight(subscriptionPlan.getSearchBoostWeight());
        target.setRefundEligibilityDays(subscriptionPlan.getRefundEligibilityDays());
        target.setRefundAmountType(subscriptionPlan.getRefundAmountType());
        target.setRefundAmountValue(subscriptionPlan.getRefundAmountValue());
        target.setIsDeleted(subscriptionPlan.getIsDeleted());
        target.setCreatedDate(subscriptionPlan.getCreatedDate());
        target.setLastModifiedDate(subscriptionPlan.getLastModifiedDate());
    }

    private SubscriptionPlanMetricsViewDTO toMetricsView(SubscriptionPlanMetricsDTO metrics) {
        if (metrics == null) {
            return new SubscriptionPlanMetricsViewDTO();
        }
        return new SubscriptionPlanMetricsViewDTO(
                metrics.getTotalRegistrations(),
                metrics.getActiveCount(),
                metrics.getPendingPaymentCount(),
                metrics.getRefundedCount(),
                metrics.getCurrentUsageCount()
        );
    }
}
