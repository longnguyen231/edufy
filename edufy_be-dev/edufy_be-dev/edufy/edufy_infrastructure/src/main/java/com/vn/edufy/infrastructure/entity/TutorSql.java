package com.vn.edufy.infrastructure.entity;

import com.vn.common_core.entity.BaseEntity;
import com.vn.edufy.common.enums.tutor.Status;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.ColumnDefault;
import org.hibernate.annotations.Formula;

import java.time.Instant;

@Getter
@Setter
@Entity
@Table(name = "tutors")
public class TutorSql extends BaseEntity {

    @Column(name = "username")
    private String username;

    @Column(name = "email")
    private String email;

    @Column(name = "first_name")
    private String firstName;

    @Column(name = "last_name")
    private String lastName;

    @Column(name = "date_of_birth")
    private Instant dateOfBirth;

    @Column(name = "phone_number")
    private String phoneNumber;

    @Column(name = "address")
    private String address;

    @Column(name = "gender")
    private Integer gender;

    @Column(name = "description")
    private String description;

    @Column(name = "avatar")
    private String avatar;

    @Column(name = "cv_url")
    private String cvUrl;

    @Enumerated(EnumType.STRING)
    @Column(name = "status")
    private Status status = Status.PENDING;

    @Column(name = "banned_until")
    private Instant bannedUntil;

    @ColumnDefault("0")
    @Column(name = "is_verified")
    private Boolean isVerified;

    @Column(name = "account_id")
    private String accountId;

    @Formula("""
            (SELECT COALESCE(ts.boost_weight_snapshot, 0)
               FROM tutor_subscriptions ts
              WHERE ts.tutor_id = id
                AND COALESCE(ts.is_deleted, 0) = 0
                AND ts.is_current = 1
                AND ts.status = 'ACTIVE'
              ORDER BY ts.created_date DESC
              LIMIT 1)
            """)
    private Integer subscriptionBoostWeight;

    @Formula("""
            (SELECT AVG(f.star)
               FROM feedbacks f
              WHERE f.tutor_id = id
                AND COALESCE(f.is_deleted, 0) = 0)
            """)
    private Double averageRating;

    @Formula("""
            (SELECT COUNT(1)
               FROM feedbacks f
              WHERE f.tutor_id = id
                AND COALESCE(f.is_deleted, 0) = 0)
            """)
    private Long reviewCount;
}
