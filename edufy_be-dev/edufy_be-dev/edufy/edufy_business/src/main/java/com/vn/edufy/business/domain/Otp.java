package com.vn.edufy.business.domain;

import com.vn.common_core.model.BaseModel;
import com.vn.edufy.common.enums.otp.MailType;
import lombok.*;
import lombok.experimental.SuperBuilder;

import java.time.Instant;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@SuperBuilder
public class Otp extends BaseModel {
    private String code;
    private MailType type;
    private String email;
    private boolean isUsed;
    private Instant expiredAt;
}
