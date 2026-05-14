package com.vn.edufy.business.domain.event;

import com.vn.edufy.business.domain.admin.AdminProfileUpdate;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class StudentProfileUpdatedEvent {
    private final String studentId;
    private final AdminProfileUpdate profileUpdate;
}
