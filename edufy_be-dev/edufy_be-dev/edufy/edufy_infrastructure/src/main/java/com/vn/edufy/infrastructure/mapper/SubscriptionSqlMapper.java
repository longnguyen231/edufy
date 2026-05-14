package com.vn.edufy.infrastructure.mapper;

import com.vn.edufy.business.domain.SubscriptionPlan;
import com.vn.edufy.infrastructure.entity.SubscriptionPlanSql;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface SubscriptionSqlMapper {

    SubscriptionPlanSql to(SubscriptionPlan subscriptionPlan);
    SubscriptionPlan from(SubscriptionPlanSql subscriptionPlanSql);
}
