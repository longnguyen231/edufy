package com.vn.edufy.infrastructure.mapper;

import com.vn.edufy.business.domain.News;
import com.vn.edufy.infrastructure.entity.NewsSql;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.ReportingPolicy;

@Mapper(componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.IGNORE)
public interface NewsSqlMapper {

    @Mapping(target = "author", ignore = true)
    NewsSql to(News news);

    @Mapping(target = "authorId", expression = "java(resolveAuthorId(newsSql))")
    News from(NewsSql newsSql);

    default String resolveAuthorId(NewsSql newsSql) {
        if (newsSql == null) {
            return null;
        }
        if (newsSql.getAuthorId() != null) {
            return newsSql.getAuthorId();
        }
        return newsSql.getAuthor() != null ? newsSql.getAuthor().getId() : null;
    }
}
