package com.vn.edufy.infrastructure.email;

import com.vn.edufy.business.domain.admin.AdminProfileUpdate;
import com.vn.edufy.business.domain.admin.AdminStatusChange;

import com.vn.edufy.common.constant.DateTimeConstant;
import java.time.format.DateTimeFormatter;
import java.util.Map;
import java.util.stream.Collectors;

final class AdminNotificationTemplateBuilder {

    private static final DateTimeFormatter DATE_TIME_FORMATTER = DateTimeFormatter.ISO_OFFSET_DATE_TIME;

    private AdminNotificationTemplateBuilder() {
    }

    static String buildStatusChangeBody(String actorType, String displayName, AdminStatusChange statusChange) {
        String changedAt = statusChange.getChangedAt() == null ? "N/A" : DATE_TIME_FORMATTER.format(statusChange.getChangedAt().atOffset(DateTimeConstant.VIETNAM_ZONE_OFFSET));
        return """
                <html>
                  <body style="font-family:Arial, sans-serif;">
                    <h3>Thông báo thay đổi trạng thái %s</h3>
                    <p>Xin chào %s,</p>
                    <p>Trạng thái của bạn đã được cập nhật.</p>
                    <ul>
                      <li><b>Trạng thái cũ:</b> %s</li>
                      <li><b>Trạng thái mới:</b> %s</li>
                      <li><b>Cập nhật bởi:</b> %s</li>
                      <li><b>Thời gian:</b> %s</li>
                      <li><b>Lý do:</b> %s</li>
                    </ul>
                    <p>Nếu bạn có thắc mắc, vui lòng liên hệ đội ngũ hỗ trợ để được giải đáp.</p>
                  </body>
                </html>
                """.formatted(actorType, displayName,
                defaultText(statusChange.getPreviousStatus()),
                defaultText(statusChange.getNewStatus()),
                defaultText(statusChange.getChangedBy()),
                changedAt,
                defaultText(statusChange.getReason()));
    }

    static String buildProfileUpdateBody(String actorType, String displayName, AdminProfileUpdate profileUpdate) {
        String changedAt = profileUpdate.getUpdatedAt() == null ? "N/A" : DATE_TIME_FORMATTER.format(profileUpdate.getUpdatedAt().atOffset(DateTimeConstant.VIETNAM_ZONE_OFFSET));
        String changedFields = profileUpdate.getChangedFields().isEmpty()
                ? "Không có"
                : profileUpdate.getChangedFields().entrySet().stream()
                .map(entry -> "<li><b>%s:</b> %s</li>".formatted(entry.getKey(), entry.getValue()))
                .collect(Collectors.joining());
        if (!changedFields.equals("Không có")) {
            changedFields = "<ul>" + changedFields + "</ul>";
        }
        return """
                <html>
                  <body style="font-family:Arial, sans-serif;">
                    <h3>Cập nhật hồ sơ %s</h3>
                    <p>Xin chào %s,</p>
                    <p>Hồ sơ của bạn đã được cập nhật với các thay đổi sau:</p>
                    %s
                    <p><b>Ghi chú:</b> %s</p>
                    <p><b>Cập nhật bởi:</b> %s lúc %s</p>
                  </body>
                </html>
                """.formatted(actorType, displayName,
                changedFields,
                defaultText(profileUpdate.getNote()),
                defaultText(profileUpdate.getUpdatedBy()),
                changedAt);
    }

    private static String defaultText(Object value) {
        if (value == null) {
            return "N/A";
        }
        String text = value.toString();
        return text.isBlank() ? "N/A" : text;
    }
}
