package com.vn.edufy.worker.job;

import com.vn.edufy.business.config.AwsPersonalizeProperties;
import com.vn.edufy.business.repository.DatasetProvider;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.io.IOException;

@Component
@RequiredArgsConstructor
@Slf4j
public class PersonalizeImportJob {

    private final DatasetProvider datasetProvider;
    private final AwsPersonalizeProperties personalizeProperties;

    @Scheduled(cron = "0 0 2 * * *")
    public void exportInteractionsToS3() {
        String bucket = personalizeProperties.getTemplateBucket();
        if (bucket == null || bucket.isBlank()) {
            log.warn("Skip exporting interactions dataset because aws.personalize.templateBucket is not configured");
            return;
        }
        Thread worker = new Thread(() -> doExport(bucket));
        worker.setName("personalize-export-interactions");
        worker.setDaemon(true);
        worker.start();
    }

    private void doExport(String bucket) {
        try {
            datasetProvider.exportDatasetToS3(DatasetProvider.DatasetType.INTERACTIONS, bucket, false);
            log.info("Exported interactions dataset to S3 bucket {}", bucket);
        } catch (IOException e) {
            log.error("Failed to export interactions dataset to S3", e);
        }
    }
}
