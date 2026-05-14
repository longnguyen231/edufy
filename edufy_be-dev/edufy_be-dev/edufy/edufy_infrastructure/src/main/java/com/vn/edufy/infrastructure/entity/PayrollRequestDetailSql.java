package com.vn.edufy.infrastructure.entity;

import com.vn.common_core.entity.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;

@Getter
@Setter
@Table(name = "payroll_request_details")
@Entity
public class PayrollRequestDetailSql extends BaseEntity {
    @Column(name = "payroll_request_id")
    private String payrollRequestId;

    @Column(name = "session_id")
    private String sessionId;

    @Column(name = "amount")
    private BigDecimal amount;
}
