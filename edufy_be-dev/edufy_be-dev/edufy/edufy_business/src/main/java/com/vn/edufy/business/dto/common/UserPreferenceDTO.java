package com.vn.edufy.business.dto.common;

import com.vn.edufy.business.dto.subject.SubjectDTO;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.util.List;

@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserPreferenceDTO {
    private List<SubjectDTO> subjects;
}
