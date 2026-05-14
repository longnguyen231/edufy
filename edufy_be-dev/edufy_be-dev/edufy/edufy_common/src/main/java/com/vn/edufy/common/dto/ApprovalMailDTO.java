package com.vn.edufy.common.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ApprovalMailDTO {
    private String to;
    private String fullName;
    private String contractUrl;
}
