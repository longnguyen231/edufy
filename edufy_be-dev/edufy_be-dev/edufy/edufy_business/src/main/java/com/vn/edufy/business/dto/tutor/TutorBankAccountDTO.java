package com.vn.edufy.business.dto.tutor;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TutorBankAccountDTO {
    private String bankName;
    private String accountName;
    private String accountNumber;
    private String bankBin;
    private String shortName;
    private String logo;
}
