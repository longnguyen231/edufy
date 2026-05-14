package com.vn.edufy.infrastructure.mapper;

import com.vn.edufy.business.domain.RecommendClick;
import com.vn.edufy.infrastructure.entity.RecommendClickSql;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface RecommendClickSqlMapper {
    RecommendClickSql to(RecommendClick domain);
    RecommendClick from(RecommendClickSql entity);
}
