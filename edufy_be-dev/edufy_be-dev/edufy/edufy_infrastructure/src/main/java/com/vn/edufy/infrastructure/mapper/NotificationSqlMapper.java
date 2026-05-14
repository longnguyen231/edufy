package com.vn.edufy.infrastructure.mapper;

import com.vn.edufy.business.domain.Notification;
import com.vn.edufy.infrastructure.entity.NotificationSql;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface NotificationSqlMapper {
    Notification from(NotificationSql notificationSql);
    NotificationSql to(Notification notification);
}
