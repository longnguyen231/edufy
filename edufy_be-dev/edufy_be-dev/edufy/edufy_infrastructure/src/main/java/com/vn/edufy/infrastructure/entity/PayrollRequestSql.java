package com.vn.edufy.infrastructure.entity;

import com.vn.common_core.entity.BaseEntity;
import com.vn.edufy.common.enums.payroll.PayrollStatus;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;

@Getter
@Setter
@Table(name = "payroll_requests")
@Entity
public class PayrollRequestSql extends BaseEntity {

    @Column(name = "tutor_id")
    private String tutorId;

    @Column(name = "month")
    private Integer month;

    @Column(name = "year")
    private Integer year;

    @Column(name = "total_amount")
    private BigDecimal totalAmount;

    @Enumerated(EnumType.STRING)
    @Column(name = "status")
    private PayrollStatus status;

    @Column(name = "tutor_reason")
    private String tutorReason;

    @Column(name = "admin_reason")
    private String adminReason;

    @Column(name = "bank_name")
    private String bankName;

    @Column(name = "account_name")
    private String accountName;

    @Column(name = "account_number")
    private String accountNumber;

    @Column(name = "bank_bin")
    private String bankBin;

    @Column(name = "short_name")
    private String shortName;

    @Column(name = "logo")
    private String logo;
}
