package com.vn.edufy.business.repository;

import com.vn.edufy.business.domain.FavouriteTutor;
import com.vn.edufy.business.dto.tutor.TutorFavouriteCountDTO;

import java.util.List;
import java.util.Set;

public interface FavouriteTutorRepository {
    void save(FavouriteTutor favouriteTutor);
    void deleteFavouriteTutorByIdAndStudentId(String tutorId, String studentId);
    List<FavouriteTutor> findFavouriteTutorsByStudentId(String studentId, Set<String> tutorIds);
    List<TutorFavouriteCountDTO> getTopTutorsByFavouriteCount(int limit);
}
