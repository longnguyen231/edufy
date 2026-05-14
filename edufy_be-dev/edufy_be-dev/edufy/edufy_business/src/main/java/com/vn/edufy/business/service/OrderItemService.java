package com.vn.edufy.business.service;

import com.vn.edufy.business.dto.orderitem.OrderItemDTO;
import com.vn.edufy.business.dto.orderitem.OrderItemSearchDTO;
import org.springframework.data.domain.Page;

public interface OrderItemService {
    Page<OrderItemDTO> getOrderItems(OrderItemSearchDTO searchDTO);
    OrderItemDTO getOrderItemById(String id);
}
