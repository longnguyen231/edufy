package com.vn.edufy.infrastructure.mapper;

import com.vn.edufy.business.domain.PayrollRequestDetail;
import com.vn.edufy.infrastructure.entity.PayrollRequestDetailSql;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface PayrollRequestDetailSqlMapper {
    PayrollRequestDetailSql to(PayrollRequestDetail payrollRequestDetail);
    PayrollRequestDetail from(PayrollRequestDetailSql payrollRequestSql);
}
