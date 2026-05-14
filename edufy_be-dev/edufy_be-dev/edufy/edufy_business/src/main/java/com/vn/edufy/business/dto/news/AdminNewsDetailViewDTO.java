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
public class AdminNewsDetailViewDTO {
    private String id;
    private String title;
    private String slug;
    private String summary;
    private String contentHtml;
    private String thumbnailUrl;
    private NewsStatus status;
    private Boolean isFeatured;
    private LocalDateTime publishedAt;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private String authorId;
}
