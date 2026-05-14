package com.vn.edufy.business.service;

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
import com.vn.edufy.business.dto.subscription.SubscriptionPlanPopularity;
import com.vn.edufy.business.dto.subscription.SubscriptionPlanSearchCriteria;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;

public interface SubscriptionService {
    AdminSubscriptionPlanResponse createAdminPlan(AdminSubscriptionPlanCreateRequestDTO request);
    AdminSubscriptionPlanResponse updateAdminPlan(String id, AdminSubscriptionPlanUpdateRequestDTO request);

    SubscriptionPlan createSubscriptionPlan(SubscriptionPlan subscriptionPlan);

    List<SubscriptionPlan> getAllSubscriptionPlan();

    SubscriptionPlan updateSubscriptionPlan(String id, SubscriptionPlan subscriptionPlan);

    RecycleBinRecord deleteSubscriptionPlan(String id, DeletionMetadataDTO metadata);

    void restoreSubscriptionPlan(String id);

    SubscriptionPlan getById(String id, boolean includeDeleted);

    Page<SubscriptionPlan> search(SubscriptionPlanSearchCriteria criteria, Pageable pageable);
    Page<AdminSubscriptionPlanResponse> search(AdminSubscriptionPlanSearchRequestDTO request);

    AdminSubscriptionPlanDetailResponseDTO getDetail(String id);
    SubscriptionPlanMetricsDTO getMetrics(String planId);

    List<SubscriptionPlanPopularity> getPopularity(int limit);
    List<PlanPopularityItemViewDTO> getPopularityView(int limit);

    byte[] exportPlans(SubscriptionPlanSearchCriteria criteria);
    byte[] exportPlans(AdminSubscriptionPlanSearchRequestDTO request);
}
