package com.vn.edufy.infrastructure.mapper;

import com.vn.edufy.business.domain.PayrollRequest;
import com.vn.edufy.infrastructure.entity.PayrollRequestSql;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface PayrollRequestSqlMapper {
    PayrollRequestSql to(PayrollRequest payrollRequest);
    PayrollRequest from(PayrollRequestSql payrollRequestSql);
}
