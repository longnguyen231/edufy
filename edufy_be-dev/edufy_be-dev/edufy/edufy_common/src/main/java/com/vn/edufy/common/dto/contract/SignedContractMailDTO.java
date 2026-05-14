package com.vn.edufy.common.dto.contract;

import lombok.*;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SignedContractMailDTO {
    private String tutorId;
    private String contractId;
    private String pdfUrl;
    private String to;       // địa chỉ email tutor
    private String fullName; // optional - để render mail đẹp
}
