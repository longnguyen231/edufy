package com.vn.edufy.infrastructure.jpa;

import com.vn.edufy.infrastructure.entity.NewsSql;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.Optional;

public interface NewsRepositorySql extends JpaRepository<NewsSql, String>, JpaSpecificationExecutor<NewsSql> {
    Optional<NewsSql> findBySlug(String slug);
}
