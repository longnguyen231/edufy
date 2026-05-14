package com.vn.edufy.infrastructure.repository;

import com.vn.edufy.business.domain.Subject;
import com.vn.edufy.business.dto.subject.SubjectMetrics;
import com.vn.edufy.business.dto.subject.SubjectSearchCriteria;
import com.vn.edufy.business.repository.SubjectRepository;
import com.vn.edufy.infrastructure.jpa.SubjectRepositorySql;
import com.vn.edufy.infrastructure.mapper.SubjectSqlMapper;
import com.vn.edufy.infrastructure.specification.SubjectSpecification;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Repository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;

import java.util.List;
import java.util.Optional;
import java.util.Set;

@Repository
@RequiredArgsConstructor
public class SubjectRepositoryImpl implements SubjectRepository {
    private final SubjectRepositorySql subjectRepositorySql;
    private final SubjectSqlMapper subjectSqlMapper;

    @Override
    public List<Subject> getSubjectByIds(Set<String> subjectIds) {
        return subjectRepositorySql.findSubjectByIds(subjectIds).stream().map(subjectSqlMapper::from).toList();
    }

    @Override
    public Subject save(Subject subject) {
        var subjectSql = subjectSqlMapper.to(subject);
        var savedSubjectSql = subjectRepositorySql.save(subjectSql);
        return subjectSqlMapper.from(savedSubjectSql);
    }

    @Override
    public List<Subject> findAll() {
        return subjectRepositorySql.findAll().stream().map(subjectSqlMapper::from).toList();
    }

    @Override
    public Optional<Subject> findById(String id) {
        return subjectRepositorySql.findSubjectById(id).map(subjectSqlMapper::from);
    }

    @Override
    public Optional<Subject> findByIdIncludingDeleted(String id) {
        return subjectRepositorySql.findById(id).map(subjectSqlMapper::from);
    }

    @Override
    public Page<Subject> search(SubjectSearchCriteria criteria, Pageable pageable) {
        Specification<com.vn.edufy.infrastructure.entity.SubjectSql> spec = SubjectSpecification.buildSpecification(criteria);
        return subjectRepositorySql.findAll(spec, pageable).map(subjectSqlMapper::from);
    }

    @Override
    public void softDelete(String id) {
        subjectRepositorySql.findById(id).ifPresent(sql -> {
            sql.setIsDeleted(true);
            subjectRepositorySql.save(sql);
        });
    }

    @Override
    public void restore(String id) {
        subjectRepositorySql.findById(id).ifPresent(sql -> {
            sql.setIsDeleted(false);
            subjectRepositorySql.save(sql);
        });
    }

    @Override
    public void hardDelete(String id) {
        subjectRepositorySql.deleteById(id);
    }

    @Override
    public void detachGrade(String gradeId) {
        subjectRepositorySql.detachGrade(gradeId);
    }

    @Override
    public SubjectMetrics metrics(String subjectId) {
        Long tutorCount = subjectRepositorySql.countTutorBySubject(subjectId);
        Long sessionCount = subjectRepositorySql.countSessionBySubject(subjectId);
        return SubjectMetrics.builder()
                .subjectId(subjectId)
                .tutorCount(tutorCount == null ? 0 : tutorCount)
                .sessionCount(sessionCount == null ? 0 : sessionCount)
                .build();
    }

    @Override
    public boolean existsByNameAndGrade(String name, String gradeId) {
        return subjectRepositorySql.existsByNameAndGrade(name, gradeId);
    }

    @Override
    public boolean existsByNameAndGradeExcludingId(String name, String gradeId, String excludeId) {
        return subjectRepositorySql.existsByNameAndGradeExcludingId(name, gradeId, excludeId);
    }

    @Override
    public List<Subject> getSubjectsByTutorId(String tutorId) {
        var listSubjectSql = subjectRepositorySql.getSubjectsByTutorId(tutorId);
        return listSubjectSql.stream().map(subjectSqlMapper::from).toList();
    }

    @Override
    public List<Subject> getSubjectsByGradeId(String id) {
        var listSubjectSql = subjectRepositorySql.getSubjectsByGradeId(id);
        return listSubjectSql.stream().map(subjectSqlMapper::from).toList();
    }

    @Override
    public Set<String> getGradeIdsByStudentId(String studentId) {
        return subjectRepositorySql.getGradeIdsByStudentId(studentId);
    }
}
