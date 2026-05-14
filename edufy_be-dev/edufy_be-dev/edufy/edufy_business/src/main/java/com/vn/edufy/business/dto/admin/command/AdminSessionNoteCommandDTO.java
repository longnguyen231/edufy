package com.vn.edufy.business.dto.admin.command;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AdminSessionNoteCommandDTO {
    private String sessionId;
    private String content;
    private String createdBy;
}
