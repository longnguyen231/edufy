package com.vn.edufy.business.repository;

import com.vn.edufy.business.domain.Subject;
import com.vn.edufy.business.dto.subject.SubjectMetrics;
import com.vn.edufy.business.dto.subject.SubjectSearchCriteria;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;
import java.util.Optional;
import java.util.Set;

public interface SubjectRepository {
    List<Subject> getSubjectByIds(Set<String> subjectIds);
    Subject save(Subject subject);
    List<Subject> findAll();
    Optional<Subject> findById(String id);
    Optional<Subject> findByIdIncludingDeleted(String id);
    Page<Subject> search(SubjectSearchCriteria criteria, Pageable pageable);
    void softDelete(String id);
    void restore(String id);
    void hardDelete(String id);
    void detachGrade(String gradeId);
    SubjectMetrics metrics(String subjectId);
    boolean existsByNameAndGrade(String name, String gradeId);
    boolean existsByNameAndGradeExcludingId(String name, String gradeId, String excludeId);
    List<Subject> getSubjectsByTutorId(String tutorId);
    List<Subject> getSubjectsByGradeId(String id);
    Set<String> getGradeIdsByStudentId(String studentId);
}
