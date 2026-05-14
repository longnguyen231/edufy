package com.vn.edufy.business.dto.news;

import com.vn.edufy.common.enums.news.NewsStatus;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;

@Getter
@Setter
public class AdminNewsFilterDTO {
    private String keyword;
    private NewsStatus status;
    private Boolean isFeatured;
    private LocalDateTime fromPublishedAt;
    private LocalDateTime toPublishedAt;
    private String authorId;
}
