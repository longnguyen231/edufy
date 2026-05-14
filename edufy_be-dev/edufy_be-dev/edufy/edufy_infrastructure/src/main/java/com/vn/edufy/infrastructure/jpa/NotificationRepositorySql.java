package com.vn.edufy.infrastructure.jpa;

import com.vn.edufy.infrastructure.entity.NotificationSql;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.Set;

public interface NotificationRepositorySql extends JpaRepository<NotificationSql, String>, JpaSpecificationExecutor<NotificationSql> {
    @Query("SELECT n FROM NotificationSql n WHERE n.id = :id AND n.isDeleted = false")
    Optional<NotificationSql> findNotificationById(@Param("id") String id);

    @Query("SELECT n FROM NotificationSql n WHERE n.id IN :ids AND n.isDeleted = false")
    List<NotificationSql> findNotificationByIds(@Param("ids") Set<String> ids);

    @Modifying
    @Query("UPDATE NotificationSql n SET n.isDeleted = true WHERE n.id = :id")
    int deleteNotificationById(@Param("id") String id);
}
