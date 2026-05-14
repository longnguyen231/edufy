package com.vn.edufy.business.domain.event;

import com.vn.edufy.business.domain.admin.AdminProfileUpdate;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class TutorProfileUpdatedEvent {
    private final String tutorId;
    private final AdminProfileUpdate profileUpdate;
}
