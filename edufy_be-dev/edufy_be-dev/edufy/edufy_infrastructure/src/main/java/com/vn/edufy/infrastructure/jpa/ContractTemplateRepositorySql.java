package com.vn.edufy.infrastructure.jpa;

import com.vn.edufy.infrastructure.entity.ContractTemplateSql;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;
import java.util.List;

public interface ContractTemplateRepositorySql extends JpaRepository<ContractTemplateSql, String> {

    @Query("SELECT t FROM ContractTemplateSql t WHERE t.id = :id AND t.isDelete = false")
    Optional<ContractTemplateSql> findActiveById(@Param("id") String id);

    @Query("SELECT t FROM ContractTemplateSql t WHERE t.isDelete = false ORDER BY t.lastModifiedDate DESC")
    List<ContractTemplateSql> findAllActive();
}
