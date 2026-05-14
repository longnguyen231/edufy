package com.vn.edufy.infrastructure.entity;

import com.vn.common_core.entity.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(name = "favourite_tutors")
public class FavouriteTutorSql extends BaseEntity {
    @Column(name = "tutor_id")
    private String tutorId;
    @Column(name = "student_id")
    private String studentId;
}
