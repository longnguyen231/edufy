package com.vn.edufy.application.dto.request.webhook;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.vn.edufy.business.dto.payment.PaymentRequestDTO;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@AllArgsConstructor
@JsonIgnoreProperties(ignoreUnknown = true)
public class CassoHookRequest {
    @JsonProperty("error")
    private Integer error;

    @JsonProperty("data")
    private PaymentRequestDTO data;

    public boolean hasError() {
        return error != null && error != 0;
    }

    public boolean hasTransactions() {
        return data != null;
    }
}
