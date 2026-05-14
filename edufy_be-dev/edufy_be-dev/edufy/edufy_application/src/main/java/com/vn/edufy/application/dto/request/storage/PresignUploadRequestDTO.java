package com.vn.edufy.application.dto.request.storage;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class PresignUploadRequestDTO {
    @NotBlank(message = "Tên file không được để trống")
    private String fileName;

    @NotBlank(message = "Content type không được để trống")
    private String contentType;

    @Positive(message = "Kích thước file phải lớn hơn 0")
    private Long contentLength;

    private String directory;
}
