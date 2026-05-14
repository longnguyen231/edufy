package com.vn.edufy.infrastructure.mapper;

import com.vn.edufy.business.domain.Order;
import com.vn.edufy.infrastructure.entity.OrderSql;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface OrderSqlMapper {
    Order from(OrderSql orderSql);
    OrderSql to(Order order);
}
