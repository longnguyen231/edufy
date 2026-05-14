package com.vn.edufy.business.dto.tutor;

import com.vn.edufy.business.dto.session.SessionDTO;
import com.vn.edufy.business.dto.subject.SubjectDTO;
import lombok.Builder;
import lombok.Getter;
import lombok.Setter;

import java.util.List;

@Getter
@Setter
@Builder
public class TutorSessionDTO {
    private String id;
    private String firstName;
    private String lastName;
    private String avatar;
    private String description;
    private String username;
    List<SubjectDTO> subjects;
    List<SessionDTO> sessions;
}
