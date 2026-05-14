package com.vn.edufy.application.dto.response.token;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class TokenResponseDTO {
    private String accessToken;
    private String refreshToken;
}
