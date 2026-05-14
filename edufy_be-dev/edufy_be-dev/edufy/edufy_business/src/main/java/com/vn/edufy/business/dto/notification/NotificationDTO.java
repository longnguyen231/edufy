package com.vn.edufy.business.dto.notification;

import lombok.*;

import java.time.Instant;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class NotificationDTO {
    private String id;
    private String avatarSender;
    private String usernameSender;
    private String receiverUsername;
    private String receiverEmail;
    private String title;
    private String message;
    private boolean isRead;
    private String url;
    private Instant createdAt;
    private boolean isSendMail;
}
