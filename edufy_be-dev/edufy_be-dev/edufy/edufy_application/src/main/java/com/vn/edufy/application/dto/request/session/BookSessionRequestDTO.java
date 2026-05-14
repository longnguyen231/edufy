package com.vn.edufy.application.dto.request.session;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

import java.util.Set;

@Getter
@Setter
public class BookSessionRequestDTO {
    @NotEmpty(message = "Danh sách session không được để trống")
    @Size(min = 1, message = "Phải có ít nhất 1 session được chọn")
    private Set<
            @NotBlank(message = "Session ID không được để trống")
            @Size(max = 128, message = "Session ID không được vượt quá 128 ký tự")
                    String
            > sessionIds;
}
