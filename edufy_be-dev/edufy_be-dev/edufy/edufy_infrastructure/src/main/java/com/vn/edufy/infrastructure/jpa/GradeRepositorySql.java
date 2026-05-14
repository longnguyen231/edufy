package com.vn.edufy.infrastructure.jpa;

import com.vn.edufy.infrastructure.entity.GradeSql;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface GradeRepositorySql extends JpaRepository<GradeSql, String>, JpaSpecificationExecutor<GradeSql> {

    @Query("""
        select count(s) from SubjectSql s
        where s.gradeId = :gradeId and s.isDeleted = false
    """)
    Long countSubjects(@Param("gradeId") String gradeId);

    @Query("""
        select count(distinct ts.tutorId)
        from TutorSubjectSql ts
        join SubjectSql s on s.id = ts.subjectId
        where s.gradeId = :gradeId
          and ts.isDeleted = false
          and s.isDeleted = false
    """)
    Long countTutors(@Param("gradeId") String gradeId);

    @Query("""
        select count(ss)
        from SessionSql ss
        join SubjectSql s on s.id = ss.subjectId
        where s.gradeId = :gradeId
          and ss.isDeleted = false
          and s.isDeleted = false
    """)
    Long countSessions(@Param("gradeId") String gradeId);

    boolean existsByNameIgnoreCaseAndIsDeletedFalse(String name);

    boolean existsByNameIgnoreCaseAndIdNotAndIsDeletedFalse(String name, String id);

    @Query("""
        select g
        from GradeSql g
        join SubjectSql s on s.gradeId = g.id
        join TutorSubjectSql ts on ts.subjectId = s.id
        where ts.tutorId = :tutorId
          and g.isDeleted = false
          and s.isDeleted = false
          and ts.isDeleted = false
    """)
    Optional<GradeSql> findGradeByTutorId(String tutorId);
}
