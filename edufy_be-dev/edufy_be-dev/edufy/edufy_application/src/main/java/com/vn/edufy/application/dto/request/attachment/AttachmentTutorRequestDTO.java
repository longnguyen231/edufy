package com.vn.edufy.application.dto.request.attachment;

import lombok.Getter;
import lombok.Setter;

import java.util.List;

@Getter
@Setter
public class AttachmentTutorRequestDTO {
    private List<String> urls;
}
