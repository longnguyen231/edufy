package com.vn.edufy.business.service.impl;

import lombok.extern.slf4j.Slf4j;
import org.springframework.web.multipart.MultipartFile;
import software.amazon.awssdk.core.async.AsyncRequestBody;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.transfer.s3.S3TransferManager;
import software.amazon.awssdk.transfer.s3.model.CompletedUpload;
import software.amazon.awssdk.transfer.s3.model.Upload;
import software.amazon.awssdk.transfer.s3.model.UploadRequest;

import java.io.IOException;
import java.io.InputStream;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@Slf4j
public class S3Upload {


    public static String uploadFile(S3Client s3Client, String bucketName, String key, String contentType, byte[] data) {
        PutObjectRequest req = PutObjectRequest.builder()
                .bucket(bucketName)
                .key(key)
                .contentType(contentType)
                .build();

        s3Client.putObject(req, RequestBody.fromBytes(data));

        return s3Client.utilities().getUrl(b -> b.bucket(bucketName).key(key)).toString();
    }


    // Idea: Use InputSream + content length to avoid loading the entire file into memory then wrapping it into AsyncRequestBody then upload via S3TransferManager
    public static String uploadMultipartFile(S3Client s3Client, S3TransferManager tm, String bucketName, String key, String contentType, MultipartFile file) throws IOException {
        ExecutorService executor = Executors.newSingleThreadExecutor();
        try {
            try (InputStream inputStream = file.getInputStream()) {

                UploadRequest uploadRequest = UploadRequest.builder()
                        .putObjectRequest(b -> b.bucket(bucketName).key(key).contentType(contentType))
                        .requestBody(AsyncRequestBody.fromInputStream(inputStream, file.getSize(), executor))
                        .build();

                Upload upload = tm.upload(uploadRequest);
                CompletedUpload completedUpload = upload.completionFuture().join();
                log.info("Upload complete: {}", completedUpload.response().eTag());

                return s3Client.utilities().getUrl(b -> b.bucket(bucketName).key(key)).toString();
            }
        } finally {
            executor.shutdown();
        }
    }

}
