package com.vn.edufy.application.controller;

import com.vn.common_core.response.BaseResponse;
import com.vn.edufy.application.dto.request.webhook.CassoHookRequest;
import com.vn.edufy.application.mapper.SubscriptionReqResMapper;
import com.vn.edufy.business.dto.payment.PaymentRequestDTO;
import com.vn.edufy.business.dto.subscription.CreateTutorSubscriptionDTO;
import com.vn.edufy.business.dto.subscription.EligibilityDTO;
import com.vn.edufy.business.dto.subscription.TutorSubscriptionQRCodeDTO;
import com.vn.edufy.business.service.TransactionService;
import com.vn.edufy.business.service.TutorSubscriptionService;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;

@RestController
@RequestMapping("/v1/tutor/subscription")
@RequiredArgsConstructor
@Slf4j
public class TutorSubscriptionController {
    private final TransactionService transactionService;
    private final TutorSubscriptionService tutorSubscriptionService;
    private final SubscriptionReqResMapper subscriptionReqResMapper;
    @Value("${edufy.contract.url:http://localhost:3000}")
    private String contractBaseUrl;


    @PostMapping("/qrcode")
    public BaseResponse<TutorSubscriptionQRCodeDTO> genQrcodeSubscription(@RequestBody CreateTutorSubscriptionDTO createTutorSubscriptionDTO) {
        String tutorId = createTutorSubscriptionDTO.getTutorId();
        String planId = createTutorSubscriptionDTO.getPlanId();
        var subscriptionInfo = tutorSubscriptionService.createPendingPaymentSubscription(tutorId, planId);
        return BaseResponse.success(subscriptionInfo);
    }

    @PostMapping("/webhook-event-handler")
    public BaseResponse<String> handleWebhookEvent(@RequestBody CassoHookRequest request) {
        if (request.hasError()) {
            return BaseResponse.badRequest("Webhook event contains error: " + request.getError());
        }
        if (!request.hasTransactions()) {
            return BaseResponse.badRequest("No transactions found in the webhook event.");
        }
        PaymentRequestDTO paymentData = request.getData();
        transactionService.processDepositPayment(paymentData);
        return BaseResponse.success("Webhook event processed successfully.");
    }

    @GetMapping("/{tutorId}/eligibility")
    public BaseResponse<EligibilityDTO> checkEligibilityForSubscription(@PathVariable String tutorId) {
        var eligibilityDTO = tutorSubscriptionService.checkEligibilityForSubscription(tutorId);
        return BaseResponse.success(eligibilityDTO);
    }

    @GetMapping("/{tutorId}/contract-sign")
    public ResponseEntity<Void> redirectToContractSign(@PathVariable String tutorId,
                                                       @RequestParam(value = "email", required = false) String email) {
        try {
            String signLink = tutorSubscriptionService.prepareContractSignRedirect(tutorId, email);
            return ResponseEntity.status(HttpStatus.FOUND)
                    .location(URI.create(signLink))
                    .build();
        } catch (Exception ex) {
            String target = buildErrorRedirect(ex.getMessage());
            return ResponseEntity.status(HttpStatus.FOUND)
                    .location(URI.create(target))
                    .build();
        }
    }

    @GetMapping("/{tutorId}/renew-request")
    public ResponseEntity<String> requestFreeRenew(@PathVariable String tutorId) {
        try {
            var link = tutorSubscriptionService.requestFreeRenewAndPrepareLink(tutorId);
            return ResponseEntity.status(HttpStatus.FOUND)
                    .location(URI.create(link))
                    .build();
        } catch (Exception ex) {
            String target = buildErrorRedirect(ex.getMessage());
            return ResponseEntity.status(HttpStatus.FOUND)
                    .location(URI.create(target))
                    .build();
        }
    }

    private String buildErrorRedirect(String message) {
        String base = contractBaseUrl != null && !contractBaseUrl.isBlank()
                ? contractBaseUrl
                : "http://localhost:3000";
        String encoded = URLEncoder.encode(message != null ? message : "Yeu cau khong hop le", StandardCharsets.UTF_8);
        return base + "/contract-error?message=" + encoded;
    }
}
