package com.vn.edufy.infrastructure.jpa;

import com.vn.edufy.infrastructure.entity.FavouriteTutorSql;
import com.vn.edufy.infrastructure.projection.TutorFavouriteCountProjection;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Set;

public interface FavouriteTutorRepositorySql extends JpaRepository<FavouriteTutorSql, String> {
    @Modifying
    @Query("UPDATE FavouriteTutorSql ft SET ft.isDeleted = true WHERE ft.tutorId = :tutorId AND ft.studentId = :studentId AND ft.isDeleted = FALSE")
    void deleteFavouriteTutorByIdAndStudentId(@Param("tutorId") String tutorId, @Param("studentId") String studentId);

    @Query("""
        SELECT ft FROM FavouriteTutorSql ft
        WHERE ft.studentId = :studentId
        AND ft.tutorId IN :tutorIds
        AND ft.isDeleted = false
""")
    List<FavouriteTutorSql> findFavouriteTutorsByStudentId(
            @Param("studentId") String studentId,
            @Param("tutorIds") Set<String> tutorIds
    );

    @Query(value = """
            SELECT ft.tutor_id     AS tutorId,
                   COUNT(1)        AS favouriteCount
            FROM favourite_tutors ft
                     JOIN tutors t ON t.id = ft.tutor_id
            WHERE COALESCE(ft.is_deleted, 0) = 0
              AND COALESCE(t.is_deleted, 0) = 0
            GROUP BY ft.tutor_id
            ORDER BY favouriteCount DESC
            LIMIT :limit
            """, nativeQuery = true)
    List<TutorFavouriteCountProjection> findTopTutorsByFavouriteCount(@Param("limit") int limit);
}
