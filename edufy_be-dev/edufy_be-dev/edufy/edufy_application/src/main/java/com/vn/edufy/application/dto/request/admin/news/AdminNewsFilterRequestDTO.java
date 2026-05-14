package com.vn.edufy.application.dto.request.admin.news;

import com.vn.edufy.common.enums.news.NewsStatus;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Pattern;
import lombok.Getter;
import lombok.Setter;
import org.springframework.format.annotation.DateTimeFormat;

import java.time.LocalDateTime;

@Getter
@Setter
public class AdminNewsFilterRequestDTO {
    private String keyword;
    private NewsStatus status;
    private Boolean isFeatured;
    @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
    private LocalDateTime fromPublishedAt;
    @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
    private LocalDateTime toPublishedAt;
    private String authorId;
    @Min(value = 0, message = "Page must be greater than or equal to 0")
    private Integer page = 0;
    @Min(value = 1, message = "Size must be greater than 0")
    @Max(value = 100, message = "Size cannot exceed 100")
    private Integer size = 20;
    /**
     * Expected format: property[,ASC|DESC] (e.g. createdAt,DESC)
     */
    @Pattern(regexp = "^[a-zA-Z]+(,(?i)(ASC|DESC))?$",
            message = "Sort must match 'field' or 'field,DESC/ASC'")
    private String sort = "createdAt,DESC";
}
