package com.vn.edufy.infrastructure.jpa;

import com.vn.edufy.infrastructure.entity.TutorSubjectSql;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Set;

public interface TutorSubjectRepositorySql extends JpaRepository<TutorSubjectSql, String> {
    @Query("SELECT ts FROM TutorSubjectSql ts WHERE ts.tutorId IN :id AND ts.isDeleted = false")
    List<TutorSubjectSql> getTutorSubjectsByTutorIds(@Param("id") Set<String> id);

    @Query("SELECT ts FROM TutorSubjectSql ts WHERE ts.tutorId = :tutorId AND ts.isDeleted = false")
    List<TutorSubjectSql> getTutorSubjectsByTutorId(@Param("tutorId") String tutorId);

    @Modifying
    @Query("DELETE FROM TutorSubjectSql ts WHERE ts.tutorId = :tutorId")
    void deleteByTutorId(@Param("tutorId") String tutorId);
}
