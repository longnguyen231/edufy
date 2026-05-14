package com.vn.edufy.application.dto.request.support;

import com.vn.edufy.common.enums.support.SupportStatus;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class EditSupportRequestDTO {
    private SupportStatus status;
}
