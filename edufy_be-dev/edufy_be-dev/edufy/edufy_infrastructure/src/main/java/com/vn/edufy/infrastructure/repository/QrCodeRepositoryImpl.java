package com.vn.edufy.infrastructure.repository;

import com.vn.edufy.business.domain.PayrollRequest;
import com.vn.edufy.business.domain.Refund;
import com.vn.edufy.business.domain.Transaction;
import com.vn.edufy.business.dto.qrcode.QrCodeDTO;
import com.vn.edufy.business.repository.QrCodeRepository;
import com.vn.edufy.common.constant.QrCodeConstant;
import com.vn.edufy.infrastructure.config.QrCodeConfig;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Repository;
import org.springframework.util.StringUtils;
import org.springframework.web.reactive.function.client.WebClient;

import java.util.HashMap;
import java.util.Map;

@Repository
@RequiredArgsConstructor
@Slf4j
public class QrCodeRepositoryImpl implements QrCodeRepository {

    private final WebClient webClient;
    private final QrCodeConfig qrCodeConfig;

    @Override
    public QrCodeDTO generateDepositQrCode(Transaction transaction) {
        Map<String, Object> requestBody = new HashMap<>();
        AccountDetails accountDetails = resolveAccountDetails(transaction);
        requestBody.put(QrCodeConstant.ACCOUNT_NO, Long.parseLong(accountDetails.accountNo()));
        requestBody.put(QrCodeConstant.ACCOUNT_NAME, accountDetails.accountName());
        requestBody.put(QrCodeConstant.ACQ_ID, Integer.parseInt(qrCodeConfig.getAcqId()));
        requestBody.put(QrCodeConstant.AMOUNT, transaction.getAmount().longValueExact());
        requestBody.put(QrCodeConstant.ADD_INFO, transaction.getTransactionCode());
        requestBody.put(QrCodeConstant.FORMAT, qrCodeConfig.getFormat());
        requestBody.put(QrCodeConstant.TEMPLATE, qrCodeConfig.getTemplate());
        return webClient.post()
                .uri(qrCodeConfig.getUrl())
                .bodyValue(requestBody)
                .retrieve()
                .bodyToMono(QrCodeDTO.class)
                .block();
    }

    @Override
    public QrCodeDTO generateDepositQrCode(Refund refund) {
        Map<String, Object> requestBody = new HashMap<>();
        requestBody.put(QrCodeConstant.ACCOUNT_NO, refund.getAccountNumber());
        requestBody.put(QrCodeConstant.ACCOUNT_NAME, refund.getAccountName());
        requestBody.put(QrCodeConstant.ACQ_ID, refund.getBankBin());
        requestBody.put(QrCodeConstant.AMOUNT, refund.getAmount().longValueExact());
        requestBody.put(QrCodeConstant.ADD_INFO, refund.getReason());
        requestBody.put(QrCodeConstant.FORMAT, qrCodeConfig.getFormat());
        requestBody.put(QrCodeConstant.TEMPLATE, qrCodeConfig.getTemplate());
        return webClient.post()
                .uri(qrCodeConfig.getUrl())
                .bodyValue(requestBody)
                .retrieve()
                .bodyToMono(QrCodeDTO.class)
                .block();
    }

    @Override
    public QrCodeDTO generateDepositQrCode(PayrollRequest payrollRequest) {
        Map<String, Object> requestBody = new HashMap<>();
        requestBody.put(QrCodeConstant.ACCOUNT_NO, payrollRequest.getAccountNumber());
        requestBody.put(QrCodeConstant.ACCOUNT_NAME, payrollRequest.getAccountName());
        requestBody.put(QrCodeConstant.ACQ_ID, payrollRequest.getBankBin());
        requestBody.put(QrCodeConstant.AMOUNT, payrollRequest.getTotalAmount().longValueExact());
        requestBody.put(QrCodeConstant.ADD_INFO, payrollRequest.getTutorReason());
        requestBody.put(QrCodeConstant.FORMAT, qrCodeConfig.getFormat());
        requestBody.put(QrCodeConstant.TEMPLATE, qrCodeConfig.getTemplate());
        return webClient.post()
                .uri(qrCodeConfig.getUrl())
                .bodyValue(requestBody)
                .retrieve()
                .bodyToMono(QrCodeDTO.class)
                .block();
    }

    private AccountDetails resolveAccountDetails(Transaction transaction) {
        if (transaction == null) return null;
        switch (transaction.getEntityType()) {
            case ORDER -> {
                if (hasSessionAccountConfigured()) {
                    return new AccountDetails(qrCodeConfig.getSessionAccountNo(), qrCodeConfig.getSessionAccountName());
                }
            }
            case TUTOR_SUBSCRIPTION -> {
                if (hasSubscriptionAccountConfigured()) {
                    return new AccountDetails(qrCodeConfig.getSubscriptionAccountNo(), qrCodeConfig.getSubscriptionAccountName());
                }
            }
            default -> log.warn("Unsupported entity type for transaction: {}", transaction.getEntityType());
        }
        return null;
    }

    private boolean hasSubscriptionAccountConfigured() {
        return StringUtils.hasText(qrCodeConfig.getSessionAccountNo())
                && StringUtils.hasText(qrCodeConfig.getSessionAccountName());
    }

    private boolean hasSessionAccountConfigured() {
        return StringUtils.hasText(qrCodeConfig.getSubscriptionAccountNo())
                && StringUtils.hasText(qrCodeConfig.getSubscriptionAccountName());
    }

    private record AccountDetails(String accountNo, String accountName) {
    }
}
