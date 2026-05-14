package com.vn.edufy.business.service;

import com.vn.edufy.business.dto.favouritetutor.FavouriteTutorSaveDTO;

public interface FavouriteTutorService {
    void save(FavouriteTutorSaveDTO favouriteTutorSaveDTO, String sessionHeaderId);
    void deleteFavouriteTutorById(String id);
}
