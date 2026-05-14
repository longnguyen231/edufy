package com.vn.edufy.business.dto.subscription;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class CreateTutorSubscriptionDTO {
    private String tutorId;
    private String planId;
}
