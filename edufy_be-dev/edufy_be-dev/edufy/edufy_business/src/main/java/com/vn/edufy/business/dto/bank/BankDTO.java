package com.vn.edufy.business.dto.bank;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BankDTO {
    private String name;
    private String acqId;
    private String shortName;
    private String logo;
}
