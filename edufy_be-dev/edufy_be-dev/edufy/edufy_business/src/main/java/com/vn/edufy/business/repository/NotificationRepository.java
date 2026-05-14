package com.vn.edufy.business.repository;

import com.vn.edufy.business.domain.Notification;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;
import java.util.Optional;
import java.util.Set;

public interface NotificationRepository {
    Notification save(Notification notification);
    Page<Notification> findNotificationByUser(String receiverId, Pageable pageable);
    Optional<Notification> findById(String id);
    List<Notification> findNotificationByIds(Set<String> ids);
    List<Notification> saveAll(List<Notification> notifications);
    int deleteNotificationById(String id);
}
