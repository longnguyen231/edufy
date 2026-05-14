package com.vn.edufy.worker.scheduled;

import com.vn.edufy.business.service.NotificationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
@Slf4j
public class NotificationScheduled {
    private final NotificationService notificationService;

    @Scheduled(cron = "0 59 23 L * ?", zone = "Asia/Ho_Chi_Minh")
    public void generateMonthlySalaryNotifications() {
        notificationService.generateMonthlySalaryNotifications();
    }

    @Scheduled(cron = "0 0 8 ? * MON", zone = "Asia/Ho_Chi_Minh")
    public void generateWeeklyWelcomeNotifications() {
        notificationService.generateWeeklyWelcomeNotifications();
    }
}
