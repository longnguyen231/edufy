package com.vn.edufy.infrastructure.entity;

import com.vn.common_core.entity.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Table(name = "subjects")
@Entity
public class SubjectSql extends BaseEntity {
    @Column(name = "name", length = 50)
    private String name;
    @Column(name = "title", length = 100)
    private String title;
    @Column(name = "grade_id")
    private String gradeId;
}
