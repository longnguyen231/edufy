package com.vn.edufy.infrastructure.entity;

import com.vn.edufy.common.enums.tutor.ApplicationStatus;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.UuidGenerator;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Getter
@Setter
@Entity
@Table(name = "tutor_application")
public class TutorApplicationSql {

    @Id
    @GeneratedValue
    @UuidGenerator
    @Column(
            name = "id",
            nullable = false,
            updatable = false
    )
    private String id;

    @Column(name = "tutor_id")
    private String tutorId;

    @Column(name = "first_name", nullable = false)
    private String firstName;

    @Column(name = "last_name", nullable = false)
    private String lastName;

    @Column(name = "date_of_birth", nullable = false)
    private LocalDate dateOfBirth;

    @Column(name = "gender", nullable = false)
    private String gender;

    @Column(name = "email", nullable = false)
    private String email;

    @Column(name = "phone", nullable = false)
    private String phone;

    @Column(name = "address", nullable = false)
    private String address;

    @Column(name = "strength")
    private String strength;

    @Column(name = "weakness")
    private String weakness;

    @Column(name = "experience")
    private String experience;

    @Column(name = "certificate")
    private String certificate;

    @Column(name = "submitted_at", nullable = false)
    private LocalDateTime submittedAt;

    @Column(name = "last_rejected_at")
    private LocalDateTime lastRejectedAt;

    @Column(name = "rejected_count")
    private int rejectedCount;

    @Column(name = "subject_ids")
    private String subjectIds;

    @Enumerated(EnumType.STRING)
    private ApplicationStatus status;
}
