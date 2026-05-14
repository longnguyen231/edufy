package com.vn.edufy.business.dto.recyclebin;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class RecycleBinSearchRequestDTO {
    private String entityType;
    private String deletedBy;
    private String module;
    private String keyword;
    private String deletedFrom;
    private String deletedTo;

    @Min(0)
    private Integer page = 0;

    @Min(1)
    @Max(200)
    private Integer size = 20;

    private String sort = "deletedAt,desc";
}
