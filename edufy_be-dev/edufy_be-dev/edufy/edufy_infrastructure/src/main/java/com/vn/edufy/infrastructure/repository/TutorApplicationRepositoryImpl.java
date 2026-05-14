package com.vn.edufy.infrastructure.repository;

import com.vn.edufy.business.domain.TutorApplication;
import com.vn.edufy.business.repository.TutorApplicationRepository;
import com.vn.edufy.infrastructure.entity.TutorApplicationSql;
import com.vn.edufy.infrastructure.jpa.TutorApplicationRepositorySql;
import com.vn.edufy.infrastructure.mapper.TutorApplicationSqlMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
@RequiredArgsConstructor
public class TutorApplicationRepositoryImpl implements TutorApplicationRepository {

    private final TutorApplicationRepositorySql jpa;
    private final TutorApplicationSqlMapper tutorApplicationSqlMapper;

    @Override
    public TutorApplication save(TutorApplication domain) {
        TutorApplicationSql sql = tutorApplicationSqlMapper.to(domain);
        TutorApplicationSql saved = jpa.save(sql);
        domain.setId(saved.getId());
        TutorApplication result = tutorApplicationSqlMapper.from(saved);
        return result;
    }

    @Override
    public Optional<TutorApplication> findByUsername(String username) {
        return jpa.findNonRejectByUsername(username).map(tutorApplicationSqlMapper::from);
    }

    @Override
    public Optional<TutorApplication> findByPhone(String phone) {
        return jpa.findNonRejectByPhone(phone).map(tutorApplicationSqlMapper::from);
    }

    @Override
    public Optional<TutorApplication> findRejectedByUsername(String username) {
        return jpa.findRejectedByUsername(username)
                .map(tutorApplicationSqlMapper::from);
    }

    @Override
    public Optional<TutorApplication> findRejectedByPhone(String phone) {
        return jpa.findRejectedByPhone(phone)
                .map(tutorApplicationSqlMapper::from);
    }

    @Override
    public Optional<TutorApplication> findLatestApprovedByTutorId(String tutorId) {
        return jpa.findLatestApprovedByTutorId(tutorId).map(tutorApplicationSqlMapper::from);
    }
}
