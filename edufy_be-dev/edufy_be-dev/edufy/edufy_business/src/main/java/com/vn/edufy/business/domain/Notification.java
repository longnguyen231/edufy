package com.vn.edufy.business.domain;

import com.vn.common_core.model.BaseModel;
import com.vn.edufy.common.enums.notification.EntityType;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.experimental.SuperBuilder;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@SuperBuilder
public class Notification extends BaseModel {
    private String senderId;
    private String senderRole;
    private String receiverId;
    private String title;
    private String message;
    private String entityId;
    private EntityType entityType;
    private boolean isRead;
    private String url;
}
