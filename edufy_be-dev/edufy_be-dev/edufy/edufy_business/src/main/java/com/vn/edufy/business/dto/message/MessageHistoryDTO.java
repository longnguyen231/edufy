package com.vn.edufy.business.dto.message;

import lombok.Builder;
import lombok.Getter;
import lombok.Setter;

import java.time.Instant;
import java.util.List;

@Getter
@Setter
@Builder
public class MessageHistoryDTO {
    private String id;
    private String senderUsername;
    private String receiverUsername;
    private String message;
    private Instant createdAt;
    private boolean isDeleted;
    private List<String> attachments;
}
