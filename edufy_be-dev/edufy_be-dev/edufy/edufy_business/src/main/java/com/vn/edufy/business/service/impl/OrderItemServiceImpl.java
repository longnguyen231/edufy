package com.vn.edufy.business.service.impl;

import com.vn.common_core.exception.BusinessException;
import com.vn.edufy.business.domain.OrderItem;
import com.vn.edufy.business.domain.Session;
import com.vn.edufy.business.domain.Student;
import com.vn.edufy.business.dto.orderitem.OrderItemDTO;
import com.vn.edufy.business.dto.orderitem.OrderItemSearchDTO;
import com.vn.edufy.business.repository.OrderItemRepository;
import com.vn.edufy.business.repository.OrderRepository;
import com.vn.edufy.business.repository.SessionRepository;
import com.vn.edufy.business.repository.UserRepository;
import com.vn.edufy.business.service.OrderItemService;
import com.vn.edufy.common.util.UserUtil;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@Slf4j
@RequiredArgsConstructor
public class OrderItemServiceImpl implements OrderItemService {

    private final OrderItemRepository orderItemRepository;
    private final SessionRepository sessionRepository;
    private final UserRepository<Student> userStudentRepository;
    private final OrderRepository orderRepository;

    @Override
    public Page<OrderItemDTO> getOrderItems(OrderItemSearchDTO searchDTO) {
        String accountId = UserUtil.getCurrentUserId();
        Student student = userStudentRepository.getUserByAccountId(accountId);
        if (student == null) {
            throw new BusinessException(
                    HttpStatus.NOT_FOUND.value(),
                    "Student not found",
                    HttpStatus.NOT_FOUND
            );
        }
        String studentId = student.getId();
        OrderItemSearchDTO criteria = searchDTO == null ? new OrderItemSearchDTO() : searchDTO;
        Pageable pageable = criteria.toPageable();
        Page<OrderItem> orderItems = orderItemRepository.findOrderItemsByStudent(pageable, criteria.getFilter(), studentId);
        if (orderItems.isEmpty()) {
            return Page.empty(pageable);
        }
        Set<String> sessionIds = orderItems.getContent().stream()
                .map(OrderItem::getSessionId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
        Map<String, Session> sessionMap = sessionIds.isEmpty()
                ? Collections.emptyMap()
                : sessionRepository.findSessionByIds(sessionIds).stream()
                .collect(Collectors.toMap(Session::getId, Function.identity()));
        List<OrderItemDTO> orderItemDTOS = orderItems.getContent().stream()
                .map(orderItem -> buildOrderItemDTO(orderItem, sessionMap.get(orderItem.getSessionId())))
                .toList();
        return new PageImpl<>(orderItemDTOS, pageable, orderItems.getTotalElements());
    }

    @Override
    public OrderItemDTO getOrderItemById(String id) {
        if (id == null || id.isBlank()) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    "Order Item id is required",
                    HttpStatus.BAD_REQUEST
            );
        }
        String accountId = UserUtil.getCurrentUserId();
        Student student = userStudentRepository.getUserByAccountId(accountId);
        if (student == null) {
            throw new BusinessException(
                    HttpStatus.NOT_FOUND.value(),
                    "Student not found",
                    HttpStatus.NOT_FOUND
            );
        }
        OrderItem orderItem = orderItemRepository.findOrderItemById(id)
                .orElseThrow(() -> new BusinessException(
                        HttpStatus.NOT_FOUND.value(),
                        "Order Item not found",
                        HttpStatus.NOT_FOUND
                ));
        orderRepository.findByOrderIdAndStudentId(orderItem.getOrderId(), student.getId())
                .orElseThrow(() -> new BusinessException(
                        HttpStatus.NOT_FOUND.value(),
                        "Order Item not found",
                        HttpStatus.NOT_FOUND
                ));
        Session session = orderItem.getSessionId() == null ? null : sessionRepository.findSessionById(orderItem.getSessionId());
        return buildOrderItemDTO(orderItem, session);
    }

    private OrderItemDTO buildOrderItemDTO(OrderItem orderItem, Session session) {
        return OrderItemDTO.builder()
                .id(orderItem.getId())
                .orderId(orderItem.getOrderId())
                .sessionId(orderItem.getSessionId())
                .sessionName(session != null ? session.getName() : null)
                .status(orderItem.getStatus())
                .price(orderItem.getPrice())
                .createdDate(orderItem.getCreatedDate())
                .sessionDate(session != null ? session.getDate() : null)
                .sessionStartHour(session != null ? session.getStartHour() : null)
                .sessionEndHour(session != null ? session.getEndHour() : null)
                .sessionStatus(session != null ? session.getStatus() : null)
                .build();
    }
}
