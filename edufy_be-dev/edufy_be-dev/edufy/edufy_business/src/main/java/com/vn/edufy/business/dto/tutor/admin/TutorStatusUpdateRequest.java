package com.vn.edufy.business.dto.tutor.admin;

import com.vn.edufy.common.enums.tutor.Status;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

import java.time.Instant;

@Getter
@Setter
public class TutorStatusUpdateRequest {
    @NotNull
    private Status status;
    private Instant bannedUntil;
    private String reason;
    private String changedBy;
    private Instant changedAt;
}
