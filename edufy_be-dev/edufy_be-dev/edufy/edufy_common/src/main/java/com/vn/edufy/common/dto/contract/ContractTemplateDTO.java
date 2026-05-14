package com.vn.edufy.common.dto.contract;

import lombok.*;

@Data @Builder @NoArgsConstructor @AllArgsConstructor
public class ContractTemplateDTO {
    private String id;
    private String title;
    private String content;
    private String adminId;
    private java.time.LocalDateTime lastModifiedDate;
}
