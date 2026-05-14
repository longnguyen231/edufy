package com.vn.edufy.business.repository;

import com.vn.edufy.business.domain.Otp;
import com.vn.edufy.common.enums.otp.MailType;

import java.util.Optional;

public interface OtpRepository {
    void saveOtp(Otp otp);
    Optional<Otp> findValidOtp(Otp otp);
    void markUsedByEmailAndType(String email, MailType mailType);
}
