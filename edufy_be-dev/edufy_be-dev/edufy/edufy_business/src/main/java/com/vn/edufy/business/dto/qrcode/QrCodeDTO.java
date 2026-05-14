package com.vn.edufy.business.dto.qrcode;

import lombok.Getter;
import lombok.Setter;


@Getter
@Setter
public class QrCodeDTO {
    private String code;
    private String desc;
    private QrCodeData data;
    private long expiresIn;
}
