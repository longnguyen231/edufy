package com.vn.edufy.business.service.domain;

import com.vn.edufy.business.domain.Order;
import com.vn.edufy.business.domain.OrderItem;
import com.vn.edufy.business.domain.Transaction;
import com.vn.edufy.business.dto.admin.PaymentConsistencyResultDTO;
import java.util.List;

public interface PaymentConsistencyValidator {
    PaymentConsistencyResultDTO validate(Order order,
                                         List<OrderItem> orderItems,
                                         List<Transaction> transactions);
}
