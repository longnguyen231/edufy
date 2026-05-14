package com.vn.edufy.business.repository;

import com.vn.edufy.business.domain.OrderItem;
import com.vn.edufy.business.dto.orderitem.OrderItemFilterDTO;
import com.vn.edufy.business.dto.session.SessionHoldInfo;
import com.vn.edufy.common.enums.orderitem.Status;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.Set;

public interface OrderItemRepository {
    void saveAll(List<OrderItem> orderItems);
    Optional<String> findStudentIdBySessionId(String sessionId);
    List<OrderItem> findOrderItemByOrderId(String orderId);
    Optional<OrderItem> findOrderItemBySessionId(String sessionId, String createdBy);
    void save(OrderItem orderItem);
    Optional<OrderItem> findOrderItemById(String id);
    void updateOrderItemStatus(String id, Status status);
    Page<OrderItem> findOrderItems(Pageable pageable, OrderItemFilterDTO filter);
    Page<OrderItem> findOrderItemsByStudent(Pageable pageable, OrderItemFilterDTO filter, String studentId);
    List<SessionHoldInfo> findActiveSessionHolds(Set<String> sessionIds, Instant now);
    void updateStatusByOrderIds(Set<String> orderIds, Status status);
    List<OrderItem> findLatestOrderItemsBySessionIdsAndCreatedBy(Set<String> sessionIds, String createdBy);
    Optional<OrderItem> findTopBySessionIdAndCreatedBy(String sessionId, String createdBy);
    java.math.BigDecimal sumPriceByStatusesAndSessionDateRange(Set<Status> statuses,
                                                               java.time.LocalDate from,
                                                               java.time.LocalDate to);
    List<OrderItem> findBySessionId(String sessionId);
    List<String> findLatestStudentIdsBySessionIds(List<String> sessionIds);
}
