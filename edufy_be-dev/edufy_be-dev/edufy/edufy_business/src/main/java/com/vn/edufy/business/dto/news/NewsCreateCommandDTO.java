package com.vn.edufy.business.dto.news;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class NewsCreateCommandDTO {
    private String title;
    private String slug;
    private String summary;
    private String contentHtml;
    private String thumbnailUrl;
    private Boolean isFeatured;
}
