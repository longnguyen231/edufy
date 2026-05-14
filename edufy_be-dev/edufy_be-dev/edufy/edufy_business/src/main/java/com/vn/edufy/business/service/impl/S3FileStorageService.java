package com.vn.edufy.business.service.impl;

import com.vn.edufy.business.config.AwsS3Properties;
import com.vn.edufy.business.dto.storage.PresignedUpload;
import com.vn.edufy.business.service.FileStorageService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;
import software.amazon.awssdk.services.s3.presigner.model.PresignedPutObjectRequest;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import java.util.stream.Stream;

@Service
@RequiredArgsConstructor
public class S3FileStorageService implements FileStorageService {

    private final S3Presigner s3Presigner;
    private final AwsS3Properties awsS3Properties;

    @Override
    public PresignedUpload createPresignedUpload(String fileName, String contentType, Long contentLength, String directory) {
        String key = buildKey(directory, fileName);

        PutObjectRequest.Builder requestBuilder = PutObjectRequest.builder()
                .bucket(awsS3Properties.getBucket())
                .key(key);

        if (contentType != null && !contentType.isBlank()) {
            requestBuilder.contentType(contentType);
        }

        if (contentLength != null && contentLength > 0) {
            requestBuilder.contentLength(contentLength);
        }

        Duration expiration = resolveExpiration();

        PresignedPutObjectRequest presignedRequest = s3Presigner.presignPutObject(builder -> builder
                .signatureDuration(expiration)
                .putObjectRequest(requestBuilder.build()));

        Map<String, String> headers = presignedRequest.httpRequest().headers().entrySet().stream()
                .collect(Collectors.toMap(
                        Map.Entry::getKey,
                        entry -> entry.getValue().isEmpty() ? "" : entry.getValue().get(0),
                        (left, right) -> right,
                        LinkedHashMap::new
                ));

        if (contentType != null && !contentType.isBlank()) {
            headers.putIfAbsent("Content-Type", contentType);
        }

        return PresignedUpload.builder()
                .uploadUrl(presignedRequest.url().toString())
                .fileUrl(buildFileUrl(key))
                .key(key)
                .expiresAt(Instant.now().plus(expiration))
                .headers(headers)
                .method(presignedRequest.httpRequest().method().name())
                .build();
    }

    private Duration resolveExpiration() {
        Duration expiration = awsS3Properties.getPresignExpiration();
        return expiration != null ? expiration : Duration.ofMinutes(15);
    }

    private String buildKey(String directory, String originalFileName) {
        String prefix = normalizeFolder(awsS3Properties.getKeyPrefix());
        String additionalFolder = normalizeFolder(directory);
        String fileKey = generateFileName(originalFileName);

        return Stream.of(prefix, additionalFolder, fileKey)
                .filter(part -> part != null && !part.isBlank())
                .collect(Collectors.joining("/"));
    }

    private String normalizeFolder(String folder) {
        if (folder == null || folder.isBlank()) {
            return "";
        }
        return Arrays.stream(folder.replace("\\", "/").split("/"))
                .filter(part -> !part.isBlank() && !"..".equals(part))
                .map(this::sanitizeSegment)
                .collect(Collectors.joining("/"));
    }

    private String sanitizeSegment(String segment) {
        return segment.replaceAll("[^A-Za-z0-9._-]", "_");
    }

    private String generateFileName(String originalFileName) {
        String cleanName = originalFileName != null ? originalFileName : "";
        cleanName = cleanName.replace("\\", "/");
        if (cleanName.contains("/")) {
            cleanName = cleanName.substring(cleanName.lastIndexOf('/') + 1);
        }

        String extension = "";
        int dotIndex = cleanName.lastIndexOf('.');
        if (dotIndex > 0 && dotIndex < cleanName.length() - 1) {
            extension = cleanName.substring(dotIndex + 1);
            extension = extension.replaceAll("[^A-Za-z0-9]", "");
            if (!extension.isEmpty()) {
                extension = "." + extension.toLowerCase();
            } else {
                extension = "";
            }
        }

        return UUID.randomUUID() + extension;
    }

    private String buildFileUrl(String key) {
        String baseUrl = awsS3Properties.getPublicUrl();
        if (baseUrl != null && !baseUrl.isBlank()) {
            return appendPath(baseUrl, key);
        }
        String encodedKey = encodeKey(key);
        return String.format("https://%s.s3.%s.amazonaws.com/%s",
                awsS3Properties.getBucket(),
                awsS3Properties.getRegion(),
                encodedKey);
    }

    private String appendPath(String base, String key) {
        String sanitizedBase = base.endsWith("/") ? base.substring(0, base.length() - 1) : base;
        return sanitizedBase + "/" + encodeKey(key);
    }

    private String encodeKey(String key) {
        return Arrays.stream(key.split("/"))
                .map(part -> URLEncoder.encode(part, StandardCharsets.UTF_8))
                .collect(Collectors.joining("/"));
    }
}
