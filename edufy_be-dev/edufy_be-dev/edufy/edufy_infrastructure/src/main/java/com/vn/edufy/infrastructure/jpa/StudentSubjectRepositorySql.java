package com.vn.edufy.infrastructure.jpa;

import com.vn.edufy.infrastructure.entity.StudentSubjectSql;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface StudentSubjectRepositorySql extends JpaRepository<StudentSubjectSql, String> {

    @Query("SELECT ss.subjectId FROM StudentSubjectSql ss WHERE ss.studentId = :studentId AND ss.isDeleted = false")
    List<String> findSubjectIdsByStudentId(@Param("studentId") String studentId);

    @Modifying
    @Query("DELETE FROM StudentSubjectSql ss WHERE ss.studentId = :studentId")
    void deleteByStudentId(@Param("studentId") String studentId);
}
