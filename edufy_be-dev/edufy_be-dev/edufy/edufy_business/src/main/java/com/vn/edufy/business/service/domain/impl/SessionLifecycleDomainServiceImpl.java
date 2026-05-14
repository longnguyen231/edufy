package com.vn.edufy.business.service.domain.impl;

import com.vn.common_core.exception.BusinessException;
import com.vn.edufy.business.domain.Order;
import com.vn.edufy.business.domain.OrderItem;
import com.vn.edufy.business.domain.Session;
import com.vn.edufy.business.domain.Transaction;
import com.vn.edufy.business.dto.admin.command.SessionStatusUpdateDomainCommandDTO;
import com.vn.edufy.business.port.AdminAuditRepository;
import com.vn.edufy.business.port.AdminRefundPort;
import com.vn.edufy.business.port.SessionTimelineRepository;
import com.vn.edufy.business.service.domain.SessionLifecycleDomainService;
import java.time.Instant;
import java.util.ArrayList;
import java.util.EnumSet;
import java.util.List;
import java.util.Set;

import com.vn.edufy.common.enums.session.Status;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
@Slf4j
public class SessionLifecycleDomainServiceImpl implements SessionLifecycleDomainService {

    private final SessionTimelineRepository sessionTimelineRepository;
    private final AdminAuditRepository adminAuditRepository;
    private final AdminRefundPort adminRefundPort;
    private static final Set<com.vn.edufy.common.enums.orderitem.Status> SUPPORTED_ORDER_ITEM_STATUSES = EnumSet.of(
            com.vn.edufy.common.enums.orderitem.Status.BOOKED,
            com.vn.edufy.common.enums.orderitem.Status.CANCELLED,
            com.vn.edufy.common.enums.orderitem.Status.REFUNDED,
            com.vn.edufy.common.enums.orderitem.Status.COMPLETED,
            com.vn.edufy.common.enums.orderitem.Status.PENDING,
            com.vn.edufy.common.enums.orderitem.Status.FAILED
    );

    @Override
    public void updateStatus(Session session,
                             Order order,
                             List<OrderItem> orderItems,
                             List<Transaction> transactions,
                             SessionStatusUpdateDomainCommandDTO command) {
        com.vn.edufy.common.enums.session.Status current = session.getStatus();
        com.vn.edufy.common.enums.session.Status target = parseStatus(command.getTargetStatus());
        if(target != Status.CANCELLED_BY_TUTOR) {
            updateOrderItems(session, orderItems, target);
            updateOrder(order, orderItems, target);
            handleRefunds(order, orderItems, target, command);
        }
        if(target == Status.CANCELLED_BY_STUDENT) {
            session.setStatus(null);
        }
        else {
            session.setStatus(target);
        }
        emitTimeline(session, current, target, command);
        emitAudit(session, current, target, command);
    }

