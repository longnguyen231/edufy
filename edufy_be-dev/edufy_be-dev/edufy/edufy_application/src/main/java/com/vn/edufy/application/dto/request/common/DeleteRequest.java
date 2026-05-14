package com.vn.edufy.application.dto.request.common;

import lombok.Data;

@Data
public class DeleteRequest {
    private String reason;
    private String module;
    private Boolean force;
}
