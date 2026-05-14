package com.vn.edufy.business.service.impl;

import com.vn.common_core.exception.BusinessException;
import com.vn.edufy.business.config.TutorContractProperties;
import com.vn.edufy.business.domain.Tutor;
import com.vn.edufy.business.domain.TutorApplication;
import com.vn.edufy.business.repository.TutorAdminRepository;
import com.vn.edufy.business.repository.TutorApplicationAdminRepository;
import com.vn.edufy.business.repository.TutorSubjectRepository;
import com.vn.edufy.business.service.AdminApprovalService;
import com.vn.edufy.business.service.EmailService;
import com.vn.edufy.common.dto.ApprovalMailDTO;
import com.vn.edufy.common.constant.DateTimeConstant;
import com.vn.edufy.common.enums.tutor.ApplicationStatus;
import com.vn.edufy.common.enums.tutor.Status;
import com.vn.edufy.common.util.EmailUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.util.UriComponentsBuilder;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AdminApprovalServiceImpl implements AdminApprovalService {

    private final TutorApplicationAdminRepository applicationRepo;
    private final TutorAdminRepository tutorRepo;
    private final EmailService emailService;
    private final TutorContractProperties tutorContractProperties;
    private final TutorSubjectRepository tutorSubjectRepository;

    @Value("${edufy.contract.template-id:}")
    private String defaultContractTemplateId;

    @Value("${edufy.api.url:http://localhost:8085}")
    private String apiBaseUrl;

    private Tutor buildTutorFromApplication(TutorApplication app) {
        var tutor = Tutor.builder()
                .username(EmailUtil.getUsernameFromEmail(app.getEmail()))
                .email(app.getEmail())
                .firstName(app.getFirstName())
                .lastName(app.getLastName())
                .phoneNumber(app.getPhone())
                .address(app.getAddress())
                .gender(app.getGender() != null && app.getGender().equalsIgnoreCase("MALE") ? 1 : 0)
                .status(Status.ACTIVE)
                .build();

        if (app.getDateOfBirth() != null) {
            tutor.setDateOfBirth(app.getDateOfBirth().atStartOfDay(DateTimeConstant.VIETNAM_ZONE_ID).toInstant());
        }
        return tutor;
    }

    private String buildSignStarterLink(String tutorId, String email) {
        String base = org.springframework.util.StringUtils.hasText(apiBaseUrl) ? apiBaseUrl : "http://localhost:8085";
        return UriComponentsBuilder.fromHttpUrl(base)
                .path("/v1/tutor/subscription/")
                .path(tutorId)
                .path("/contract-sign")
                .queryParam("email", email != null ? email : "")
                .toUriString();
    }

    @Override
    public void approve(String applicationId) {
        TutorApplication app = applicationRepo.findById(applicationId)
                .orElseThrow(() -> new BusinessException(
                        HttpStatus.NOT_FOUND.value(),
                        "Không tìm thấy hồ sơ ứng tuyển.",
                        HttpStatus.NOT_FOUND
                ));

        if (app.getStatus() != ApplicationStatus.PENDING) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    "Hồ sơ này không ở trạng thái chờ duyệt.",
                    HttpStatus.BAD_REQUEST
            );
        }

        app.setStatus(ApplicationStatus.APPROVED);

        String tutorId;
        var existingTutorOpt = tutorRepo.findByEmail(app.getEmail());
        if (existingTutorOpt.isPresent() && existingTutorOpt.get().getId() != null && !existingTutorOpt.get().getId().isBlank()) {
            tutorId = existingTutorOpt.get().getId();
        } else {
            Tutor savedTutor = tutorRepo.save(buildTutorFromApplication(app));
            tutorId = savedTutor.getId();
        }

        app.setTutorId(tutorId);
        tutorSubjectRepository.assignSubjectsToTutorFromApplication(tutorId, app);
        applicationRepo.updateStatusToApproved(app);
        applicationRepo.save(app);

        emailService.sendApproval(
                ApprovalMailDTO.builder()
                        .to(app.getEmail())
                        .fullName(app.getLastName() + " " + app.getFirstName())
                        .contractUrl(buildSignStarterLink(tutorId, app.getEmail()))
                        .build()
        );
    }

    private String generateContractCode() {
        var dateStr = LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID).format(DateTimeFormatter.ofPattern("yyyyMMdd"));
        var random = UUID.randomUUID().toString().substring(0, 6).toUpperCase();
        return "HĐGS-" + dateStr + "-" + random;
    }

    private String resolveTemplateIdentifier() {
        if (tutorContractProperties.getTemplateId() != null
                && !tutorContractProperties.getTemplateId().isBlank()) {
            return tutorContractProperties.getTemplateId();
        }
        if (defaultContractTemplateId != null && !defaultContractTemplateId.isBlank()) {
            return defaultContractTemplateId;
        }
        if (tutorContractProperties.getTemplateCode() != null
                && !tutorContractProperties.getTemplateCode().isBlank()) {
            return tutorContractProperties.getTemplateCode();
        }
        throw new BusinessException(
                HttpStatus.INTERNAL_SERVER_ERROR.value(),
                "Thiếu thông tin mẫu hợp đồng mặc định.",
                HttpStatus.INTERNAL_SERVER_ERROR
        );
    }
}
