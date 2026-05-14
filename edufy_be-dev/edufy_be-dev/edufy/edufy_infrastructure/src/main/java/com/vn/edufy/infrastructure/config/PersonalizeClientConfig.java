package com.vn.edufy.infrastructure.config;


import com.vn.edufy.business.config.AwsPersonalizeProperties;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.util.StringUtils;
import software.amazon.awssdk.auth.credentials.*;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.personalize.PersonalizeClient;
import software.amazon.awssdk.services.personalizeevents.PersonalizeEventsClient;
import software.amazon.awssdk.services.personalizeruntime.PersonalizeRuntimeClient;

@Configuration
@EnableConfigurationProperties(AwsPersonalizeProperties.class)
@RequiredArgsConstructor
public class PersonalizeClientConfig {

    private final AwsPersonalizeProperties personalizeProperties;

    @Bean
    PersonalizeEventsClient personalizeEventsClient() {
        return PersonalizeEventsClient.builder()
                .region(resolveRegion())
                .credentialsProvider(resolveCredentialsProvider())
                .build();
    }

    @Bean
    PersonalizeRuntimeClient personalizeRuntimeClient() {
        return PersonalizeRuntimeClient.builder()
                .region(resolveRegion())
                .credentialsProvider(resolveCredentialsProvider())
                .build();
    }

    @Bean
    PersonalizeClient personalizeClient() {
        return PersonalizeClient.builder()
                .region(resolveRegion())
                .credentialsProvider(resolveCredentialsProvider())
                .build();
    }

    private Region resolveRegion() {
        if (StringUtils.hasText(personalizeProperties.getRegion())) {
            return Region.of(personalizeProperties.getRegion());
        }
        return Region.AP_SOUTHEAST_2;
    }

    private AwsCredentialsProvider resolveCredentialsProvider() {
        String accessKey = personalizeProperties.getAccessKeyId();
        String secretKey = personalizeProperties.getSecretAccessKey();

        if (accessKey != null && !accessKey.isBlank()
                && secretKey != null && !secretKey.isBlank()) {
            AwsCredentials credentials = buildStaticCredentials(accessKey, secretKey, personalizeProperties.getSessionToken());
            return StaticCredentialsProvider.create(credentials);
        }

        return DefaultCredentialsProvider.create();
    }

    private AwsCredentials buildStaticCredentials(String accessKey, String secretKey, String sessionToken) {
        if (sessionToken != null && !sessionToken.isBlank()) {
            return AwsSessionCredentials.create(accessKey, secretKey, sessionToken);
        }
        return AwsBasicCredentials.create(accessKey, secretKey);
    }
}
