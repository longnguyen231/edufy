package com.vn.edufy.infrastructure.repository;

import com.vn.edufy.business.domain.Grade;
import com.vn.edufy.business.dto.grade.GradeMetrics;
import com.vn.edufy.business.repository.GradeRepository;
import com.vn.edufy.infrastructure.jpa.GradeRepositorySql;
import com.vn.edufy.infrastructure.mapper.GradeSqlMapper;
import com.vn.edufy.infrastructure.specification.GradeSpecification;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;

import java.util.Optional;

@Service
@RequiredArgsConstructor
public class GradeRepositoryImpl implements GradeRepository {
    private final GradeRepositorySql gradeRepositorySql;
    private final GradeSqlMapper gradeSqlMapper;

    @Override
    public Optional<Grade> getGradeById(String gradeId) {
        return gradeRepositorySql.findById(gradeId)
                .map(gradeSqlMapper::from);
    }

    @Override
    public Optional<Grade> getGradeByIdIncludingDeleted(String gradeId) {
        return gradeRepositorySql.findById(gradeId)
                .map(gradeSqlMapper::from);
    }

    @Override
    public Grade save(Grade grade) {
        var gradeSql = gradeSqlMapper.to(grade);
        var savedGradeSql = gradeRepositorySql.save(gradeSql);
        return gradeSqlMapper.from(savedGradeSql);
    }

    @Override
    public Page<Grade> search(String keyword, Pageable pageable) {
        Specification<com.vn.edufy.infrastructure.entity.GradeSql> spec = GradeSpecification.build(keyword);
        return gradeRepositorySql.findAll(spec, pageable).map(gradeSqlMapper::from);
    }

    @Override
    public void softDelete(String id) {
        gradeRepositorySql.findById(id).ifPresent(sql -> {
            sql.setIsDeleted(true);
            gradeRepositorySql.save(sql);
        });
    }

    @Override
    public void restore(String id) {
        gradeRepositorySql.findById(id).ifPresent(sql -> {
            sql.setIsDeleted(false);
            gradeRepositorySql.save(sql);
        });
    }

    @Override
    public void hardDelete(String id) {
        gradeRepositorySql.deleteById(id);
    }

    @Override
    public GradeMetrics metrics(String gradeId) {
        Long subjectCount = gradeRepositorySql.countSubjects(gradeId);
        Long tutorCount = gradeRepositorySql.countTutors(gradeId);
        Long sessionCount = gradeRepositorySql.countSessions(gradeId);
        return GradeMetrics.builder()
                .gradeId(gradeId)
                .subjectCount(subjectCount == null ? 0 : subjectCount)
                .tutorCount(tutorCount == null ? 0 : tutorCount)
                .sessionCount(sessionCount == null ? 0 : sessionCount)
                .build();
    }

    @Override
    public boolean existsByName(String name) {
        return gradeRepositorySql.existsByNameIgnoreCaseAndIsDeletedFalse(name);
    }

    @Override
    public boolean existsByNameExcludingId(String name, String excludeId) {
        return gradeRepositorySql.existsByNameIgnoreCaseAndIdNotAndIsDeletedFalse(name, excludeId);
    }

    @Override
    public Optional<Grade> getGradeByTutorId(String tutorId) {
        return gradeRepositorySql.findGradeByTutorId(tutorId)
                .map(gradeSqlMapper::from);
    }
}
