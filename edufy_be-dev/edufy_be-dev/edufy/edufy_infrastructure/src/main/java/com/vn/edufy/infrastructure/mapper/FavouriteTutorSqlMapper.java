package com.vn.edufy.infrastructure.mapper;

import com.vn.edufy.business.domain.FavouriteTutor;
import com.vn.edufy.infrastructure.entity.FavouriteTutorSql;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface FavouriteTutorSqlMapper {
    FavouriteTutorSql to(FavouriteTutor favouriteTutor);
    FavouriteTutor from(FavouriteTutorSql favouriteTutorSql);
}
