package com.vn.edufy.business.service.impl;

import com.vn.common_core.exception.BusinessException;
import com.vn.edufy.business.domain.Tutor;
import com.vn.edufy.business.dto.auth.ChangePasswordDTO;
import com.vn.edufy.business.dto.auth.CredentialDTO;
import com.vn.edufy.business.dto.auth.RegisterDTO;
import com.vn.edufy.business.dto.auth.ResetPasswordDTO;
import com.vn.edufy.business.repository.ContractRepository;
import com.vn.edufy.business.repository.AuthRepository;
import com.vn.edufy.business.repository.UserRepository;
import com.vn.edufy.business.service.AuthStrategyService;
import com.vn.edufy.common.constant.DateTimeConstant;
import com.vn.edufy.common.enums.role.Role;
import com.vn.edufy.common.enums.tutor.Status;
import com.vn.edufy.common.util.EmailUtil;
import com.vn.edufy.common.util.UserUtil;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Slf4j
@Service
@RequiredArgsConstructor
public class TutorAuthServiceImpl implements AuthStrategyService {
    private final UserRepository<Tutor> tutorRepository;
    private final AuthRepository authRepository;
    private final TutorImporterComponent tutorImporterComponent;
    private final ContractRepository contractRepository;


    @Override
    @Transactional
    public void registerUser(RegisterDTO registerDto) {
        String email = registerDto.getEmail();
        String username = EmailUtil.getUsernameFromEmail(email);
        var existingTutor = tutorRepository.getUserByUsername(username);
        if (existingTutor == null) {
            throw new BusinessException(HttpStatus.NOT_FOUND.value(),
                    "Gia sư chưa được duyệt CV, vui lòng liên hệ hỗ trợ.",
                    HttpStatus.NOT_FOUND);
        }
        if (existingTutor.getAccountId() != null && !existingTutor.getAccountId().isBlank()) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    "Tài khoản gia sư đã được tạo. Vui lòng đăng nhập hoặc đặt lại mật khẩu.",
                    HttpStatus.BAD_REQUEST
            );
        }
        if (existingTutor.getStatus() != null && existingTutor.getStatus() != Status.ACTIVE) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    "Tài khoản gia sư không ở trạng thái hoạt động. Vui lòng liên hệ hỗ trợ.",
                    HttpStatus.BAD_REQUEST
            );
        }
        boolean hasValidContract = contractRepository.existsEffectiveContractForTutor(
                existingTutor.getId(), LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID));
        if (!hasValidContract) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    "Gia sư chưa ký hợp đồng hợp lệ hoặc hợp đồng đã hết hạn. Vui lòng ký lại trước khi đăng ký.",
                    HttpStatus.BAD_REQUEST
            );
        }
        RegisterDTO registerPayload = RegisterDTO.builder()
                .email(existingTutor.getEmail())
                .password(registerDto.getPassword())
                .firstName(existingTutor.getFirstName())
                .lastName(existingTutor.getLastName())
                .phone(existingTutor.getPhoneNumber())
                .dateOfBirth(existingTutor.getDateOfBirth())
                .build();
        String accountId = authRepository.registerUser(registerPayload, true);
        existingTutor.setAccountId(accountId);
        existingTutor.setUsername(username);
        existingTutor.setVerified(true);
        tutorRepository.save(existingTutor);
        authRepository.assignRealmRoleToUser(accountId, Role.MANAGE_USERS.getRoleName());
        authRepository.assignClientRoleToUser(accountId, Role.TUTOR.getRoleName());
        tutorImporterComponent.insert(existingTutor);
    }


    @Override
    public void resetPassword(ResetPasswordDTO resetPasswordDTO) {
        var user = tutorRepository.getUserByUsername(EmailUtil
                .getUsernameFromEmail(resetPasswordDTO.getEmail()));
        if (user == null) {
            throw new BusinessException(HttpStatus.NOT_FOUND.value(), "Tutor not found",
                    HttpStatus.NOT_FOUND);
        }
        authRepository.resetPassword(user.getAccountId(), resetPasswordDTO.getPassword());
    }

    @Override
    public void changePassword(ChangePasswordDTO request) {
        String tutorAccountId = UserUtil.getCurrentUserId();
        var tutor = tutorRepository.getUserByAccountId(tutorAccountId);
        if (tutor != null) {
            var token = authRepository.getToken(CredentialDTO.builder()
                    .username(tutor.getUsername())
                    .password(request.getOldPassword())
                    .build());
            if (token != null) {
                authRepository.resetPassword(tutorAccountId, request.getNewPassword());
            }
        }
    }
}
