package com.vn.edufy.infrastructure.adapter;

import com.vn.edufy.business.domain.Order;
import com.vn.edufy.business.port.AdminRefundPort;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class AdminRefundNoOpAdapter implements AdminRefundPort {
    @Override
    public void triggerRefund(Order order, List<String> orderItemIds, String reason, String adminId) {
        // No-op placeholder implementation. Replace with actual refund integration.
    }
}
