package com.vn.edufy.business.dto.session;

import com.vn.edufy.common.enums.session.Status;
import lombok.Getter;
import lombok.Setter;

import java.util.List;

@Getter
@Setter
public class TutorSessionUpdateDTO {
    private Status status;
    private List<String> images;
}
