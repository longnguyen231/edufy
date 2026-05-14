package com.vn.common_core.response;

import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.Builder;
import lombok.Getter;

import java.time.Instant;

@Getter
@Builder
@JsonInclude(JsonInclude.Include.NON_NULL)
public class Metadata {
    private int code;
    private String requestId;
    private Instant timestamp;
    private Integer page;
    private Integer size;
    private Long total;
}
