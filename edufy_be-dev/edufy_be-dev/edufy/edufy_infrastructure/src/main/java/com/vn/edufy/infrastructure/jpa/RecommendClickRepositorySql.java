package com.vn.edufy.infrastructure.jpa;

import com.vn.edufy.infrastructure.entity.RecommendClickSql;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RecommendClickRepositorySql extends JpaRepository<RecommendClickSql, String> {
}
