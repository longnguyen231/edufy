package com.vn.edufy.common.util;

import com.vn.edufy.common.constant.OtpConstant;

import java.security.SecureRandom;

public class OtpUtil {

    private static final SecureRandom random = new SecureRandom();

    public static String generateOtp() {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < OtpConstant.OTP_LENGTH; i++) {
            sb.append(random.nextInt(OtpConstant.MAX_NUMBER_RANDOM));
        }
        return sb.toString();
    }
}
