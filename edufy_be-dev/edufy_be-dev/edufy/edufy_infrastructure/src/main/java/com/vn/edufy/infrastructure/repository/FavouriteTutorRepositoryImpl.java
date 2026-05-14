package com.vn.edufy.infrastructure.repository;

import com.vn.edufy.business.domain.FavouriteTutor;
import com.vn.edufy.business.dto.tutor.TutorFavouriteCountDTO;
import com.vn.edufy.business.repository.FavouriteTutorRepository;
import com.vn.edufy.infrastructure.jpa.FavouriteTutorRepositorySql;
import com.vn.edufy.infrastructure.mapper.FavouriteTutorSqlMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Set;

@Repository
@Slf4j
@RequiredArgsConstructor
public class FavouriteTutorRepositoryImpl implements FavouriteTutorRepository {
    private final FavouriteTutorRepositorySql favouriteTutorRepositorySql;
    private final FavouriteTutorSqlMapper favouriteTutorSqlMapper;

    @Override
    public void save(FavouriteTutor favouriteTutor) {
        favouriteTutorRepositorySql.save(favouriteTutorSqlMapper.to(favouriteTutor));
    }

    @Override
    public void deleteFavouriteTutorByIdAndStudentId(String tutorId, String studentId) {
        favouriteTutorRepositorySql.deleteFavouriteTutorByIdAndStudentId(tutorId, studentId);
    }

    @Override
    public List<FavouriteTutor> findFavouriteTutorsByStudentId(String studentId, Set<String> tutorIds) {
        return favouriteTutorRepositorySql.findFavouriteTutorsByStudentId(studentId, tutorIds)
                .stream().map(favouriteTutorSqlMapper::from).toList();
    }

    @Override
    public List<TutorFavouriteCountDTO> getTopTutorsByFavouriteCount(int limit) {
        return favouriteTutorRepositorySql.findTopTutorsByFavouriteCount(limit)
                .stream()
                .map(projection -> new TutorFavouriteCountDTO(
                        projection.getTutorId(),
                        projection.getFavouriteCount() == null ? 0L : projection.getFavouriteCount()))
                .toList();
    }
}
