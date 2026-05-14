package com.vn.edufy.infrastructure.repository;

import com.vn.edufy.business.domain.Order;
import com.vn.edufy.business.repository.OrderRepository;
import com.vn.edufy.common.enums.order.Status;
import com.vn.edufy.infrastructure.jpa.OrderRepositorySql;
import com.vn.edufy.infrastructure.mapper.OrderSqlMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.Set;


@Repository
@RequiredArgsConstructor
@Slf4j
public class OrderRepositoryImpl implements OrderRepository {

    private final OrderRepositorySql orderRepositorySql;
    private final OrderSqlMapper orderSqlMapper;

    @Override
    public Order save(Order order) {
        var persistedOrder = orderRepositorySql.save(orderSqlMapper.to(order));
        return orderSqlMapper.from(persistedOrder);
    }

    @Override
    public Optional<Order> findByOrderId(String id) {
        return orderRepositorySql.findByOrderId(id)
                .map(orderSqlMapper::from);
    }

    @Override
    public Optional<Order> findByOrderIdAndStudentId(String orderId, String studentId) {
        return orderRepositorySql.findByOrderIdAndStudentId(orderId, studentId)
                .map(orderSqlMapper::from);
    }

    @Override
    public List<Order> findByOrderIds(Set<String> ids) {
        return orderRepositorySql.findByOrderIdIn(ids)
                .stream().map(orderSqlMapper::from).toList();
    }

    @Override
    public void updateStatusByIds(Set<String> orderIds, Status status) {
        orderRepositorySql.updateStatusByIds(orderIds, status);
    }

    @Override
    public Optional<Order> findFirstByStudentId(String studentId) {
        return orderRepositorySql.findFirstByStudentIdOrderByCreatedDateDesc(studentId)
                .map(orderSqlMapper::from);
    }
}
