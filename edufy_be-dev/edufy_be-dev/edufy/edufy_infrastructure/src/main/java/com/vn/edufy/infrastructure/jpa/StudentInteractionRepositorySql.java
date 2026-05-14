package com.vn.edufy.infrastructure.jpa;

import com.vn.edufy.infrastructure.entity.StudentInteractionSql;
import org.springframework.data.jpa.repository.JpaRepository;

public interface StudentInteractionRepositorySql extends JpaRepository<StudentInteractionSql, String> {
}
