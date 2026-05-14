package com.vn.edufy.worker.scheduled;

import com.vn.edufy.business.service.SessionService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
@Slf4j
public class SessionScheduled {
    private final SessionService sessionService;

    @Scheduled(cron = "0 0 0/12 * * *", zone = "Asia/Ho_Chi_Minh")
    public void processSessionsForDailyJob() {
        sessionService.processSessionsForDailyJob();
    }
}
