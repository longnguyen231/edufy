package com.vn.edufy.infrastructure.entity;

import com.vn.common_core.entity.BaseEntity;
import com.vn.edufy.common.enums.otp.MailType;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.Instant;

@Getter
@Setter
@Table(name = "otp")
@Entity
public class OtpSql extends BaseEntity {

    @Column(name = "code")
    private String code;

    @Enumerated(EnumType.STRING)
    @Column(name = "type")
    private MailType type;

    @Column(name = "email")
    private String email;

    @Column(name = "is_used")
    private boolean isUsed;

    @Column(name = "expired_at")
    private Instant expiredAt;
}
