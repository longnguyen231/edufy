package com.vn.edufy.business.dto.contract;

import lombok.Builder;
import lombok.Value;

@Value
@Builder
public class ContractVersionCreateCommandDTO {
    String contractId;
    String sourceVersionId;
    String contentHtml;
    String changeNote;
    String authorId;
}
