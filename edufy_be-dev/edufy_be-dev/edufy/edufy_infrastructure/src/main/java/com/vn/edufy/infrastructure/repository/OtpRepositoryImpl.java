package com.vn.edufy.infrastructure.repository;

import com.vn.edufy.business.domain.Otp;
import com.vn.edufy.business.repository.OtpRepository;
import com.vn.edufy.common.enums.otp.MailType;
import com.vn.edufy.infrastructure.jpa.OtpRepositorySql;
import com.vn.edufy.infrastructure.mapper.OtpSqlMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
@Slf4j
@RequiredArgsConstructor
public class OtpRepositoryImpl implements OtpRepository {

    private final OtpRepositorySql otpRepositorySql;
    private final OtpSqlMapper otpSqlMapper;

    @Override
    public void saveOtp(Otp otp) {
        otpRepositorySql.save(otpSqlMapper.to(otp));
    }

    @Override
    public Optional<Otp> findValidOtp(Otp otp) {
        return otpRepositorySql
                .findByEmailAndCodeAndTypeAndIsDeletedFalse(otp.getEmail(), otp.getCode(), otp.getType())
                .map(otpSqlMapper::from);
    }

    @Override
    public void markUsedByEmailAndType(String email, MailType type) {
        otpRepositorySql.markUsedByEmailAndType(email, type);
    }
}
