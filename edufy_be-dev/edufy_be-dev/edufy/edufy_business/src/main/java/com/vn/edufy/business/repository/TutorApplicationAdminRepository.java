package com.vn.edufy.business.repository;

import com.vn.edufy.business.domain.TutorApplication;

import java.util.List;
import java.util.Optional;

public interface TutorApplicationAdminRepository {
    Optional<TutorApplication> findById(String id);
    List<TutorApplication> findAll();
    void updateStatusToApproved(TutorApplication application);
    void updateStatusToRejected(TutorApplication application);
    void save(TutorApplication domain);
}
