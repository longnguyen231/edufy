package com.vn.edufy.application.dto.response.grade;

import com.vn.edufy.application.dto.response.subject.SubjectResponseDTO;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.List;

@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
public class GradeWithSubjectResponseDTO {
    private String id;
    private String name;
    private List<SubjectResponseDTO> subjects;
}
