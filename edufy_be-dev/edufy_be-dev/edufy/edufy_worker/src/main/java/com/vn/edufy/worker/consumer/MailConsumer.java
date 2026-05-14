package com.vn.edufy.worker.consumer;

import com.vn.edufy.business.dto.notification.NotificationDTO;
import com.vn.edufy.common.dto.AdminNotificationMailDTO;
import com.vn.edufy.common.dto.OtpMailDTO;
import com.vn.edufy.common.enums.otp.MailType;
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
public class MailConsumer {
    private final JavaMailSender mailSender;

    @KafkaListener(topics = "send-otp-mail", groupId = "mail-worker-group")
    @RetryableTopic(
            attempts = "2",
            backoff = @Backoff(delay = 2000, multiplier = 2)
    )
    public void consumeMail(OtpMailDTO otpMailDTO) {
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true);
            helper.setTo(otpMailDTO.getTo());
            helper.setSubject(otpMailDTO.getSubject());
            String html = """
                <html>
                <body style="font-family:Arial;">
                    <h2>Xin chào!</h2>
                    <p>Bạn nhận được mã OTP để %s:</p>
                    <h1 style="color:#4CAF50;">%s</h1>
                    <p>Mã có hiệu lực trong 5 phút.</p>
                </body>
                </html>
            """.formatted(
                    otpMailDTO.getMailType() == MailType.REGISTER ? "đăng ký tài khoản" : "đặt lại mật khẩu",
                    otpMailDTO.getOtpCode()
            );
            helper.setText(html, true);
            mailSender.send(message);
            log.info("✅ OTP mail sent to {}", otpMailDTO.getTo());
        } catch (Exception e) {
            log.error("❌ Failed to send mail: {}", e.getMessage());
        }
    }

    @KafkaListener(topics = "notification", groupId = "mail-worker-group")
    @RetryableTopic(
            backoff = @Backoff(delay = 5000, multiplier = 2)
    )
    public void consumeNotification(NotificationDTO dto) {
        if(dto.isSendMail()) {
            return;
        }
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            helper.setTo(dto.getReceiverEmail());
            helper.setSubject(dto.getTitle());
            String html = """
                <html>
                    <body style="font-family: Arial, sans-serif; line-height: 1.6;">     \s
                        <h2 style="color:#2b4eff;">%s</h2>
                        <p>Xin chào <b>%s</b>,</p>
                        <p>%s</p>
                        <p><b>Người gửi:</b> %s</p>
                        <hr style="margin:20px 0"/>
                        <p style="margin-top:30px;">
                            Trân trọng,<br>
                            <b>Edufy Team</b>
                        </p>
                    </body>
                    </html>
               \s""".formatted(
                    dto.getTitle(),
                    dto.getReceiverUsername(),
                    dto.getMessage(),
                    dto.getUsernameSender()
            );
            helper.setText(html, true);
            mailSender.send(message);
            log.info("✅ Notification email sent to {}", dto.getReceiverEmail());
        } catch (Exception e) {
            log.error("❌ Failed to send notification mail: {}", e.getMessage(), e);
        }
    }

    @KafkaListener(topics = "mail.admin-notification", groupId = "mail-worker-group",
            containerFactory = "adminNotificationKafkaListenerFactory")
    @RetryableTopic(
            attempts = "5",
            backoff = @Backoff(delay = 10000, multiplier = 2)
    )
    public void consumeAdminNotification(AdminNotificationMailDTO mail) {
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true);
            helper.setTo(mail.getTo());
            helper.setSubject(mail.getSubject());
            helper.setText(mail.getBody(), true);
            mailSender.send(message);
            log.info("Admin notification email sent to {}", mail.getTo());
        } catch (Exception ex) {
            log.error("Failed to send admin notification email to {}", mail.getTo(), ex);
        }
    }
}
