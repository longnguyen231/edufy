package com.vn.edufy.business.service.impl;

import com.vn.common_core.exception.BusinessException;
import com.vn.edufy.business.domain.*;
import com.vn.edufy.business.dto.payment.PaymentRequestDTO;
import com.vn.edufy.business.dto.qrcode.QrCodeDTO;
import com.vn.edufy.business.repository.*;
import com.vn.edufy.business.service.TransactionService;
import com.vn.edufy.business.service.TutorSubscriptionActivationService;
import com.vn.edufy.common.constant.TransactionConstant;
import com.vn.edufy.common.enums.transaction.EntityType;
import com.vn.edufy.common.enums.transaction.Status;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;


@Service
@RequiredArgsConstructor
@Slf4j
public class TransactionServiceImpl implements TransactionService {
    private final UserRepository<Tutor> tutorRepository;
    private final TransactionRepository transactionRepository;
    private final TutorSubscriptionActivationService tutorSubscriptionActivationService;
    private final QrCodeRepository qrCodeRepository;
    private final OrderRepository orderRepository;
    private final OrderItemRepository orderItemRepository;
    private final SessionRepository sessionRepository;

    @Override
    @Transactional
    public void expirePendingTransactions() {
        Instant now = Instant.now();
        List<Transaction> expiredTransactions =
                transactionRepository.findByStatusAndExpiresAtBefore(Status.PENDING, now);
        if (expiredTransactions.isEmpty()) {
            return;
        }
        Set<String> transactionIds = expiredTransactions.stream()
                .map(Transaction::getId)
                .collect(Collectors.toSet());
        Set<String> orderIds = expiredTransactions.stream()
                .map(Transaction::getEntityId)
                .collect(Collectors.toSet());
        if (orderIds.isEmpty()) {
            return;
        }
        Set<String> sessionIds = orderIds.stream()
                .flatMap(orderId -> orderItemRepository.findOrderItemByOrderId(orderId).stream())
                .map(OrderItem::getSessionId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
        if (sessionIds.isEmpty()) {
            return;
        }
        List<Session> sessions = sessionRepository.findSessionByIds(sessionIds);
        List<Session> sessionsToRelease = sessions.stream()
                .filter(session -> session.getStatus() == com.vn.edufy.common.enums.session.Status.HOLDING)
                .toList();
        if (sessionsToRelease.isEmpty()) {
            return;
        }
        sessionsToRelease.forEach(session -> session.setStatus(null));
        sessionRepository.saveAll(sessionsToRelease);
        transactionRepository.updateStatusByIds(transactionIds, Status.EXPIRED);
        orderRepository.updateStatusByIds(orderIds,
                com.vn.edufy.common.enums.order.Status.CANCELLED);
        orderItemRepository.updateStatusByOrderIds(orderIds,
                com.vn.edufy.common.enums.orderitem.Status.CANCELLED);
    }

    @Transactional
    @Override
    public Transaction createTransaction(TutorSubscription tutorSubscription, SubscriptionPlan subscriptionPlan) {
        if (tutorSubscription == null || tutorSubscription.getId() == null) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    "Tutor subscription must be persisted before creating transaction",
                    HttpStatus.BAD_REQUEST
            );
        }
        var depositAmount = subscriptionPlan.getDepositAmount();
        var transaction = getExistingPendingTransaction(tutorSubscription.getId());
        if (transaction == null) {
            transaction = createPendingTransaction(tutorSubscription, subscriptionPlan);
        } else {
            boolean requiresUpdate = transaction.getAmount() == null || transaction.getAmount().compareTo(depositAmount) != 0;
            if (requiresUpdate) {
                transaction.setAmount(depositAmount);
            }
        }
        return transactionRepository.save(transaction);
    }

    @Override
    public QrCodeDTO generateDepositQrCode(String transactionId) {
        var transaction = transactionRepository.getTransactionById(transactionId).orElseThrow(()
                -> new BusinessException(HttpStatus.NOT_FOUND.value(), "Transaction not found", HttpStatus.NOT_FOUND));
        return qrCodeRepository.generateDepositQrCode(transaction);
    }

    @Override
    @Transactional
    public void processDepositPayment(PaymentRequestDTO payment) {
        String transactionCode = payment.getDescription();
        if (transactionCode != null && !transactionCode.trim().isEmpty()) {
            String[] parts = transactionCode.trim().split("\\s+");
            transactionCode = parts[0];
        }
        Double rawAmount = payment.getAmount();
        if (rawAmount == null || rawAmount <= 0) {
            return;
        }
        BigDecimal amount = BigDecimal.valueOf(rawAmount);

        if (transactionCode == null) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    "Transaction code is missing in payment description",
                    HttpStatus.BAD_REQUEST
            );
        }
        transactionRepository.getTransactionForUpdateByTransactionCode(transactionCode).ifPresent(transaction -> {
            if (transaction.getStatus() != Status.PENDING) {
                if (transaction.getStatus() == Status.SUCCESS) {
                    log.info("Transaction {} already marked as SUCCESS, skipping activation", transaction.getId());
                    tutorSubscriptionActivationService.activateByTransactionId(transaction.getId());
                }
                return;
            }
            var remainingAfter = getRemainingAfter(transaction, amount);
            if (remainingAfter.compareTo(BigDecimal.ZERO) < 0) {
                remainingAfter = BigDecimal.ZERO;
            }
            if (remainingAfter.compareTo(BigDecimal.ZERO) > 0) {
                transaction.setStatus(Status.PENDING);
                transactionRepository.save(transaction);
                return;
            }
            tutorSubscriptionActivationService.activateByTransactionId(transaction.getId());
        });
    }

    private static BigDecimal getRemainingAfter(Transaction transaction, BigDecimal rawAmount) {
        BigDecimal remainingBefore = transaction.getAmount();
        if (remainingBefore == null) {
            throw new BusinessException(
                    HttpStatus.INTERNAL_SERVER_ERROR.value(),
                    "Transaction does not have a configured due amount",
                    HttpStatus.INTERNAL_SERVER_ERROR
            );
        }

        BigDecimal amountPaid = rawAmount.setScale(0, RoundingMode.HALF_UP);
        return remainingBefore.subtract(amountPaid);
    }




    @Transactional
    protected Transaction createPendingTransaction(TutorSubscription tutorSubscription, SubscriptionPlan subscriptionPlan) {
        String transactionCode = TransactionConstant.PREFIX_TRANSACTION_ID + UUID.randomUUID().toString().replace("-", "").toUpperCase();
        Tutor tutor = tutorRepository.getUserById(tutorSubscription.getTutorId()).orElseThrow(() -> new BusinessException(
                HttpStatus.NOT_FOUND.value(),
                "Tutor not found",
                HttpStatus.NOT_FOUND
        ));

        var depositAmount = subscriptionPlan.getDepositAmount();

        return Transaction.builder()
                .entityId(tutorSubscription.getId())
                .entityType(EntityType.TUTOR_SUBSCRIPTION)
                .message("Deposit collection for tutor " + tutor.getUsername())
                .transactionCode(transactionCode)
                .amount(depositAmount)
                .status(Status.PENDING)
                .build();
    }

    private Transaction getExistingPendingTransaction(String tutorSubscriptionId) {
        return transactionRepository.findPendingTransactionByTutorSubscriptionId(tutorSubscriptionId).orElse(null);
    }
}
