package com.vn.edufy.application.dto.request.refund;

import com.vn.edufy.common.enums.refund.Status;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

import java.util.List;

@Getter
@Setter
public class RefundDecisionRequestDTO {

    @NotNull(message = "Trạng thái không được để trống")
    private Status status;

    @Size(max = 500, message = "Lý do không được vượt quá 500 ký tự")
    private String reason;

    @Size(max = 5, message = "Chỉ được gửi tối đa 5 ảnh")
    private List<
            @Size(max = 255, message = "Link ảnh không được dài quá 255 ký tự")
            @Pattern(
                    regexp = "^(https?:\\/\\/).+\\.(jpg|jpeg|png|gif|webp)$",
                    message = "Ảnh phải là link hợp lệ (jpg, jpeg, png, gif, webp)"
            )
                    String
            > images;
}
