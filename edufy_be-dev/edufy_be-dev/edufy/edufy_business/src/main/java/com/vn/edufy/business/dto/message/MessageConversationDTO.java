package com.vn.edufy.business.dto.message;

import lombok.Builder;
import lombok.Getter;

import java.time.Instant;
import java.util.List;

@Getter
@Builder
public class MessageConversationDTO {
    private final String counterpartUsername;
    private final String firstName;
    private final String lastName;
    private final String avatar;
    private final String message;
    private final Instant createdAt;
    private final List<String> attachments;
    private final String type;
}
