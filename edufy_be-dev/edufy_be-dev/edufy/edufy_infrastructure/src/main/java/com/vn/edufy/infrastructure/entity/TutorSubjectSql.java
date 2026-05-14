package com.vn.edufy.infrastructure.entity;

import com.vn.common_core.entity.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Table(name = "tutor_subjects")
@Entity
public class TutorSubjectSql extends BaseEntity {
    @Column(name = "subject_id")
    private String subjectId;
    @Column(name = "tutor_id")
    private String tutorId;
}
