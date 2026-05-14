package com.vn.edufy.application.mapper;

import com.vn.edufy.application.dto.request.favouritetutor.FavouriteTutorSaveRequestDTO;
import com.vn.edufy.business.dto.favouritetutor.FavouriteTutorSaveDTO;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface FavouriteTutorMapper {
    FavouriteTutorSaveDTO from(FavouriteTutorSaveRequestDTO favouriteTutorSaveRequestDTO);
}
