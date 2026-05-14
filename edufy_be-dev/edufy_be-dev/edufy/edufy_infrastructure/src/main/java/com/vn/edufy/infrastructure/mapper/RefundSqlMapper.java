package com.vn.edufy.infrastructure.mapper;

import com.vn.edufy.business.domain.Refund;
import com.vn.edufy.infrastructure.entity.RefundSql;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface RefundSqlMapper {
    RefundSql to(Refund refund);
    Refund from(RefundSql refundSql);
}
