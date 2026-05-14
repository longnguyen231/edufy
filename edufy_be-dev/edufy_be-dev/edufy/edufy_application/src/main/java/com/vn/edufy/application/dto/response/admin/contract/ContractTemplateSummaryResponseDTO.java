package com.vn.edufy.application.dto.response.admin.contract;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.OffsetDateTime;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ContractTemplateSummaryResponseDTO {
    private String id;
    private String title;
    private OffsetDateTime updatedAt;
}
