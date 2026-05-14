package com.vn.edufy.business.dto.tutor;

import com.vn.edufy.business.domain.Attachment;
import com.vn.edufy.business.dto.subject.SubjectDTO;
import lombok.Builder;
import lombok.Getter;
import lombok.Setter;

import java.util.List;

@Getter
@Setter
@Builder
public class TutorSubjectDTO {
    private String id;
    private String firstName;
    private String lastName;
    private String avatar;
    private String description;
    private String username;
    List<SubjectDTO> subjects;
    List<String> attachments;
}
