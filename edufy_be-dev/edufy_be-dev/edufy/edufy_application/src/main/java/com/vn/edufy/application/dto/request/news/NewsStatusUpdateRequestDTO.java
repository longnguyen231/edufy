package com.vn.edufy.application.dto.request.news;

import com.vn.edufy.common.enums.news.NewsStatus;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class NewsStatusUpdateRequestDTO {
    @NotNull
    private NewsStatus newStatus;
}