    private com.vn.edufy.common.enums.session.Status parseStatus(String raw) {
        try {
            return com.vn.edufy.common.enums.session.Status.valueOf(raw);
        } catch (Exception ex) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    "Invalid session status",
                    HttpStatus.BAD_REQUEST
            );
        }
    }


    private boolean isCancelled(com.vn.edufy.common.enums.session.Status status) {
        return status == com.vn.edufy.common.enums.session.Status.CANCELLED
                || status == com.vn.edufy.common.enums.session.Status.CANCELLED_BY_STUDENT
                || status == com.vn.edufy.common.enums.session.Status.CANCELLED_BY_TUTOR;
    }

    private BusinessException transitionError(com.vn.edufy.common.enums.session.Status from, com.vn.edufy.common.enums.session.Status to) {
        return new BusinessException(
                HttpStatus.BAD_REQUEST.value(),
                String.format("Transition from %s to %s is not allowed", from, to),
                HttpStatus.BAD_REQUEST
        );
    }

    private void updateOrderItems(Session session,
                                  List<OrderItem> orderItems,
                                  com.vn.edufy.common.enums.session.Status target) {
        if (orderItems == null || orderItems.isEmpty()) {
            log.info("Session {} has no order items; skip syncing status {}", session.getId(), target);
            return;
        }
        com.vn.edufy.common.enums.orderitem.Status mappedStatus = mapSessionStatusToOrderItemStatus(target);
        if (mappedStatus == null) {
            log.info("Session status {} does not affect order items; skip update for session {}", target, session.getId());
            return;
        }
        validateOrderItemStatus(mappedStatus);
        log.info("Mapping session status {} to order item status {} for session {}", target, mappedStatus, session.getId());
        for (OrderItem item : orderItems) {
            item.setStatus(mappedStatus);
        }
    }

    private com.vn.edufy.common.enums.orderitem.Status mapSessionStatusToOrderItemStatus(com.vn.edufy.common.enums.session.Status target) {
        if (target == null) {
            return null;
        }
        return switch (target) {
            case CANCELLED, CANCELLED_BY_STUDENT, CANCELLED_BY_TUTOR -> com.vn.edufy.common.enums.orderitem.Status.CANCELLED;
            case COMPLETED -> com.vn.edufy.common.enums.orderitem.Status.COMPLETED;
            case CONFIRMED -> com.vn.edufy.common.enums.orderitem.Status.BOOKED;
            default -> null;
        };
    }

    private void validateOrderItemStatus(com.vn.edufy.common.enums.orderitem.Status status) {
        if (status == null) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    "Order item status mapping cannot be null",
                    HttpStatus.BAD_REQUEST
            );
        }
        if (!SUPPORTED_ORDER_ITEM_STATUSES.contains(status)) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    "Unsupported order item status mapping: " + status,
                    HttpStatus.BAD_REQUEST
            );
        }
    }

    private void updateOrder(Order order, List<OrderItem> orderItems, com.vn.edufy.common.enums.session.Status target) {
        if (order == null) {
            return;
        }
        if (isCancelled(target)) {
            order.setStatus(com.vn.edufy.common.enums.order.Status.CANCELLED);
        } else if (target == com.vn.edufy.common.enums.session.Status.COMPLETED || target == com.vn.edufy.common.enums.session.Status.CONFIRMED) {
            order.setStatus(order.getStatus());
        }
    }

    private void handleRefunds(Order order,
                               List<OrderItem> orderItems,
                               com.vn.edufy.common.enums.session.Status target,
                               SessionStatusUpdateDomainCommandDTO command) {
        if (target != com.vn.edufy.common.enums.session.Status.CANCELLED_BY_STUDENT && target != com.vn.edufy.common.enums.session.Status.CANCELLED_BY_TUTOR) {
            return;
        }
        List<String> orderItemIds = new ArrayList<>();
        if (orderItems != null) {
            orderItems.forEach(oi -> orderItemIds.add(oi.getId()));
        }
        adminRefundPort.triggerRefund(order, orderItemIds, command.getReason(), command.getAdminId());
    }

    private void emitTimeline(Session session,
                              com.vn.edufy.common.enums.session.Status from,
                              com.vn.edufy.common.enums.session.Status to,
                              SessionStatusUpdateDomainCommandDTO command) {
        sessionTimelineRepository.saveStatusChange(
                session.getId(),
                from,
                to,
                command.getReason(),
                command.getAdminId(),
                Instant.now()
        );
    }

    private void emitAudit(Session session,
                           com.vn.edufy.common.enums.session.Status from,
                           com.vn.edufy.common.enums.session.Status to,
                           SessionStatusUpdateDomainCommandDTO command) {
        adminAuditRepository.save(
                "SESSION",
                session.getId(),
                "STATUS_CHANGE",
                from == null ? null : from.name(),
                to == null ? null : to.name(),
                command.getAdminId(),
                Instant.now()
        );
    }
}
