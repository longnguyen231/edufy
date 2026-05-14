package com.vn.edufy.application.dto.response.adminaccount;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class AdminAccountMetricsResponseDTO {
    private long total;
    private long active;
    private long inactive;
    private long verified;
}
