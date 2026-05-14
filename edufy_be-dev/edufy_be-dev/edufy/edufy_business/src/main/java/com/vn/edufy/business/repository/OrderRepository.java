package com.vn.edufy.business.repository;

import com.vn.edufy.business.domain.Order;
import com.vn.edufy.common.enums.order.Status;

import java.util.List;
import java.util.Optional;
import java.util.Set;

public interface OrderRepository {
    Order save(Order order);
    Optional<Order> findByOrderId(String id);
    Optional<Order> findByOrderIdAndStudentId(String orderId, String studentId);
    List<Order> findByOrderIds(Set<String> ids);
    void updateStatusByIds(Set<String> orderIds, Status status);
    Optional<Order> findFirstByStudentId(String studentId);
}
