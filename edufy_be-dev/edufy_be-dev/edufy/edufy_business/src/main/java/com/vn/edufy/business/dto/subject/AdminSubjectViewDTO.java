package com.vn.edufy.business.dto.subject;

import com.vn.edufy.business.domain.Subject;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AdminSubjectViewDTO {
    private Subject subject;
    private long tutorCount;
    private long sessionCount;
}
