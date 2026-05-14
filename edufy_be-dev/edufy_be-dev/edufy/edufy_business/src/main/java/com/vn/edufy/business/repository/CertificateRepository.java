package com.vn.edufy.business.repository;

import com.vn.edufy.business.domain.Certificate;

import java.util.List;

public interface CertificateRepository {
    List<Certificate> findByTutorIdAndIsDeletedFalse(String tutorId);
}
