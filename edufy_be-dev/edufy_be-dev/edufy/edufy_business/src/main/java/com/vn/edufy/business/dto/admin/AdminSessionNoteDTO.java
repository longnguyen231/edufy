package com.vn.edufy.business.dto.admin;

import java.time.LocalDateTime;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AdminSessionNoteDTO {
    private String id;
    private String sessionId;
    private String authorId;
    private String authorName;
    private String content;
    private LocalDateTime createdDate;
}
