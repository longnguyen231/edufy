package com.vn.edufy.application.dto.request.news;

import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class NewsCreateRequestDTO {
    @NotBlank
    private String title;
    private String slug;
    private String summary;
    private String contentHtml;
    private String thumbnailUrl;
    private Boolean isFeatured;
}
