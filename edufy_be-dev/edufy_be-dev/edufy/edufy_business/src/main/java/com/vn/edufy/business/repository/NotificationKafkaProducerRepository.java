package com.vn.edufy.business.repository;

import com.vn.edufy.business.dto.notification.NotificationDTO;



public interface NotificationKafkaProducerRepository {
    void sendNotification(NotificationDTO notificationDTO);
}
