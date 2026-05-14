package com.vn.edufy.business.repository;

import com.vn.edufy.business.domain.Grade;
import com.vn.edufy.business.dto.grade.GradeMetrics;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.Optional;

public interface GradeRepository {
    Optional<Grade> getGradeById(String gradeId);
    Optional<Grade> getGradeByIdIncludingDeleted(String gradeId);
    Grade save(Grade grade);
    Page<Grade> search(String keyword, Pageable pageable);
    void softDelete(String id);
    void restore(String id);
    void hardDelete(String id);
    GradeMetrics metrics(String gradeId);
    boolean existsByName(String name);
    boolean existsByNameExcludingId(String name, String excludeId);
    Optional<Grade> getGradeByTutorId(String tutorId);
}
