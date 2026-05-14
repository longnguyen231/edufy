package com.vn.edufy.application.controller;

import com.vn.common_core.response.BaseResponse;
import com.vn.edufy.application.dto.request.subscription.SubscriptionRequestDTO;
import com.vn.edufy.application.dto.response.subscription.SubscriptionResponseDTO;
import com.vn.edufy.application.mapper.SubscriptionReqResMapper;
import com.vn.edufy.business.service.SubscriptionService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/v1/subscriptions")
@RequiredArgsConstructor
public class SubscriptionController {
    private final SubscriptionService subscriptionService;
    private final SubscriptionReqResMapper subscriptionReqResMapper;

    @PreAuthorize("isAuthenticated()")
    @PostMapping
    public BaseResponse<SubscriptionResponseDTO> createSubscription(@RequestBody SubscriptionRequestDTO subscriptionRequestDTO){
        var subscriptionPlan = subscriptionReqResMapper.to(subscriptionRequestDTO);
        var savedSubscriptionPlan = subscriptionService.createSubscriptionPlan(subscriptionPlan);
        return BaseResponse.success(subscriptionReqResMapper.from(savedSubscriptionPlan));
    }

    @GetMapping
    public BaseResponse<List<SubscriptionResponseDTO>> getAllSubscriptions(){
        var listSubscriptionPlan = subscriptionService.getAllSubscriptionPlan();
        var listSubscriptionResponseDTO = listSubscriptionPlan.stream().map(subscriptionReqResMapper::from).toList();
        return BaseResponse.success(listSubscriptionResponseDTO);
    }
}
