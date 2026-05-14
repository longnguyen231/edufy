package com.vn.common_core.model;


import lombok.*;
import lombok.experimental.SuperBuilder;


import java.time.Instant;


@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@SuperBuilder
public abstract class BaseModel {
    private String id;
    private Instant createdDate;
    private String createdBy;
    private Instant lastModifiedDate;
    private String lastModifiedBy;
    @Builder.Default
    private Boolean isDeleted = false;
}
