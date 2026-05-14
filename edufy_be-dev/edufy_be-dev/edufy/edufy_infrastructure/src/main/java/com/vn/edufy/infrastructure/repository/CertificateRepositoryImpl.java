package com.vn.edufy.infrastructure.repository;

import com.vn.edufy.business.domain.Certificate;
import com.vn.edufy.business.repository.CertificateRepository;
import com.vn.edufy.infrastructure.jpa.CertificateRepositorySql;
import com.vn.edufy.infrastructure.mapper.CertificateSqlMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
@RequiredArgsConstructor
public class CertificateRepositoryImpl implements CertificateRepository {
    private final CertificateRepositorySql certificateRepositorySql;
    private final CertificateSqlMapper certificateSqlMapper;

    @Override
    public List<Certificate> findByTutorIdAndIsDeletedFalse(String tutorId) {
        return certificateRepositorySql.findByTutorIdAndIsDeletedFalse(tutorId)
                .stream().map(certificateSqlMapper::from).toList();
    }
}
