package com.vn.edufy.business.dto.payment;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@Builder
@JsonIgnoreProperties(ignoreUnknown = true)
public class PaymentRequestDTO {
    @JsonProperty("id")
    private Long id;

    @JsonProperty("tid")
    private String tid;  // Bank reference ID

    @JsonProperty("description")
    private String description;

    @JsonProperty("amount")
    private Double amount;

    @JsonProperty("cusum_balance")
    private Double cusumBalance;

    @JsonProperty("when")
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private LocalDateTime when;

    @JsonProperty("bank_sub_acc_id")
    private String bankSubAccId;

    @JsonProperty("subAccId")
    private String subAccId;

    @JsonProperty("bankName")
    private String bankName;

    @JsonProperty("bankAbbreviation")
    private String bankAbbreviation;

    @JsonProperty("virtualAccount")
    private String virtualAccount;

    @JsonProperty("virtualAccountName")
    private String virtualAccountName;

    @JsonProperty("corresponsiveName")
    private String corresponsiveName;

    @JsonProperty("corresponsiveAccount")
    private String corresponsiveAccount;

    @JsonProperty("corresponsiveBankId")
    private String corresponsiveBankId;

    @JsonProperty("corresponsiveBankName")
    private String corresponsiveBankName;

    // Custom methods for business logic
    public boolean isValidTransaction() {
        return id != null && amount != null && amount > 0;
    }

    public String getFormattedAmount() {
        if (amount == null) return "0";
        return String.format("%,.0f VND", amount);
    }

    public String getFormattedBalance() {
        if (cusumBalance == null) return "0";
        return String.format("%,.0f VND", cusumBalance);
    }

    public boolean isDebitTransaction() {
        return amount != null && amount < 0;
    }

    public boolean isCreditTransaction() {
        return amount != null && amount > 0;
    }
}
