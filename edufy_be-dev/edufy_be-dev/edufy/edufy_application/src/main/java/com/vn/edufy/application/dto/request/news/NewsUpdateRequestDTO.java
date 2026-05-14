package com.vn.edufy.application.dto.request.news;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class NewsUpdateRequestDTO {
    private String title;
    private String slug;
    private String summary;
    private String contentHtml;
    private String thumbnailUrl;
}
