package com.vn.edufy.infrastructure.email;

import com.vn.edufy.business.domain.Student;
import com.vn.edufy.business.domain.Tutor;
import com.vn.edufy.business.domain.event.StudentProfileUpdatedEvent;
import com.vn.edufy.business.domain.event.StudentStatusChangedEvent;
import com.vn.edufy.business.domain.event.TutorProfileUpdatedEvent;
import com.vn.edufy.business.domain.event.TutorStatusChangedEvent;
import com.vn.edufy.business.port.NotificationEmailPort;
import com.vn.edufy.business.repository.UserRepository;
import com.vn.edufy.common.dto.AdminNotificationMailDTO;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

import java.util.Optional;

@Component
@RequiredArgsConstructor
@Slf4j
public class NotificationEmailAdapter implements NotificationEmailPort {

    private static final String ADMIN_NOTIFICATION_TOPIC = "mail.admin-notification";

    private final KafkaTemplate<String, Object> kafkaTemplate;
    private final UserRepository<Tutor> tutorUserRepository;
    private final UserRepository<Student> studentUserRepository;

    @Override
    public void sendStatusChangeEmail(TutorStatusChangedEvent event) {
        try {
            tutorUserRepository.getUserById(event.getTutorId()).ifPresentOrElse(
                    tutor -> sendMail(
                            tutor.getEmail(),
                            "[Edufy] Trạng thái tài khoản gia sư đã thay đổi",
                            AdminNotificationTemplateBuilder.buildStatusChangeBody(
                                    "Gia sư",
                                    resolveDisplayName(tutor.getFirstName(), tutor.getLastName(), tutor.getUsername()),
                                    event.getStatusChange())
                    ),
                    () -> log.warn("Tutor not found for status change event {}", event.getTutorId())
            );
        } catch (Exception ex) {
            log.error("Failed to send tutor status change email", ex);
        }
    }

    @Override
    public void sendStatusChangeEmail(StudentStatusChangedEvent event) {
        try {
            studentUserRepository.getUserById(event.getStudentId()).ifPresentOrElse(
                    student -> sendMail(
                            student.getEmail(),
                            "[Edufy] Trạng thái tài khoản học viên đã thay đổi",
                            AdminNotificationTemplateBuilder.buildStatusChangeBody(
                                    "Học viên",
                                    resolveDisplayName(student.getFirstName(), student.getLastName(), student.getUsername()),
                                    event.getStatusChange())
                    ),
                    () -> log.warn("Student not found for status change event {}", event.getStudentId())
            );
        } catch (Exception ex) {
            log.error("Failed to send student status change email", ex);
        }
    }

    @Override
    public void sendProfileUpdateEmail(TutorProfileUpdatedEvent event) {
        try {
            tutorUserRepository.getUserById(event.getTutorId()).ifPresentOrElse(
                    tutor -> sendMail(
                            tutor.getEmail(),
                            "[Edufy] Hồ sơ gia sư đã được cập nhật",
                            AdminNotificationTemplateBuilder.buildProfileUpdateBody(
                                    "Gia sư",
                                    resolveDisplayName(tutor.getFirstName(), tutor.getLastName(), tutor.getUsername()),
                                    event.getProfileUpdate())
                    ),
                    () -> log.warn("Tutor not found for profile update event {}", event.getTutorId())
            );
        } catch (Exception ex) {
            log.error("Failed to send tutor profile update email", ex);
        }
    }

    @Override
    public void sendProfileUpdateEmail(StudentProfileUpdatedEvent event) {
        try {
            studentUserRepository.getUserById(event.getStudentId()).ifPresentOrElse(
                    student -> sendMail(
                            student.getEmail(),
                            "[Edufy] Hồ sơ học viên đã được cập nhật",
                            AdminNotificationTemplateBuilder.buildProfileUpdateBody(
                                    "Học viên",
                                    resolveDisplayName(student.getFirstName(), student.getLastName(), student.getUsername()),
                                    event.getProfileUpdate())
                    ),
                    () -> log.warn("Student not found for profile update event {}", event.getStudentId())
            );
        } catch (Exception ex) {
            log.error("Failed to send student profile update email", ex);
        }
    }

    @Override
    public void sendMail(String to, String subject, String body) {
        if (to == null || to.isBlank()) {
            log.warn("Skip sending admin notification email due to missing recipient. Subject: {}", subject);
            return;
        }
        try {
            AdminNotificationMailDTO mail = AdminNotificationMailDTO.builder()
                    .to(to)
                    .subject(subject)
                    .body(body)
                    .build();
            kafkaTemplate.send(ADMIN_NOTIFICATION_TOPIC, to, mail);
        } catch (Exception ex) {
            log.error("Failed to publish admin notification email to topic {}", ADMIN_NOTIFICATION_TOPIC, ex);
        }
    }

    private String resolveDisplayName(String firstName, String lastName, String fallback) {
        String name = (Optional.ofNullable(firstName).orElse("") + " " + Optional.ofNullable(lastName).orElse(" ")).trim();
        if (!name.isBlank()) {
            return name;
        }
        return fallback != null ? fallback : "Người dùng";
    }
}
