package com.vn.edufy.infrastructure.jpa;

import com.vn.edufy.infrastructure.entity.RecommendImpressionSql;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RecommendImpressionRepositorySql extends JpaRepository<RecommendImpressionSql, String> {
}
