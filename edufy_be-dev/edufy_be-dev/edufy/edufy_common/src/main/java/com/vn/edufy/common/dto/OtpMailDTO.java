package com.vn.edufy.common.dto;

import com.vn.edufy.common.enums.otp.MailType;
import lombok.*;

@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class OtpMailDTO {
    private String to;
    private String subject;
    private String otpCode;
    private MailType mailType;
}
