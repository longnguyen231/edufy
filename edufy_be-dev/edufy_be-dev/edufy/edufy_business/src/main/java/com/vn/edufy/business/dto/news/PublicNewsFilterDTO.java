package com.vn.edufy.business.dto.news;

import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;

@Getter
@Setter
public class PublicNewsFilterDTO {
    private String keyword;
    private Boolean isFeatured;
    private LocalDateTime fromPublishedAt;
    private LocalDateTime toPublishedAt;
}
