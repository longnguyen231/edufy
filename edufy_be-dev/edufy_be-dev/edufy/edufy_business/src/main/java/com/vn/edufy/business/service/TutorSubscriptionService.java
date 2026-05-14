package com.vn.edufy.business.service;

import com.vn.edufy.business.domain.TutorSubscription;
import com.vn.edufy.business.dto.subscription.EligibilityDTO;
import com.vn.edufy.business.dto.subscription.TutorSubscriptionQRCodeDTO;

import java.util.List;

public interface TutorSubscriptionService {
    TutorSubscriptionQRCodeDTO createPendingPaymentSubscription(String tutorId, String planId);

    EligibilityDTO checkEligibilityForSubscription(String tutorId);

    List<TutorSubscription> getRefundRequests();

    void confirmRefund(String subscriptionId);

    void expireEndedSubscriptions();

    String requestFreeRenewAndPrepareLink(String tutorId);

    /**
     * Build a redirect target for tutor contract signing without creating draft prematurely.
     */
    String prepareContractSignRedirect(String tutorId, String email);
}
