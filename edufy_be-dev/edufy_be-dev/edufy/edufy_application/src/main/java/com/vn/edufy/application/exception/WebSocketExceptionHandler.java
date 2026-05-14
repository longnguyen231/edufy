package com.vn.edufy.application.exception;

import com.vn.edufy.application.dto.response.message.ErrorMessageResponseDTO;
import lombok.RequiredArgsConstructor;
import org.springframework.context.support.DefaultMessageSourceResolvable;
import org.springframework.messaging.Message;
import org.springframework.messaging.handler.annotation.MessageExceptionHandler;
import org.springframework.messaging.handler.annotation.support.MethodArgumentNotValidException; // ✅ ĐÚNG GÓI
import org.springframework.messaging.simp.SimpMessageHeaderAccessor;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.web.bind.annotation.ControllerAdvice;

import java.security.Principal;

@ControllerAdvice
@RequiredArgsConstructor
public class WebSocketExceptionHandler {

    private final SimpMessagingTemplate messagingTemplate;

    @MessageExceptionHandler(MethodArgumentNotValidException.class)
    public void handleValidationException(MethodArgumentNotValidException ex,
                                          Message<?> message) {

        String errorMessage = ex.getBindingResult()
                .getFieldErrors()
                .stream()
                .map(DefaultMessageSourceResolvable::getDefaultMessage)
                .findFirst()
                .orElse("Dữ liệu không hợp lệ");

        ErrorMessageResponseDTO error = new ErrorMessageResponseDTO(
                "VALIDATION_ERROR",
                errorMessage
        );
        Principal principal = SimpMessageHeaderAccessor.getUser(message.getHeaders());

        if (principal == null) {
            return;
        }

        messagingTemplate.convertAndSendToUser(
                principal.getName(),
                "/queue/errors",
                error
        );
    }


    @MessageExceptionHandler(IllegalArgumentException.class)
    public void handleIllegalArgument(IllegalArgumentException ex, Principal principal) {

        if (principal == null) return;

        ErrorMessageResponseDTO error = new ErrorMessageResponseDTO(
                "BUSINESS_ERROR",
                ex.getMessage()
        );

        messagingTemplate.convertAndSendToUser(
                principal.getName(),
                "/queue/errors",
                error
        );
    }
}
