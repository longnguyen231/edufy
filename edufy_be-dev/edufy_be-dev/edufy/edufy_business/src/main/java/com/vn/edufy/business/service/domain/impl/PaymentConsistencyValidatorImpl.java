package com.vn.edufy.business.service.domain.impl;

import com.vn.edufy.business.domain.Order;
import com.vn.edufy.business.domain.OrderItem;
import com.vn.edufy.business.domain.Transaction;
import com.vn.edufy.business.dto.admin.PaymentConsistencyResultDTO;
import com.vn.edufy.business.service.domain.PaymentConsistencyValidator;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class PaymentConsistencyValidatorImpl implements PaymentConsistencyValidator {

    @Override
    public PaymentConsistencyResultDTO validate(Order order,
                                                List<OrderItem> orderItems,
                                                List<Transaction> transactions) {
        List<String> issues = new ArrayList<>();
        BigDecimal totalAmount = order != null && order.getTotalAmount() != null
                ? order.getTotalAmount() : BigDecimal.ZERO;

        BigDecimal paidAmount = calculatePaid(transactions);
        BigDecimal refundedAmount = calculateRefunded(orderItems);
        BigDecimal remaining = totalAmount.subtract(paidAmount).max(BigDecimal.ZERO);

        boolean consistentStatus = isStatusConsistent(order, orderItems, transactions, issues);
        boolean partiallyRefunded = refundedAmount.compareTo(BigDecimal.ZERO) > 0
                && refundedAmount.compareTo(totalAmount) < 0;
        boolean requiresAttention = !issues.isEmpty();

        return PaymentConsistencyResultDTO.builder()
                .consistent(consistentStatus && issues.isEmpty())
                .partiallyRefunded(partiallyRefunded)
                .requiresAttention(requiresAttention)
                .totalAmount(totalAmount)
                .paidAmount(paidAmount)
                .refundedAmount(refundedAmount)
                .remainingAmount(remaining)
                .issues(issues)
                .build();
    }

    private BigDecimal calculatePaid(List<Transaction> transactions) {
        if (transactions == null) return BigDecimal.ZERO;
        return transactions.stream()
                .filter(t -> t.getStatus() == com.vn.edufy.common.enums.transaction.Status.SUCCESS)
                .map(t -> t.getAmount() == null ? BigDecimal.ZERO : t.getAmount())
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private BigDecimal calculateRefunded(List<OrderItem> orderItems) {
        if (orderItems == null) return BigDecimal.ZERO;
        return orderItems.stream()
                .filter(oi -> oi.getStatus() == com.vn.edufy.common.enums.orderitem.Status.REFUNDED)
                .map(oi -> oi.getPrice() == null ? BigDecimal.ZERO : oi.getPrice())
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private boolean isStatusConsistent(Order order,
                                       List<OrderItem> orderItems,
                                       List<Transaction> transactions,
                                       List<String> issues) {
        boolean orderPaid = order != null && order.getStatus() == com.vn.edufy.common.enums.order.Status.PAID;
        boolean hasSuccessTx = transactions != null
                && transactions.stream().anyMatch(t -> t.getStatus() == com.vn.edufy.common.enums.transaction.Status.SUCCESS);
        boolean allItemsCompleted = orderItems == null || orderItems.stream()
                .allMatch(oi -> oi.getStatus() == com.vn.edufy.common.enums.orderitem.Status.COMPLETED
                        || oi.getStatus() == com.vn.edufy.common.enums.orderitem.Status.REFUNDED
                        || oi.getStatus() == com.vn.edufy.common.enums.orderitem.Status.CANCELLED);

        if (orderPaid && !hasSuccessTx) {
            issues.add("Order marked PAID but no successful transaction found");
        }
        if (!orderPaid && hasSuccessTx) {
            issues.add("Successful transaction exists but order is not PAID");
        }
        if (!allItemsCompleted && orderPaid) {
            issues.add("Order is PAID but some order items are not completed");
        }
        return issues.isEmpty();
    }
}
