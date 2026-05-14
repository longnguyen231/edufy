package com.vn.edufy.application.dto.admin.command;

import jakarta.validation.constraints.NotBlank;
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
    @NotBlank
    private String content;
    private String createdBy;
}
