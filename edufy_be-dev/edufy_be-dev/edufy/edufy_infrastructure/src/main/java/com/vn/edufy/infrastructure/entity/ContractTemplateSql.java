package com.vn.edufy.infrastructure.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity @Table(name = "contract_template")
@Data @NoArgsConstructor @AllArgsConstructor @Builder

public class ContractTemplateSql {
    @Id @Column(length = 36) private String id;
    private String title;
    @Column(columnDefinition = "TEXT") private String content;
    @Column(name = "admin_id") private String adminId;
    @Column(name = "create_date") private LocalDateTime createDate;
    @Column(name = "last_modified_date") private LocalDateTime lastModifiedDate;
    @Column(name = "is_delete") private Boolean isDelete;
}
