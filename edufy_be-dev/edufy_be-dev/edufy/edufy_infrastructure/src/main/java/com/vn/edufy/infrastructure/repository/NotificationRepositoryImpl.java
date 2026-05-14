package com.vn.edufy.infrastructure.repository;

import com.vn.edufy.business.domain.Notification;
import com.vn.edufy.business.repository.NotificationRepository;
import com.vn.edufy.infrastructure.entity.NotificationSql;
import com.vn.edufy.infrastructure.jpa.NotificationRepositorySql;
import com.vn.edufy.infrastructure.mapper.NotificationSqlMapper;
import com.vn.edufy.infrastructure.specification.NotificationSpecification;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.Set;

@Repository
@RequiredArgsConstructor
@Slf4j
public class NotificationRepositoryImpl implements NotificationRepository {

    private final NotificationRepositorySql notificationRepositorySql;
    private final NotificationSqlMapper notificationSqlMapper;

    @Override
    public Notification save(Notification notification) {
        NotificationSql sqlEntity = notificationSqlMapper.to(notification);
        NotificationSql savedSql = notificationRepositorySql.save(sqlEntity);
        return notificationSqlMapper.from(savedSql);
    }

    @Override
    public List<Notification> saveAll(List<Notification> notifications) {
        List<NotificationSql> sqlList = notifications.stream()
                .map(notificationSqlMapper::to)
                .toList();
        List<NotificationSql> savedEntities = notificationRepositorySql.saveAll(sqlList);
        return savedEntities.stream()
                .map(notificationSqlMapper::from)
                .toList();
    }



    @Override
    public Page<Notification> findNotificationByUser(String receiverId, Pageable pageable) {
        Specification<NotificationSql> spec = NotificationSpecification.forReceiver(receiverId);
        return notificationRepositorySql.findAll(spec, pageable)
                .map(notificationSqlMapper::from);
    }

    @Override
    public Optional<Notification> findById(String id) {
        return notificationRepositorySql.findNotificationById(id)
                .map(notificationSqlMapper::from);
    }

    @Override
    public List<Notification> findNotificationByIds(Set<String> ids) {
        return notificationRepositorySql.findNotificationByIds(ids)
                .stream().map(notificationSqlMapper::from).toList();
    }

    @Override
    public int deleteNotificationById(String id) {
        return notificationRepositorySql.deleteNotificationById(id);
    }
}
