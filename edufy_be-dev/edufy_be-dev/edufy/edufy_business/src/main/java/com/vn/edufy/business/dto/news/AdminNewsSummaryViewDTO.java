package com.vn.edufy.business.dto.news;

import com.vn.edufy.common.enums.news.NewsStatus;
import java.time.LocalDateTime;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AdminNewsSummaryViewDTO {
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
