package com.vn.edufy.infrastructure.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.GenericGenerator;

@Entity
@Table(name = "approval_mail")
@Getter
@Setter
public class ApprovalMailSql {

    @Id
    @GeneratedValue(generator = "uuid2")
    @GenericGenerator(name = "uuid2", strategy = "org.hibernate.id.UUIDGenerator")
    @Column(length = 36)
    private String id;

    private String toEmail;
    private String fullName;
    private String contractUrl;
    private boolean sent = false;

    @Column(name = "is_deleted")
    private boolean isDeleted = false;
}
