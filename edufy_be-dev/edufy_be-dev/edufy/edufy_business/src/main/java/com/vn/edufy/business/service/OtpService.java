package com.vn.edufy.business.service;

import com.vn.edufy.business.domain.Otp;
import com.vn.edufy.common.enums.otp.MailType;

public interface OtpService {
    void sendOtp(String email, MailType type);
    void verifyOtp(Otp otp);
}
