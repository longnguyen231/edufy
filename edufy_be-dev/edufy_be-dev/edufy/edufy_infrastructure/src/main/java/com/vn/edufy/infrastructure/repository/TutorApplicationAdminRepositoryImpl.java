package com.vn.edufy.infrastructure.repository;

import com.vn.edufy.business.domain.TutorApplication;
import com.vn.edufy.business.repository.TutorApplicationAdminRepository;
import com.vn.edufy.common.enums.tutor.ApplicationStatus;
import com.vn.edufy.infrastructure.entity.TutorApplicationSql;
import com.vn.edufy.infrastructure.jpa.TutorApplicationRepositorySql;
import com.vn.edufy.infrastructure.mapper.TutorApplicationSqlMapper;
import com.vn.edufy.common.constant.DateTimeConstant;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
@RequiredArgsConstructor
public class TutorApplicationAdminRepositoryImpl implements TutorApplicationAdminRepository {

    private final TutorApplicationRepositorySql jpa;
    private final TutorApplicationSqlMapper tutorApplicationSqlMapper;

    @Override
    public Optional<TutorApplication> findById(String id) {
        return jpa.findById(id).map(tutorApplicationSqlMapper::from);
    }

    @Override
    public List<TutorApplication> findAll() {
        return jpa.findAll().stream().map(tutorApplicationSqlMapper::from).toList();
    }

    @Override
    public void updateStatusToApproved(TutorApplication domain) {
        TutorApplicationSql sql = jpa.findById(domain.getId())
                .orElseThrow(() -> new IllegalStateException("Không tìm thấy hồ sơ ứng tuyển"));
        sql.setStatus(ApplicationStatus.APPROVED);
        jpa.save(sql);
    }

    @Override
    public void updateStatusToRejected(TutorApplication app) {
        TutorApplicationSql sql = jpa.findById(app.getId())
                .orElseThrow(() -> new IllegalStateException("Không tìm thấy hồ sơ ứng tuyển"));
        sql.setStatus(ApplicationStatus.REJECTED);
        sql.setLastRejectedAt(LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID));
        sql.setRejectedCount(sql.getRejectedCount() + 1);
        jpa.save(sql);
    }

    @Override
    public void save(TutorApplication domain) {
        TutorApplicationSql sql = tutorApplicationSqlMapper.to(domain);
        jpa.save(sql);
    }
}
