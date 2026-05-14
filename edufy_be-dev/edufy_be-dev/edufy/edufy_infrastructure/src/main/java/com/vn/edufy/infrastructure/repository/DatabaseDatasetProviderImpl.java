package com.vn.edufy.infrastructure.repository;

import com.opencsv.CSVWriter;
import com.vn.edufy.business.repository.DatasetProvider;
import com.vn.edufy.common.enums.aws.SchemaInteraction;
import com.vn.edufy.common.enums.aws.UserEventType;
import com.vn.edufy.infrastructure.jpa.StudentInteractionRepositorySql;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import software.amazon.awssdk.core.ResponseBytes;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.*;

import java.io.IOException;
import java.io.StringWriter;

@Service
@RequiredArgsConstructor
public class DatabaseDatasetProviderImpl implements DatasetProvider {
    private final StudentInteractionRepositorySql studentInteractionRepositorySql;
    private final S3Client s3Client;
    private static final String BUCKET = "my-edufy-bucket";

    @Override
    public void exportDatasetToS3(DatasetType type, String bucket, boolean skipIfAlreadyExists) throws IOException {
        if (skipIfAlreadyExists && getObjectExistsInS3(s3Client, bucket, getS3Path(type))) {
            System.err.println("Dataset " + type + " already exists in S3. Skipping upload.");
            return;
        }
        uploadDatasetToS3(s3Client, bucket, getS3Path(type));
    }

    public String getS3Path(DatasetType type) {
        return BUCKET + "/imports/" + type + ".csv";
    }

    private boolean getObjectExistsInS3(S3Client s3Client, String bucketName, String keyName) {
        try {
            GetObjectRequest objectRequest = GetObjectRequest
                    .builder()
                    .key(keyName)
                    .bucket(bucketName)
                    .build();

            ResponseBytes<GetObjectResponse> objectBytes = s3Client.getObjectAsBytes(objectRequest);
            byte[] data = objectBytes.asByteArray();
            return data.length > 0;
        } catch (NoSuchKeyException | NoSuchBucketException ex) {
            return false;
        } catch (S3Exception s3Exception) {
            System.err.println(s3Exception.awsErrorDetails().errorMessage());
            throw s3Exception;
        }
    }

    private void uploadDatasetToS3(S3Client s3Client, String bucketName, String path)
            throws IOException {
        StringWriter sw = new StringWriter();
        CSVWriter pw = new CSVWriter(sw);
        pw.writeNext(new String[] {
                SchemaInteraction.USER_ID.name(),
                SchemaInteraction.ITEM_ID.name(),
                SchemaInteraction.EVENT_TYPE.name(),
                SchemaInteraction.TIMESTAMP.name(),
                SchemaInteraction.EVENT_VALUE.name(),
                SchemaInteraction.SESSION_ID.name()
        });
        for (var interaction : studentInteractionRepositorySql.findAll()) {
            UserEventType eventType = null;
            if (interaction.getEventType() != null) {
                try {
                    eventType = UserEventType.valueOf(interaction.getEventType());
                } catch (IllegalArgumentException ignored) {
                }
            }
            Float resolvedEventValue = eventType == UserEventType.RATE_ITEM ? interaction.getEventValue().floatValue() : null;

            String timestampSeconds = interaction.getEventTime() != null
                    ? String.valueOf(interaction.getEventTime().getEpochSecond())
                    : "";

            pw.writeNext(new String[]{
                    interaction.getUserId(),
                    interaction.getItemId(),
                    eventType != null ? eventType.name() : "",
                    timestampSeconds,
                    Float.toString(resolvedEventValue !=  null ? resolvedEventValue : 0),
                    interaction.getSessionId() != null ? interaction.getSessionId() : ""
            });
        }
        pw.close();
        String data = sw.toString();

        try {
            PutObjectRequest objectRequest = PutObjectRequest.builder()
                    .bucket(bucketName)
                    .key(path)
                    .build();

            s3Client.putObject(objectRequest, RequestBody.fromBytes(data.getBytes()));
        } catch (S3Exception e) {
            System.err.println(e.getMessage());
            throw e;
        }

    }
}
