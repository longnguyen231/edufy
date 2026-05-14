package com.vn.edufy.business.port;

import com.vn.edufy.business.domain.Order;
import java.util.List;

public interface AdminRefundPort {
    void triggerRefund(Order order, List<String> orderItemIds, String reason, String adminId);
}
