package com.vn.edufy.worker.consumer;

import com.vn.edufy.common.dto.RejectionMailDTO;
import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.kafka.annotation.RetryableTopic;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.retry.annotation.Backoff;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
@Slf4j
public class RejectionMailConsumer {
    private final JavaMailSender mailSender;

    @KafkaListener(topics = "send-rejection-mail", groupId = "mail-worker-group")
    @RetryableTopic(
            backoff = @Backoff(delay = 5000, multiplier = 2)
    )
    public void consume(RejectionMailDTO dto) {
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true);
            helper.setTo(dto.getTo());
            helper.setSubject("❌ Thông báo từ chối hồ sơ gia sư");
            String html = """
                <html>
                <body style="font-family: Arial; line-height: 1.6;">
                    <h2>Xin chào %s,</h2>
                    <p>Chúng tôi rất cảm ơn bạn đã quan tâm và ứng tuyển làm gia sư tại <b>Edufy</b>.</p>
                    <p>Tuy nhiên, sau khi xem xét, chúng tôi rất tiếc phải thông báo rằng hồ sơ của bạn chưa đáp ứng yêu cầu.</p>
                    <p><b>Lý do:</b> %s</p>
                    <p>Bạn có thể chỉnh sửa và nộp lại hồ sơ sau 7 ngày.</p>
                    <p>Trân trọng,<br/>Đội ngũ Edufy</p>
                </body>
                </html>
            """.formatted(dto.getFullName(), dto.getReason());
            helper.setText(html, true);
            mailSender.send(message);
            log.info("✅ Rejection mail sent to {}", dto.getTo());
        } catch (Exception e) {
            log.error("❌ Failed to send rejection mail to {}: {}", dto.getTo(), e.getMessage());
        }
    }
}
