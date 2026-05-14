package com.vn.edufy.worker.scheduled;

import com.vn.edufy.business.service.TutorSubscriptionService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
@Slf4j
public class TutorSubscriptionScheduled {
    private final TutorSubscriptionService tutorSubscriptionService;

    @Scheduled(cron = "0 */10 * * * *", zone = "Asia/Ho_Chi_Minh")
    public void expireSubscriptions() {
        tutorSubscriptionService.expireEndedSubscriptions();
    }
}
