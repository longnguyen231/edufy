package com.vn.edufy.application.controller;

import com.vn.common_core.response.BaseResponse;
import com.vn.edufy.business.dto.notification.NotificationDTO;
import com.vn.edufy.business.dto.notification.NotificationSearchDTO;
import com.vn.edufy.business.service.NotificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Set;

@RestController
@RequestMapping("/v1/notifications")
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationService notificationService;

    @GetMapping
    public BaseResponse<List<NotificationDTO>> getNotifications(@ModelAttribute NotificationSearchDTO notificationSearchDTO) {
        return BaseResponse.success(notificationService.findNotificationByUser(notificationSearchDTO));
    }

    @PatchMapping("/{id}/read")
    public BaseResponse<Void> markAsRead(@PathVariable String id) {
        notificationService.markRead(id);
        return BaseResponse.success();
    }

    @PatchMapping("/read")
    public BaseResponse<Void> markManyAsRead(@RequestBody Set<String> ids) {
        notificationService.markReadAll(ids);
        return BaseResponse.success();
    }

    @DeleteMapping("{id}")
    public BaseResponse<Void> deleteNotificationById(@PathVariable String id) {
        notificationService.deleteNotificationById(id);
        return BaseResponse.success();
    }
}
