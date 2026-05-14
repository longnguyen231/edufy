package com.vn.edufy.business.service;

import com.vn.edufy.business.domain.SubscriptionPlan;
import com.vn.edufy.business.domain.Transaction;
import com.vn.edufy.business.domain.TutorSubscription;
import com.vn.edufy.business.dto.payment.PaymentRequestDTO;
import com.vn.edufy.business.dto.qrcode.QrCodeDTO;

public interface TransactionService {
    Transaction createTransaction(TutorSubscription tutorSubscription, SubscriptionPlan subscriptionPlan);
    QrCodeDTO generateDepositQrCode(String transactionId);
    void processDepositPayment(PaymentRequestDTO paymentRequestDTO);
    void expirePendingTransactions();
}
