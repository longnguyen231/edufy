package com.vn.edufy.application.dto.request.chat;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

import java.time.Instant;
import java.util.List;

@Getter
@Setter
public class MessageRequestDTO {

    private String id;

    @NotBlank(message = "From không được để trống")
    private String from;

    @NotBlank(message = "To không được để trống")
    private String to;

    @Size(max = 500, message = "Tin nhắn tối đa 500 ký tự")
    private String text;

    private Instant createdAt;

    @Size(max = 5, message = "Chỉ được gửi tối đa 5 file đính kèm")
    private List<String> attachments;
}
