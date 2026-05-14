package com.vn.edufy.infrastructure.jpa;

import com.vn.edufy.infrastructure.entity.SubjectSql;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.Set;

public interface SubjectRepositorySql extends JpaRepository<SubjectSql, String>, JpaSpecificationExecutor<SubjectSql> {
    @Query("SELECT s FROM SubjectSql s WHERE s.id IN :id AND s.isDeleted = false")
    List<SubjectSql> findSubjectByIds(@Param("id") Set<String> id);

    @Query("SELECT s FROM SubjectSql s WHERE s.id = :id AND s.isDeleted = false")
    Optional<SubjectSql> findSubjectById(@Param("id") String id);

    @Query("SELECT COUNT(ts) FROM TutorSubjectSql ts WHERE ts.subjectId = :subjectId AND ts.isDeleted = false")
    Long countTutorBySubject(@Param("subjectId") String subjectId);

    @Query("SELECT COUNT(ss) FROM SessionSql ss WHERE ss.subjectId = :subjectId AND ss.isDeleted = false")
    Long countSessionBySubject(@Param("subjectId") String subjectId);

    @Query("""
        SELECT CASE WHEN COUNT(s) > 0 THEN TRUE ELSE FALSE END
        FROM SubjectSql s
        WHERE lower(s.name) = lower(:name)
          AND s.isDeleted = FALSE
          AND (
            (:gradeId IS NULL AND s.gradeId IS NULL)
            OR s.gradeId = :gradeId
        )
    """)
    boolean existsByNameAndGrade(@Param("name") String name, @Param("gradeId") String gradeId);

    @Query("""
        SELECT CASE WHEN COUNT(s) > 0 THEN TRUE ELSE FALSE END
        FROM SubjectSql s
        WHERE lower(s.name) = lower(:name)
          AND s.isDeleted = FALSE
          AND s.id <> :excludeId
          AND (
            (:gradeId IS NULL AND s.gradeId IS NULL)
            OR s.gradeId = :gradeId
        )
    """)
    boolean existsByNameAndGradeExcludingId(@Param("name") String name, @Param("gradeId") String gradeId, @Param("excludeId") String excludeId);

    @Query("""
        SELECT s FROM SubjectSql s
        JOIN TutorSubjectSql ts ON s.id = ts.subjectId
        WHERE ts.tutorId = :tutorId
          AND s.isDeleted = FALSE
          AND ts.isDeleted = FALSE
    """)
    List<SubjectSql> getSubjectsByTutorId(String tutorId);

    @Query("SELECT s FROM SubjectSql s WHERE s.gradeId = :gradeId AND s.isDeleted = false")
    List<SubjectSql> getSubjectsByGradeId(String gradeId);

    @Query("""
        SELECT DISTINCT s.gradeId FROM SubjectSql s
        JOIN StudentSubjectSql ss ON s.id = ss.subjectId
        WHERE ss.studentId = :studentId
          AND s.isDeleted = FALSE
          AND ss.isDeleted = FALSE
          AND s.gradeId IS NOT NULL
    """)
    Set<String> getGradeIdsByStudentId(String studentId);

    @org.springframework.data.jpa.repository.Modifying(clearAutomatically = true, flushAutomatically = true)
    @org.springframework.data.jpa.repository.Query("UPDATE SubjectSql s SET s.gradeId = NULL WHERE s.gradeId = :gradeId")
    void detachGrade(@Param("gradeId") String gradeId);
}
