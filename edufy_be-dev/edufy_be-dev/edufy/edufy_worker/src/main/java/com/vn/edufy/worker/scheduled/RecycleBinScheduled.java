package com.vn.edufy.worker.scheduled;

import com.vn.edufy.business.service.RecycleBinService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

@Component
@RequiredArgsConstructor
@Slf4j
public class RecycleBinScheduled {

    private final RecycleBinService recycleBinService;

    @Scheduled(cron = "0 30 3 * * *", zone = "Asia/Ho_Chi_Minh")
    public void purgeOldRecords() {
        Instant cutoff = Instant.now().minus(30, ChronoUnit.DAYS);
        var oldRecords = recycleBinService.findOldUnpurged(cutoff);
        if (oldRecords.isEmpty()) {
            return;
        }
        oldRecords.forEach(record -> {
            try {
                recycleBinService.purge(record.getEntityType(), record.getEntityId());
            } catch (Exception ex) {
                log.warn("Failed to purge recycle bin record {} for entity {}:{} - {}", record.getId(), record.getEntityType(), record.getEntityId(), ex.getMessage());
            }
        });
    }
}
