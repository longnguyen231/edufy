package com.vn.edufy.business.domain;

import lombok.*;
import java.time.LocalDateTime;

@Data @Builder @NoArgsConstructor @AllArgsConstructor
public class ContractTemplate {
    private String id;
    private String title;
    private String content;
    private String adminId;
    private LocalDateTime createDate;
    private LocalDateTime lastModifiedDate;
    private Boolean isDelete;
}
