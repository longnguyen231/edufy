package com.vn.edufy.business.dto.contract;

import lombok.Builder;
import lombok.Value;

@Value
@Builder
public class ContractVersionDiffViewDTO {
    String baseVersionId;
    String targetVersionId;
    String diffHtml;
    String summary;
}
