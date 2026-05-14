package com.vn.edufy.application.dto.request.news;

import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class NewsFeaturedUpdateRequestDTO {
    @NotNull
    private Boolean isFeatured;
}
