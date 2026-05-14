package com.vn.edufy.business.service.impl;

import com.vn.common_core.exception.BusinessException;
import com.vn.edufy.business.domain.*;
import com.vn.edufy.business.dto.notification.NotificationDTO;
import com.vn.edufy.business.dto.notification.NotificationSearchDTO;
import com.vn.edufy.business.repository.*;
import com.vn.edufy.business.service.NotificationService;
import com.vn.edufy.common.constant.NotificationConstant;
import com.vn.edufy.common.enums.notification.EntityType;
import com.vn.edufy.common.enums.role.Role;
import com.vn.edufy.common.enums.tutor.Status;
import com.vn.edufy.common.util.UserUtil;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.*;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class NotificationServiceImpl implements NotificationService {

    private final SimpMessagingTemplate messagingTemplate;
    private final StudentRepository studentRepository;
    private final TutorRepository tutorRepository;
    private final AdminRepository adminRepository;
    private final NotificationRepository notificationRepository;
    private final NotificationKafkaProducerRepository notificationKafkaProducerRepository;

    @Override
    public void sendToUser(NotificationDTO notification) {
        messagingTemplate.convertAndSendToUser(notification.getReceiverUsername(), "/queue/notifications", notification);
    }

    @Override
    public void sendBroadcast(NotificationDTO notification) {
        messagingTemplate.convertAndSend("/topic/notifications", notification);
    }

    @Override
    public Page<NotificationDTO> findNotificationByUser(NotificationSearchDTO notificationSearchDTO) {
        String receiverId = UserUtil.getCurrentUserId();
        Pageable pageable = notificationSearchDTO.toPageable();
        Page<Notification> notifications =
                notificationRepository.findNotificationByUser(receiverId, pageable);
        if (notifications.isEmpty()) {
            return Page.empty(pageable);
        }
        Set<String> studentIds = new HashSet<>();
        Set<String> tutorIds = new HashSet<>();
        Set<String> adminIds = new HashSet<>();
        notifications.forEach(n -> {
            Role role = Role.from(n.getSenderRole());
            if (role == Role.STUDENT) {
                studentIds.add(n.getSenderId());
            } else if (role == Role.TUTOR) {
                tutorIds.add(n.getSenderId());
            } else if (role == Role.ADMIN) {
                adminIds.add(n.getSenderId());
            }
        });
        Map<String, Student> studentMap = studentIds.isEmpty()
                ? Map.of()
                : studentRepository.getStudentByIds(studentIds)
                .stream().collect(Collectors.toMap(Student::getId, s -> s));

        Map<String, Tutor> tutorMap = tutorIds.isEmpty()
                ? Map.of()
                : tutorRepository.getTutorByIds(tutorIds)
                .stream().collect(Collectors.toMap(Tutor::getId, t -> t));

        Map<String, Admin> adminMap = adminIds.isEmpty()
                ? Map.of()
                : adminRepository.getAdminSqlByIds(adminIds)
                .stream().collect(Collectors.toMap(Admin::getId, a -> a));
        return notifications.map(entity -> {
            String avatar;
            String username;
            Role role = Role.from(entity.getSenderRole());
            switch (role) {
                case STUDENT -> {
                    Student stu = studentMap.get(entity.getSenderId());
                    avatar = stu.getAvatar();
                    username = stu.getUsername();
                }
                case TUTOR -> {
                    Tutor tutor = tutorMap.get(entity.getSenderId());
                    avatar = tutor.getAvatar();
                    username = tutor.getUsername();
                }
                case ADMIN -> {
                    Admin admin = adminMap.get(entity.getSenderId());
                    avatar = admin.getAvatar();
                    username = admin.getUsername();
                }
                default -> {
                    avatar = null;
                    username = "Hệ thống";
                }
            }
            return NotificationDTO.builder()
                    .id(entity.getId())
                    .avatarSender(avatar)
                    .usernameSender(username)
                    .title(entity.getTitle())
                    .message(entity.getMessage())
                    .isRead(entity.isRead())
                    .url(entity.getUrl())
                    .createdAt(entity.getCreatedDate())
                    .build();
        });
    }

    @Override
    public void markRead(String id) {
        Notification notification = notificationRepository.findById(id).orElseThrow(() -> new BusinessException(
                HttpStatus.NOT_FOUND.value(),
                "Không tìm thấy thông báo",
                HttpStatus.NOT_FOUND
        ));
        if (notification.isRead()) {
            return;
        }
        notification.setRead(true);
        notificationRepository.save(notification);
    }

    @Override
    public void markReadAll(Set<String> ids) {
        List<Notification> notifications =
                notificationRepository.findNotificationByIds(ids);
        notifications.stream()
                .filter(n -> !n.isRead())
                .forEach(n -> n.setRead(true));
        notificationRepository.saveAll(notifications);
    }

    @Override
    @Transactional
    public void deleteNotificationById(String id) {
        int updated = notificationRepository.deleteNotificationById(id);
        if (updated == 0) {
            throw new BusinessException(
                    HttpStatus.NOT_FOUND.value(),
                    "Không tìm thấy thông báo để xóa",
                    HttpStatus.NOT_FOUND
            );
        }
    }

    @Override
    public void generateWeeklyWelcomeNotifications() {
        int page = 0;
        int batchSize = NotificationConstant.BATCH_SIZE;
        while (true) {
            Page<Tutor> tutorPage = tutorRepository.findAllTutorsByStatus(Status.ACTIVE,
                    PageRequest.of(page, batchSize)
            );
            if (!tutorPage.hasContent()) break;
            List<Tutor> tutors = tutorPage.getContent();
            List<Notification> notifications = tutors.stream()
                    .map(tutor -> Notification.builder()
                            .senderId("SYSTEM")
                            .senderRole("SYSTEM")
                            .receiverId(tutor.getAccountId())
                            .title("Chào buổi sáng đầu tuần 🌤")
                            .message("Chúc bạn một tuần mới làm việc hiệu quả, nhiều năng lượng và nhiều học sinh nhé!")
                            .entityId(tutor.getId())
                            .entityType(EntityType.SYSTEM_MESSAGE)
                            .isRead(false)
                            .url("/tutor/sessions")
                            .build()
                    )
                    .collect(Collectors.toList());
            notificationRepository.saveAll(notifications);
            List<NotificationDTO> result = tutors.stream()
                    .map(tutor -> NotificationDTO.builder()
                            .usernameSender("Hệ thống")
                            .avatarSender(null)
                            .receiverUsername(tutor.getUsername())
                            .receiverEmail(tutor.getEmail())
                            .title("Chào buổi sáng đầu tuần 🌤")
                            .message("Chúc bạn một tuần mới làm việc hiệu quả, nhiều năng lượng và nhiều học sinh nhé!")
                            .url("/tutor/sessions")
                            .isRead(false)
                            .build()
                    )
                    .toList();
            result.forEach(notificationKafkaProducerRepository::sendNotification);
            page++;
        }
    }
    @Override
    public void generateMonthlySalaryNotifications() {
        int page = 0;
        int batchSize = NotificationConstant.BATCH_SIZE;
        ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
        LocalDate now = LocalDate.now(VN_ZONE);
        LocalDate startOfMonth = now.withDayOfMonth(1);
        LocalDate endOfMonth = now.withDayOfMonth(now.lengthOfMonth());
        while (true) {
            Page<Tutor> tutorPage = tutorRepository.findTutorsWithCompletedSessionsInMonth(
                    startOfMonth,
                    endOfMonth,
                    PageRequest.of(page, batchSize)
            );
            if (!tutorPage.hasContent()) break;
            List<Tutor> tutors = tutorPage.getContent();
            List<Notification> notifications = tutors.stream()
                    .map(tutor -> Notification.builder()
                            .senderId("SYSTEM")
                            .senderRole("SYSTEM")
                            .receiverId(tutor.getAccountId())
                            .title("Yêu cầu tạo đề nghị nhận lương tháng này")
                            .message("Bạn có buổi học đã hoàn thành trong tháng này. Vui lòng tạo yêu cầu nhận lương.")
                            .entityId(tutor.getId())
                            .entityType(EntityType.SALARY_REQUEST)
                            .isRead(false)
                            .url("/tutor/payroll/request")
                            .build()
                    )
                    .collect(Collectors.toList());
                    notificationRepository.saveAll(notifications);
            List<NotificationDTO> result = tutors.stream()
                    .map(tutor -> NotificationDTO.builder()
                            .usernameSender("Hệ thống")
                            .avatarSender("system.png")
                            .receiverUsername(tutor.getUsername())
                            .receiverEmail(tutor.getEmail())
                            .title("Yêu cầu tạo đề nghị nhận lương tháng này")
                            .message("Bạn có buổi học đã hoàn thành trong tháng này. Vui lòng tạo yêu cầu nhận lương.")
                            .url("/tutor/payroll/request")
                            .isRead(false)
                            .build()
                    )
                    .toList();
            result.forEach(notificationKafkaProducerRepository::sendNotification);
            page++;
        }
    }
}
