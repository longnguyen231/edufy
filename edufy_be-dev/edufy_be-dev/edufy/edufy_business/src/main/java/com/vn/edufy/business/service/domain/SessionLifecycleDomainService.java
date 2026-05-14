package com.vn.edufy.business.service.domain;

import com.vn.edufy.business.domain.Order;
import com.vn.edufy.business.domain.OrderItem;
import com.vn.edufy.business.domain.Session;
import com.vn.edufy.business.domain.Transaction;
import com.vn.edufy.business.dto.admin.command.SessionStatusUpdateDomainCommandDTO;

import java.util.List;

public interface SessionLifecycleDomainService {
    void updateStatus(Session session,
                      Order order,
                      List<OrderItem> orderItems,
                      List<Transaction> transactions,
                      SessionStatusUpdateDomainCommandDTO command);
}
