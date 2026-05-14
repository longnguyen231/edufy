package com.vn.edufy.application.dto.request.subscription;

import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class TutorRefundRequestDTO {
    @Size(max = 500, message = "Refund note must not exceed 500 characters")
    private String note;
}
