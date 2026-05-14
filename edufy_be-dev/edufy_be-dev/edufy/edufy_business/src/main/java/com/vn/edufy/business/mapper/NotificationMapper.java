package com.vn.edufy.business.mapper;

import com.vn.edufy.business.domain.Notification;
import com.vn.edufy.business.dto.notification.NotificationDTO;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface NotificationMapper {
    Notification to(NotificationDTO notificationDTO);
}
