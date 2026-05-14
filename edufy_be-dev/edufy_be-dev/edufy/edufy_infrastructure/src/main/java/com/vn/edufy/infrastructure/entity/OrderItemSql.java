package com.vn.edufy.infrastructure.entity;

import com.vn.common_core.entity.BaseEntity;
import com.vn.edufy.common.enums.orderitem.Status;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;

@Getter
@Setter
@Entity
@Table(name = "order_items")
public class OrderItemSql extends BaseEntity {
    @Column(name = "order_id")
    private String orderId;
    @Column(name = "session_id")
    private String sessionId;
    @Enumerated(EnumType.STRING)
    @Column(name = "status")
    private Status status;
    @Column(name = "price")
    private BigDecimal price;
}
