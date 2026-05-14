package com.vn.edufy.business.service.impl;

import com.vn.common_core.exception.BusinessException;
import com.vn.edufy.business.domain.Otp;
import com.vn.edufy.business.domain.Student;
import com.vn.edufy.business.dto.auth.ChangePasswordDTO;
import com.vn.edufy.business.dto.auth.CredentialDTO;
import com.vn.edufy.business.dto.auth.RegisterDTO;
import com.vn.edufy.business.dto.auth.ResetPasswordDTO;
import com.vn.edufy.business.mapper.StudentMapper;
import com.vn.edufy.business.repository.AuthRepository;
import com.vn.edufy.business.repository.EmailKafkaProducerRepository;
import com.vn.edufy.business.repository.OtpRepository;
import com.vn.edufy.business.repository.UserRepository;
import com.vn.edufy.business.service.AuthStrategyService;
import com.vn.edufy.common.constant.AuthConstant;
import com.vn.edufy.common.constant.RegexConstant;
import com.vn.edufy.common.dto.OtpMailDTO;
import com.vn.edufy.common.enums.otp.MailType;
import com.vn.edufy.common.enums.role.Role;
import com.vn.edufy.common.util.EmailUtil;
import com.vn.edufy.common.util.OtpUtil;
import com.vn.edufy.common.util.UserUtil;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

@Service
@Slf4j
@RequiredArgsConstructor
public class StudentAuthServiceImpl implements AuthStrategyService {

    private final AuthRepository authRepository;
    private final StudentMapper studentMapper;
    private final UserRepository<Student> studentRepository;
    private final EmailKafkaProducerRepository emailKafkaProducerRepository;
    private final OtpRepository otpRepository;
    private final StudentImporterComponent studentImporterComponent;

    @Override
    @Transactional
    public void registerUser(RegisterDTO registerDto) {
        String email = registerDto.getEmail();
        String username = EmailUtil.getUsernameFromEmail(email);
        MailType mailType = MailType.REGISTER;
        var existingStudent = studentRepository.getUserByUsername(username);
        String firstName = registerDto.getFirstName().trim().replaceAll(RegexConstant.MULTIPLE_SPACES, " ");
        String lastName = registerDto.getLastName().trim().replaceAll(RegexConstant.MULTIPLE_SPACES, " ");
        registerDto.setFirstName(firstName);
        registerDto.setLastName(lastName);
        String accountId = null;
        Student student;
        if (existingStudent != null) {
            existingStudent.updateInfoRegister(registerDto);
            student = studentRepository.save(existingStudent);
        } else {
            accountId = authRepository.registerUser(registerDto);
            student = studentMapper.toStudentByRegister(registerDto);
            student.setAccountId(accountId);
            student.setUsername(username);
            student = studentRepository.save(student);
        }
        otpRepository.markUsedByEmailAndType(email, mailType);
        String otpCode = OtpUtil.generateOtp();
        Otp newOtp = Otp.builder()
                .code(otpCode)
                .type(mailType)
                .email(email)
                .expiredAt(Instant.now().plus(AuthConstant.EXPIRED_AT_PLUS, ChronoUnit.MINUTES))
                .isUsed(false)
                .build();
        otpRepository.saveOtp(newOtp);
        OtpMailDTO otpMail = OtpMailDTO.builder()
                .to(email)
                .subject("Edufy - OTP for Student Registration")
                .otpCode(otpCode)
                .mailType(mailType)
                .build();
        if (accountId != null) {
            authRepository.assignClientRoleToUser(accountId, Role.STUDENT.getRoleName());
            authRepository.assignRealmRoleToUser(accountId, Role.MANAGE_USERS.getRoleName());
        }
        if (student != null) {
            studentImporterComponent.insert(student);
        }
        emailKafkaProducerRepository.sendOtp(otpMail);
    }


    @Override
    public void resetPassword(ResetPasswordDTO resetPasswordDTO) {
        var user = studentRepository.getUserByUsername(EmailUtil
                .getUsernameFromEmail(resetPasswordDTO.getEmail()));
        if (user == null) {
            throw new BusinessException(HttpStatus.NOT_FOUND.value(), "Student not found",
                    HttpStatus.NOT_FOUND);
        }
        authRepository.resetPassword(user.getAccountId(), resetPasswordDTO.getPassword());
    }

    @Override
    public void changePassword(ChangePasswordDTO request) {
        String studentAccountId = UserUtil.getCurrentUserId();
        var student = studentRepository.getUserByAccountId(studentAccountId);
        if (student != null) {
            var token = authRepository.getToken(CredentialDTO.builder()
                    .username(student.getUsername())
                    .password(request.getOldPassword())
                    .build());
            if (token != null) {
                authRepository.resetPassword(studentAccountId, request.getNewPassword());
            }
        }
    }
}
