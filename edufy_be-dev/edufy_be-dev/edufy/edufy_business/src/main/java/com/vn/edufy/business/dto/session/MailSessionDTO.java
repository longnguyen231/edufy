package com.vn.edufy.business.dto.session;

import com.vn.edufy.common.enums.session.Status;
import lombok.*;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MailSessionDTO {
    private String email;
    private Status status;
}
