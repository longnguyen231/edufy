package com.vn.edufy.infrastructure.mapper;

import com.vn.edufy.business.domain.Certificate;
import com.vn.edufy.infrastructure.entity.CertificateSql;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface CertificateSqlMapper {
    Certificate from(CertificateSql certificateSql);
    CertificateSql to(Certificate certificate);
}
