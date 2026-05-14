package com.vn.edufy.infrastructure.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

@Component
@ConfigurationProperties(prefix = "qrcode")
@Getter
@Setter
public class QrCodeConfig {
    private String url;
    private String sessionAccountNo;
    private String sessionAccountName;
    private String subscriptionAccountNo;
    private String subscriptionAccountName;
    private String acqId;
    private String format;
    private String template;
}
