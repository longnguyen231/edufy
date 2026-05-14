package com.vn.edufy.infrastructure.jpa;

import com.vn.edufy.infrastructure.entity.PayrollRequestDetailSql;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface PayrollRequestDetailRepositorySql extends JpaRepository<PayrollRequestDetailSql, String>, JpaSpecificationExecutor<PayrollRequestDetailSql> {

}
