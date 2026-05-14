package com.vn.edufy.infrastructure.entity;

import com.vn.common_core.entity.BaseEntity;
import com.vn.edufy.common.enums.notification.EntityType;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(name = "notifications")
public class NotificationSql extends BaseEntity {
    @Column(name = "sender_id")
    private String senderId;
    @Column(name = "sender_role")
    private String senderRole;
    @Column(name = "receiver_id")
    private String receiverId;
    @Column(name = "title")
    private String title;
    @Column(name = "message")
    private String message;
    @Column(name = "entity_id")
    private String entityId;
    @Enumerated(EnumType.STRING)
    @Column(name = "entity_type")
    private EntityType entityType;
    @Column(name = "is_read")
    private boolean isRead;
    @Column(name = "url")
    private String url;
}
