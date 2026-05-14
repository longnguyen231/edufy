package com.vn.edufy.infrastructure.mapper;

import com.vn.edufy.business.domain.RecommendImpression;
import com.vn.edufy.infrastructure.entity.RecommendImpressionSql;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface RecommendImpressionSqlMapper {
    RecommendImpressionSql to(RecommendImpression domain);
    RecommendImpression from(RecommendImpressionSql entity);
}
