package com.vn.edufy.application.dto.response.news;

import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;

@Getter
@Setter
public class PublicNewsSummaryResponseDTO {
    private String id;
    private String title;
    private String slug;
    private String summary;
    private Boolean isFeatured;
    private LocalDateTime publishedAt;
    private String thumbnailUrl;
}
