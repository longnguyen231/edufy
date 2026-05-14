package com.vn.edufy.business.dto.tutor.admin;

import com.vn.edufy.common.enums.tutor.Status;
import lombok.Builder;
import lombok.Getter;
import lombok.Setter;

import java.time.Instant;

@Getter
@Setter
@Builder
public class TutorStatusUpdateCommand {
    private String tutorId;
    private Status status;
    private Instant bannedUntil;
    private String changedBy;
    private String reason;
    private Instant changedAt;
}
