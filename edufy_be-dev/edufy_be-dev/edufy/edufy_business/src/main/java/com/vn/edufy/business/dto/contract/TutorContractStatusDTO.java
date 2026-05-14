package com.vn.edufy.business.dto.contract;

import lombok.*;

@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class TutorContractStatusDTO {
    private String contractId;
    private String tutorId;
    private String status;
}
