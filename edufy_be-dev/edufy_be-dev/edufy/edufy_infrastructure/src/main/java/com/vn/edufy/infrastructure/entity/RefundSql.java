package com.vn.edufy.infrastructure.entity;

import com.vn.common_core.entity.BaseEntity;
import com.vn.edufy.common.enums.refund.Status;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;

@Getter
@Setter
@Table(name = "refund_requests")
@Entity
public class RefundSql extends BaseEntity {
    @Column(name = "student_id")
    private String studentId;
    @Column(name = "session_id")
    private String sessionId;
    @Column(name = "order_item_id")
    private String orderItemId;
    @Column(name = "bank_name")
    private String bankName;
    @Column(name = "account_name")
    private String accountName;
    @Column(name = "account_number")
    private String accountNumber;
    @Column(name = "amount")
    private BigDecimal amount;
    @Column(name = "reason")
    private String reason;
    @Enumerated(EnumType.STRING)
    @Column(name = "status")
    private Status status;
    @Column(name = "bank_bin")
    private String bankBin;
    @Column(name = "short_name")
    private String shortName;
    @Column(name = "logo")
    private String logo;
    @Column(name = "reply")
    private String reply;
}
