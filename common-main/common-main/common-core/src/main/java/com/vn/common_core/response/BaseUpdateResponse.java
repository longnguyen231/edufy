package com.vn.common_core.response;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Getter;
import lombok.Setter;

import java.time.Instant;

@Getter
@Setter
public abstract class BaseUpdateResponse {
    @JsonProperty(index = 0)
    private String id;
    @JsonProperty(index = 98)
    private Instant updatedDate;
    @JsonProperty(index = 99)
    private String updatedBy;
}
