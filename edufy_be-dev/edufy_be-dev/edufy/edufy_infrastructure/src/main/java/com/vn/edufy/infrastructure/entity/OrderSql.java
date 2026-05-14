package com.vn.edufy.infrastructure.entity;

import com.vn.common_core.entity.BaseEntity;
import com.vn.edufy.common.enums.order.Status;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;

@Getter
@Setter
@Entity
@Table(name = "orders")
public class OrderSql extends BaseEntity {
    @Column(name = "student_id")
    private String studentId;
    @Column(name = "total_amount")
    private BigDecimal totalAmount;
    @Enumerated(EnumType.STRING)
    @Column(name = "status")
    private Status status;
}
