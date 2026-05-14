package com.vn.edufy.business.domain.event;

import com.vn.edufy.business.domain.admin.AdminStatusChange;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class StudentStatusChangedEvent {
    private final String studentId;
    private final AdminStatusChange statusChange;
}
