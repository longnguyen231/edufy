package com.vn.edufy.worker.consumer;

import com.vn.edufy.common.dto.ApprovalMailDTO;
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
public class ApprovalMailConsumer {
    private final JavaMailSender mailSender;

    @KafkaListener(topics = "send-approval-mail", groupId = "mail-worker-group")
    @RetryableTopic(
            attempts = "5",
            backoff = @Backoff(delay = 5000, multiplier = 2)
    )
    public void consume(ApprovalMailDTO dto) {
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true);
            helper.setTo(dto.getTo());
            helper.setSubject("🎉 Chúc mừng bạn đã trúng tuyển!");
            String html = """
                <html>
                <body style="font-family: Arial; line-height: 1.6;">
                    <h2>Xin chào %s,</h2>
                    <p>Chúc mừng bạn đã được duyệt trở thành gia sư của hệ thống <b>Edufy</b> 🎓</p>
                    <p>Để hoàn tất quy trình, bạn vui lòng truy cập vào đường dẫn bên dưới để ký hợp đồng:</p>
                    <p><a href="%s" style="background-color: #4CAF50; color: white; padding: 10px 15px; text-decoration: none; border-radius: 5px;">Ký hợp đồng ngay</a></p>
                    <p>Nếu bạn không thực hiện hành động này, vui lòng bỏ qua email.</p>
                    <p>Trân trọng,<br/>Đội ngũ Edufy</p>
                </body>
                </html>
            """.formatted(dto.getFullName(), dto.getContractUrl());

            helper.setText(html, true);
            mailSender.send(message);
            log.info("✅ Approval mail sent to {}", dto.getTo());
        } catch (Exception e) {
            log.error("❌ Failed to send approval mail to {}: {}", dto.getTo(), e.getMessage());
        }
    }
}
