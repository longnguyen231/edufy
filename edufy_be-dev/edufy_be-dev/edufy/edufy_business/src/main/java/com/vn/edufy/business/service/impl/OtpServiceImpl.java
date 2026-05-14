package com.vn.edufy.business.service.impl;

import com.vn.edufy.business.domain.Student;
import com.vn.edufy.business.domain.Tutor;
import com.vn.edufy.business.repository.AuthRepository;
import com.vn.edufy.business.repository.EmailKafkaProducerRepository;
import com.vn.edufy.business.repository.OtpRepository;
import com.vn.edufy.business.repository.UserRepository;
import com.vn.edufy.business.service.OtpService;
import org.springframework.context.annotation.Bean;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;


@Service
@RequiredArgsConstructor
@Slf4j
public class OtpServiceImpl{


    @Bean("studentOtpServiceImpl")
    public OtpService studentOtpService(
            EmailKafkaProducerRepository emailKafkaProducerRepository,
            OtpRepository otpRepository,
            UserRepository<Student> studentRepository,
            AuthRepository authRepository
    ) {
        return new GenericOtpServiceImpl<>(
                emailKafkaProducerRepository,
                otpRepository,
                studentRepository,
                authRepository,
                student -> student.setVerified(true),
                Student::getAccountId,
                "Không tìm thấy Email",
                "Không tìm thấy tài khoản người dùng"
        );
    }

    @Bean("tutorOtpServiceImpl")
    public OtpService tutorOtpService(
            EmailKafkaProducerRepository emailKafkaProducerRepository,
            OtpRepository otpRepository,
            UserRepository<Tutor> tutorRepository,
            AuthRepository authRepository
    ) {
        return new GenericOtpServiceImpl<>(
                emailKafkaProducerRepository,
                otpRepository,
                tutorRepository,
                authRepository,
                tutor -> tutor.setVerified(true),
                Tutor::getAccountId,
                "Không tìm thấy Email",
                "Tutor not found"
        );
    }
}