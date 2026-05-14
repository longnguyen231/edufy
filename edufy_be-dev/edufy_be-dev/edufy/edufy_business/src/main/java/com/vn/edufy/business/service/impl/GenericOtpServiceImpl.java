package com.vn.edufy.business.service.impl;

import com.vn.common_core.exception.BusinessException;
import com.vn.edufy.business.domain.Otp;
import com.vn.edufy.business.repository.AuthRepository;
import com.vn.edufy.business.repository.EmailKafkaProducerRepository;
import com.vn.edufy.business.repository.OtpRepository;
import com.vn.edufy.business.repository.UserRepository;
import com.vn.edufy.business.service.OtpService;
import com.vn.edufy.common.constant.AuthConstant;
import com.vn.edufy.common.dto.OtpMailDTO;
import com.vn.edufy.common.enums.otp.MailType;
import com.vn.edufy.common.util.EmailUtil;
import com.vn.edufy.common.util.OtpUtil;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.function.Consumer;
import java.util.function.Function;

@Slf4j
@RequiredArgsConstructor
public class GenericOtpServiceImpl<T> implements OtpService {

    private final EmailKafkaProducerRepository emailKafkaProducerRepository;
    private final OtpRepository otpRepository;
    private final UserRepository<T> userRepository;
    private final AuthRepository authRepository;

    private final Consumer<T> verificationSetter;
    private final Function<T, String> accountIdExtractor;
    private final String emailNotFoundMessage;
    private final String userNotFoundMessage;

    @Override
    @Transactional
    public void sendOtp(String email, MailType type) {
        var user = userRepository.getUserByUsername(EmailUtil.getUsernameFromEmail(email));
        if (user == null) {
            throw new BusinessException(HttpStatus.NOT_FOUND.value(), emailNotFoundMessage, HttpStatus.NOT_FOUND);
        }

        var otpCode = OtpUtil.generateOtp();
        otpRepository.markUsedByEmailAndType(email, type);
        var otp = Otp.builder()
                .code(otpCode)
                .type(type)
                .email(email)
                .expiredAt(Instant.now().plus(AuthConstant.EXPIRED_AT_PLUS, ChronoUnit.MINUTES))
                .isUsed(false)
                .build();
        otpRepository.saveOtp(otp);

        var otpMail = OtpMailDTO.builder()
                .to(email)
                .subject(type == MailType.REGISTER
                        ? "Edufy - OTP for Registration"
                        : "Edufy - OTP for Password Reset")
                .otpCode(otpCode)
                .mailType(type)
                .build();
        emailKafkaProducerRepository.sendOtp(otpMail);
    }

    @Override
    @Transactional
    public void verifyOtp(Otp otp) {
        var otpDomain = otpRepository.findValidOtp(otp)
                .orElseThrow(() -> new BusinessException(
                        HttpStatus.BAD_REQUEST.value(),
                        "OTP không hợp lệ hoặc đã hết hạn",
                        HttpStatus.BAD_REQUEST
                ));
        if (otpDomain.getExpiredAt().isBefore(Instant.now())) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    "OTP đã hết hạn",
                    HttpStatus.BAD_REQUEST
            );
        }
        if (otpDomain.isUsed()) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    "OTP đã được sử dụng",
                    HttpStatus.BAD_REQUEST
            );
        }
        otpDomain.setUsed(true);
        otpRepository.saveOtp(otpDomain);

        if (otp.getType() == MailType.REGISTER) {
            var user = userRepository.getUserByUsername(EmailUtil.getUsernameFromEmail(otp.getEmail()));
            if (user == null) {
                throw new BusinessException(HttpStatus.NOT_FOUND.value(), userNotFoundMessage, HttpStatus.NOT_FOUND);
            }

            verificationSetter.accept(user);
            userRepository.save(user);
            authRepository.markEmailVerified(accountIdExtractor.apply(user));
        }
    }
}
