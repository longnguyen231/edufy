package com.vn.edufy.business.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;

import java.time.Duration;


@ConfigurationProperties(prefix = "aws.s3")
@Getter
@Setter
public class AwsS3Properties {
    private String bucket;

    private String region;

    private String keyPrefix;

    private Duration presignExpiration = Duration.ofMinutes(15);

    private String publicUrl;

    private String accessKeyId;

    private String secretAccessKey;

    private String sessionToken;

    private String publicReadPrefix;

    private boolean managePublicPolicy = false;
}
