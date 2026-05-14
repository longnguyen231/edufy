package com.vn.edufy.business.dto.message;

import lombok.Builder;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Builder
public class CreateMessageDTO {
    private String studentId;
    private String tutorId;
    private String text;
}
