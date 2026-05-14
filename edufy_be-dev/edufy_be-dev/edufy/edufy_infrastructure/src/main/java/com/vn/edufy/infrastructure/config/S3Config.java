package com.vn.edufy.infrastructure.config;

import com.vn.edufy.business.config.AwsS3Properties;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import software.amazon.awssdk.auth.credentials.AwsBasicCredentials;
import software.amazon.awssdk.auth.credentials.AwsCredentials;
import software.amazon.awssdk.auth.credentials.AwsCredentialsProvider;
import software.amazon.awssdk.auth.credentials.AwsSessionCredentials;
import software.amazon.awssdk.auth.credentials.DefaultCredentialsProvider;
import software.amazon.awssdk.auth.credentials.StaticCredentialsProvider;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3AsyncClient;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;
import software.amazon.awssdk.transfer.s3.S3TransferManager;

@Configuration
@RequiredArgsConstructor
@EnableConfigurationProperties(AwsS3Properties.class)
@Slf4j
public class S3Config {

    private final AwsS3Properties awsS3Properties;

    @Bean(destroyMethod = "close")
    public S3Presigner s3Presigner() {
        return S3Presigner.builder()
                .region(Region.of(awsS3Properties.getRegion()))
                .credentialsProvider(resolveCredentialsProvider())
                .build();
    }

    @Bean(destroyMethod = "close")
    public S3Client s3Client() {
        return S3Client.builder()
                .region(Region.of(awsS3Properties.getRegion()))
                .credentialsProvider(resolveCredentialsProvider())
                .build();
    }

    @Bean(destroyMethod = "close")
    public S3TransferManager s3TransferManager() {
        S3AsyncClient s3AsyncCrt = S3AsyncClient.crtBuilder()
                .region(Region.of(awsS3Properties.getRegion()))
                .credentialsProvider(resolveCredentialsProvider())
                .targetThroughputInGbps(10.0)
                .minimumPartSizeInBytes(8L * 1024 * 1024)
                .build();

        return S3TransferManager.builder()
                .s3Client(s3AsyncCrt)
                .build();
    }

    private AwsCredentialsProvider resolveCredentialsProvider() {
        String accessKey = awsS3Properties.getAccessKeyId();
        String secretKey = awsS3Properties.getSecretAccessKey();

        if (accessKey != null && !accessKey.isBlank()
                && secretKey != null && !secretKey.isBlank()) {
            AwsCredentials credentials = buildStaticCredentials(accessKey, secretKey, awsS3Properties.getSessionToken());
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
