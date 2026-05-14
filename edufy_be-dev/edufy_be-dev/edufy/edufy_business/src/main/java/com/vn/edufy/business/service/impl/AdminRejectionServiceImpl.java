package com.vn.edufy.business.service.impl;

import com.vn.common_core.exception.BusinessException;
import com.vn.edufy.business.domain.TutorApplication;
import com.vn.edufy.business.repository.TutorApplicationAdminRepository;
import com.vn.edufy.business.service.AdminRejectionService;
import com.vn.edufy.business.service.EmailService;
import com.vn.edufy.common.dto.RejectionMailDTO;
import com.vn.edufy.common.enums.tutor.ApplicationStatus;
import com.vn.edufy.common.constant.DateTimeConstant;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.LocalDateTime;

@Service
public class AdminRejectionServiceImpl implements AdminRejectionService {

    private final TutorApplicationAdminRepository applicationRepo;
    private final EmailService emailService;

    public AdminRejectionServiceImpl(
            TutorApplicationAdminRepository applicationRepo,
            EmailService emailService
    ) {
        this.applicationRepo = applicationRepo;
        this.emailService = emailService;
    }

    @Override
    public void reject(String applicationId, String reason) {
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

        app.setStatus(ApplicationStatus.REJECTED);
        app.setLastRejectedAt(LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID));
        app.setRejectedCount(app.getRejectedCount() + 1);
        applicationRepo.updateStatusToRejected(app);

        emailService.sendRejection(
                RejectionMailDTO.builder()
                        .to(app.getEmail())
                        .fullName(app.getLastName() + " " + app.getFirstName())
                        .reason(reason)
                        .build()
        );
    }
}
