package com.vn.edufy.infrastructure.entity;

import com.vn.common_core.entity.BaseEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.Instant;

@Getter
@Setter
@Entity
@Table(name = "certificates")
public class CertificateSql extends BaseEntity {

    @Column(name = "code")
    private String certCode;

    @Column(name = "name")
    private String certName;

    @Column(name = "valid_from")
    private Instant validFrom;

    @Column(name = "valid_to")
    private Instant validTo;

    @Column(name = "tutor_id")
    private String tutorId;
}