package com.vn.edufy.worker.scheduled;

import com.vn.edufy.business.service.TransactionService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
@Slf4j
public class TransactionScheduled {
    private final TransactionService transactionService;
    @Scheduled(fixedRate = 10000, zone = "Asia/Ho_Chi_Minh")
    public void expirePendingTransactions() {
        transactionService.expirePendingTransactions();
    }
}
