package com.vn.edufy.business.dto.message;

import lombok.*;

import java.time.Instant;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class MessageDTO {
    private String id;
    private String from;
    private String to;
    private String text;
    private Instant createdAt;
    private boolean isDeleted;
    private List<String> attachments;
}
