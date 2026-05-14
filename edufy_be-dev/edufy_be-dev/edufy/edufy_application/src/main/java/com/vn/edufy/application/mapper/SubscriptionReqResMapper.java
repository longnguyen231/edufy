package com.vn.edufy.application.mapper;

import com.vn.edufy.application.dto.request.subscription.SubscriptionRequestDTO;
import com.vn.edufy.application.dto.response.subscription.SubscriptionResponseDTO;
import com.vn.edufy.application.dto.response.subscription.TutorRefundResponseDTO;
import com.vn.edufy.business.domain.SubscriptionPlan;
import com.vn.edufy.business.domain.TutorSubscription;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface SubscriptionReqResMapper {

    SubscriptionPlan to(SubscriptionRequestDTO subscriptionRequestDTO);

    SubscriptionResponseDTO from(SubscriptionPlan subscriptionPlan);
    TutorRefundResponseDTO fromTutorRefund(TutorSubscription tutorSubscription);
}
