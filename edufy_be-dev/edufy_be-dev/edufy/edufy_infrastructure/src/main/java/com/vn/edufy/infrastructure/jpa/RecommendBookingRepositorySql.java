package com.vn.edufy.infrastructure.jpa;

import com.vn.edufy.infrastructure.entity.RecommendBookingSql;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RecommendBookingRepositorySql extends JpaRepository<RecommendBookingSql, String> {
}
