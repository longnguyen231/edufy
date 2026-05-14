package com.vn.edufy.business.repository;

import com.vn.edufy.business.domain.TutorApplication;
import java.util.Optional;

public interface TutorApplicationRepository {
    TutorApplication save(TutorApplication tutorApplication);
    Optional<TutorApplication> findByUsername(String username);
    Optional<TutorApplication> findByPhone(String phone);
    Optional<TutorApplication> findLatestApprovedByTutorId(String tutorId);
    Optional<TutorApplication> findRejectedByUsername(String username);
    Optional<TutorApplication> findRejectedByPhone(String phone);
}
