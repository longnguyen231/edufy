package com.vn.edufy.business.service;

import com.vn.edufy.business.dto.notification.NotificationDTO;
import com.vn.edufy.business.dto.notification.NotificationSearchDTO;
import org.springframework.data.domain.Page;

import java.util.Set;

public interface NotificationService {
    void sendToUser(NotificationDTO notification);
    void sendBroadcast(NotificationDTO notification);
    Page<NotificationDTO> findNotificationByUser(NotificationSearchDTO notificationSearchDTO);
    void markRead(String id);
    void markReadAll(Set<String> ids);
    void deleteNotificationById(String id);
    void generateMonthlySalaryNotifications();
    void generateWeeklyWelcomeNotifications();
}
