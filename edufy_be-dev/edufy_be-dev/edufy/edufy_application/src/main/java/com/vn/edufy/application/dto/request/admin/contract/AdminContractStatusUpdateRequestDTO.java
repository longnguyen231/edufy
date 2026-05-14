package com.vn.edufy.application.dto.request.admin.contract;

import com.vn.edufy.common.enums.contract.ContractStatus;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AdminContractStatusUpdateRequestDTO {
    @NotNull
    private ContractStatus status;
    private String reason;
}
