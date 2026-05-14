package com.vn.edufy.business.service.impl;

import com.vn.common_core.exception.BusinessException;
import com.vn.edufy.business.domain.Attachment;
import com.vn.edufy.business.domain.TutorApplication;
import com.vn.edufy.business.repository.AttachmentRepository;
import com.vn.edufy.business.repository.SubjectRepository;
import com.vn.edufy.business.repository.TutorApplicationRepository;
import com.vn.edufy.business.service.TutorApplicationService;
import com.vn.edufy.common.enums.attachment.EntityType;
import com.vn.edufy.common.enums.tutor.ApplicationStatus;
import com.vn.edufy.common.constant.DateTimeConstant;
import com.vn.edufy.common.util.EmailUtil;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class TutorApplicationServiceImpl implements TutorApplicationService {

    private final TutorApplicationRepository repository;
    private final SubjectRepository subjectRepository;
    private final AttachmentRepository attachmentRepository;

    @Override
    @Transactional
    public TutorApplication apply(TutorApplication application) {
        application.setEmail(normalizeEmail(application.getEmail()));
        application.setPhone(normalizePhone(application.getPhone()));
        var now = LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID);
        var username = EmailUtil.getUsernameFromEmail(application.getEmail());
        var lastByEmail = repository.findRejectedByUsername(username);
        if (lastByEmail.isPresent()) {
            handleExistingApplication(lastByEmail.get(), application, now);
        } else {
            repository.findRejectedByPhone(application.getPhone())
                    .ifPresent(last -> handleExistingApplication(last, application, now));
        }
        var subjectIds = application.getSubjectIds();
        if (subjectIds != null && !subjectIds.isEmpty()) {
            subjectIds.forEach(subjectId -> {
                subjectRepository.findById(subjectId).orElseThrow(() -> new BusinessException(
                        HttpStatus.BAD_REQUEST.value(),
                        "Môn học với ID " + subjectId + " không tồn tại.",
                        HttpStatus.BAD_REQUEST
                ));
            });
        }
        application.setStatus(ApplicationStatus.PENDING);
        TutorApplication tutorApplication = repository.save(application);
        var certificates = application.getCertificates();
        if (certificates != null && !certificates.isEmpty()) {
            List<Attachment> attachments = new ArrayList<>();
            certificates.forEach(certificate -> {
                Attachment attachment = Attachment.builder()
                        .url(certificate)
                        .entityId(tutorApplication.getId())
                        .entityType(EntityType.TUTOR_APPLICATION)
                        .build();
                attachments.add(attachment);
            });
            attachmentRepository.saveAll(attachments);
        }
        return application;
    }

    private void handleExistingApplication(TutorApplication last, TutorApplication application, LocalDateTime now) {
        last.validateBeforeSubmit(now);
        // Nếu hồ sơ cũ đã đủ điều kiện nộp lại, cập nhật trên bản ghi cũ để không vi phạm unique
        application.setId(last.getId());
        application.setRejectedCount(last.getRejectedCount());
        application.setLastRejectedAt(last.getLastRejectedAt());
    }

    private void handleExistingNonRejected(TutorApplication last, LocalDateTime now) {
        if (last.getSubmittedAt() != null && last.getSubmittedAt().plusMinutes(1).isAfter(now)) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    "Bạn vừa nộp hồ sơ. Vui lòng thử lại sau 1 phút.",
                    HttpStatus.BAD_REQUEST
            );
        }
        throw new BusinessException(
                HttpStatus.BAD_REQUEST.value(),
                "Hồ sơ của bạn đang được xử lý. Vui lòng chờ kết quả.",
                HttpStatus.BAD_REQUEST
        );
    }

    private String normalizeEmail(String email) {
        return email == null ? null : email.trim().toLowerCase();
    }

    private String normalizePhone(String phone) {
        return phone == null ? null : phone.trim();
    }
}
