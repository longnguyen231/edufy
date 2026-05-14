package com.vn.edufy.application.controller;

import com.vn.common_core.response.BaseResponse;
import com.vn.edufy.business.dto.orderitem.OrderItemDTO;
import com.vn.edufy.business.dto.orderitem.OrderItemSearchDTO;
import com.vn.edufy.business.service.OrderItemService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@Slf4j
@RestController
@RequiredArgsConstructor
@RequestMapping("/v1/order/items")
public class OrderItemController {

    private final OrderItemService orderItemService;

    @GetMapping
    @PreAuthorize("hasRole('STUDENT')")
    public BaseResponse<List<OrderItemDTO>> getOrderItemsByStudent(
            @ModelAttribute @Valid OrderItemSearchDTO orderItemSearchDTO) {
        var orderItems = orderItemService.getOrderItems(orderItemSearchDTO);
        return BaseResponse.success(orderItems);
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasRole('STUDENT')")
    public BaseResponse<OrderItemDTO> getOrderItemById(@PathVariable String id) {
        var orderItem = orderItemService.getOrderItemById(id);
        return BaseResponse.success(orderItem);
    }
}
