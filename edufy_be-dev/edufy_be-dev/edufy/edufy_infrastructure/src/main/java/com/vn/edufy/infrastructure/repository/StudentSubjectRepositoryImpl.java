package com.vn.edufy.infrastructure.repository;

import com.vn.edufy.business.repository.StudentSubjectRepository;
import com.vn.edufy.infrastructure.entity.StudentSubjectSql;
import com.vn.edufy.infrastructure.jpa.StudentSubjectRepositorySql;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Repository;

import java.util.Collections;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

@Repository
@RequiredArgsConstructor
public class StudentSubjectRepositoryImpl implements StudentSubjectRepository {

    private final StudentSubjectRepositorySql studentSubjectRepositorySql;

    @Override
    public Set<String> getSubjectIds(String studentId) {
        if (studentId == null || studentId.isBlank()) {
            return Collections.emptySet();
        }
        return studentSubjectRepositorySql.findSubjectIdsByStudentId(studentId).stream()
                .filter(Objects::nonNull)
                .map(String::trim)
                .filter(s -> !s.isBlank())
                .collect(Collectors.toSet());
    }

    @Override
    @Transactional
    public void replaceSubjects(String studentId, List<String> subjectIds) {
        studentSubjectRepositorySql.deleteByStudentId(studentId);
        if (subjectIds == null || subjectIds.isEmpty()) {
            return;
        }
        var distinctIds = subjectIds.stream()
                .filter(Objects::nonNull)
                .map(String::trim)
                .filter(s -> !s.isBlank())
                .distinct()
                .toList();
        if (distinctIds.isEmpty()) {
            return;
        }
        List<StudentSubjectSql> entities = distinctIds.stream()
                .map(id -> {
                    StudentSubjectSql sql = new StudentSubjectSql();
                    sql.setStudentId(studentId);
                    sql.setSubjectId(id);
                    return sql;
                })
                .collect(Collectors.toList());
        studentSubjectRepositorySql.saveAll(entities);
    }
}
