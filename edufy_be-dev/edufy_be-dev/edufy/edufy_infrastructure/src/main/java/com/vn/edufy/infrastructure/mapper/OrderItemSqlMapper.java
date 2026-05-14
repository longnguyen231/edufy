package com.vn.edufy.infrastructure.mapper;

import com.vn.edufy.business.domain.OrderItem;
import com.vn.edufy.infrastructure.entity.OrderItemSql;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface OrderItemSqlMapper {
    OrderItem from(OrderItemSql orderItemSql);
    OrderItemSql to(OrderItem orderItem);
}
