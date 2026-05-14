package com.vn.edufy.infrastructure.repository;

import com.vn.edufy.business.domain.TutorApplication;
import com.vn.edufy.business.domain.TutorSubject;
import com.vn.edufy.business.repository.TutorSubjectRepository;
import com.vn.edufy.infrastructure.jpa.TutorSubjectRepositorySql;
import com.vn.edufy.infrastructure.mapper.TutorSubjectSqlMapper;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Set;

@Repository
@RequiredArgsConstructor
public class TutorSubjectRepositoryImpl implements TutorSubjectRepository {

    private final TutorSubjectRepositorySql tutorSubjectRepositorySql;
    private final TutorSubjectSqlMapper tutorSubjectSqlMapper;

    @Override
    public List<TutorSubject> getTutorSubjectsByTutorIds(Set<String> ids) {
        var result = tutorSubjectRepositorySql.getTutorSubjectsByTutorIds(ids);
        return result.stream().map(tutorSubjectSqlMapper::from).toList();
    }

    @Override
    public List<TutorSubject> getTutorSubjectsByTutorId(String tutorId) {
        var result = tutorSubjectRepositorySql.getTutorSubjectsByTutorId(tutorId);
        return result.stream().map(tutorSubjectSqlMapper::from).toList();
    }

    @Override
    public TutorSubject save(TutorSubject tutorSubject) {
        var sql = tutorSubjectSqlMapper.to(tutorSubject);
        var savedSql = tutorSubjectRepositorySql.save(sql);
        return tutorSubjectSqlMapper.from(savedSql);
    }

    @Override
    public void assignSubjectsToTutorFromApplication(String tutorId, TutorApplication app) {
        var subjectIds = app.getSubjectIds();
        if (subjectIds == null || subjectIds.isEmpty()) return;
        subjectIds.forEach(subjectId -> {
            var tutorSubject = TutorSubject.builder()
                    .tutorId(tutorId)
                    .subjectId(subjectId)
                    .build();
            save(tutorSubject);
        });
    }

    @Override
    @Transactional
    public void replaceSubjects(String tutorId, List<String> subjectIds) {
        tutorSubjectRepositorySql.deleteByTutorId(tutorId);
        if (subjectIds == null || subjectIds.isEmpty()) {
            return;
        }
        var cleanedIds = subjectIds.stream()
                .filter(id -> id != null && !id.isBlank())
                .toList();
        if (cleanedIds.isEmpty()) {
            return;
        }
        cleanedIds.forEach(subjectId -> {
            var tutorSubject = TutorSubject.builder()
                    .tutorId(tutorId)
                    .subjectId(subjectId)
                    .build();
            save(tutorSubject);
        });
    }
}
