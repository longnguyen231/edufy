package com.vn.edufy.business.repository;

import com.vn.edufy.business.domain.Tutor;

import java.util.Optional;

public interface TutorAdminRepository {
    boolean isTutorExistByEmail(String email);
    Tutor save(Tutor tutor);
    Optional<Tutor> findByEmail(String email);
}
