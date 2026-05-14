package com.vn.edufy.business.domain;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ContractComment {
    private String id;
    private String contractId;
    private String authorId;
    private String authorRole;
    private String body;
    private LocalDateTime createdAt;
    private LocalDateTime resolvedAt;
}
