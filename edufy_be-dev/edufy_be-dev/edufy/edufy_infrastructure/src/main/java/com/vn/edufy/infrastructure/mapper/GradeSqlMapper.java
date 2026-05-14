package com.vn.edufy.infrastructure.mapper;

import com.vn.edufy.business.domain.Grade;
import com.vn.edufy.infrastructure.entity.GradeSql;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface GradeSqlMapper {
    Grade from(GradeSql gradeSql);
    GradeSql to(Grade grade);
}
