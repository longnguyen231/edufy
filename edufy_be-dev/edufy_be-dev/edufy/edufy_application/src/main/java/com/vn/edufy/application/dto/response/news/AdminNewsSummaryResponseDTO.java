package com.vn.edufy.application.dto.response.news;

import com.vn.edufy.common.enums.news.NewsStatus;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;

@Getter
@Setter
public class AdminNewsSummaryResponseDTO {
    private String id;
    private String title;
    private String slug;
    private String summary;
    private NewsStatus status;
    private Boolean isFeatured;
    private LocalDateTime publishedAt;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private String thumbnailUrl;
    private String authorId;
}
