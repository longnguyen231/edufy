package com.vn.edufy.business.domain;

import com.vn.common_core.model.BaseModel;
import com.vn.edufy.common.enums.news.NewsStatus;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.experimental.SuperBuilder;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@SuperBuilder
public class News extends BaseModel {
    private String title;
    private String slug;
    private String summary;
    private String contentHtml;
    private String thumbnailUrl;
    private NewsStatus status;
    private LocalDateTime publishedAt;
    private Boolean isFeatured;
    private String authorId;
}
