package com.vn.common_core.exception;

import com.vn.common_core.constant.BaseStatusMessageConstant;
import com.vn.common_core.response.BaseResponse;
import com.vn.common_core.response.Metadata;
import com.vn.common_core.util.RequestIdUtil;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.ConstraintViolationException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.support.DefaultMessageSourceResolvable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.sql.SQLException;
import java.time.Instant;
import java.util.stream.Collectors;

@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(BusinessException.class)
    public ResponseEntity<BaseResponse<Object>> handleBusinessException(
            BusinessException e, HttpServletRequest request) {

        String requestId = RequestIdUtil.getCurrentRequestId(request);

        log.error("Business Exception: {}", e.getMessage());

        BaseResponse<Object> response = BaseResponse.builder()
                .status(BaseStatusMessageConstant.STATUS_FAILED)
                .message(e.getMessage())
                .metadata(Metadata.builder()
                        .code(e.getCode())
                        .requestId(requestId)
                        .timestamp(Instant.now())
                        .build())
                .build();

        return ResponseEntity.status(e.getStatus()).body(response);
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<BaseResponse<Object>> handleMethodArgumentNotValidException(
            MethodArgumentNotValidException e, HttpServletRequest request) {

        String requestId = RequestIdUtil.getCurrentRequestId(request);

        String errorMessage = e.getBindingResult()
                .getFieldErrors()
                .stream()
                .map(DefaultMessageSourceResolvable::getDefaultMessage)
                .collect(Collectors.joining(" | "));

        log.error("Validation error: {}", errorMessage);

        BaseResponse<Object> response = BaseResponse.builder()
                .status(BaseStatusMessageConstant.STATUS_FAILED)
                .message(errorMessage)
                .metadata(Metadata.builder()
                        .code(HttpStatus.BAD_REQUEST.value())
                        .requestId(requestId)
                        .timestamp(Instant.now())
                        .build())
                .build();

        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
    }

    @ExceptionHandler(AuthenticationException.class)
    public ResponseEntity<BaseResponse<Object>> handleAuthenticationException(
            AuthenticationException e, HttpServletRequest request) {

        String requestId = RequestIdUtil.getCurrentRequestId(request);

        log.error("Authentication error: {}", e.getMessage());

        BaseResponse<Object> response = BaseResponse.builder()
                .status(BaseStatusMessageConstant.STATUS_FAILED)
                .message(e.getMessage())
                .metadata(Metadata.builder()
                        .code(HttpStatus.UNAUTHORIZED.value())
                        .requestId(requestId)
                        .timestamp(Instant.now())
                        .build())
                .build();
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(response);
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<BaseResponse<Object>> handleAccessDeniedException(
            AccessDeniedException e, HttpServletRequest request) {

        String requestId = RequestIdUtil.getCurrentRequestId(request);

        log.error("Access denied: {}", e.getMessage());

        BaseResponse<Object> response = BaseResponse.builder()
                .status(BaseStatusMessageConstant.STATUS_FAILED)
                .message(e.getMessage())
                .metadata(Metadata.builder()
                        .code(HttpStatus.FORBIDDEN.value())
                        .requestId(requestId)
                        .timestamp(Instant.now())
                        .build())
                .build();

        return ResponseEntity.status(HttpStatus.FORBIDDEN).body(response);
    }

    @ExceptionHandler(org.hibernate.exception.ConstraintViolationException.class)
    public ResponseEntity<BaseResponse<Object>> handleHibernateConstraintViolationException(
            org.hibernate.exception.ConstraintViolationException e, HttpServletRequest request) {
        String requestId = RequestIdUtil.getCurrentRequestId(request);

        log.error("Database constraint violation: {}", e.getMessage());

        String userFriendlyMessage = "Data constraint violation";
        if (e.getConstraintName() != null) {
            userFriendlyMessage += ": " + e.getConstraintName();
        }

        BaseResponse<Object> response = BaseResponse.builder()
                .status(BaseStatusMessageConstant.STATUS_FAILED)
                .message(userFriendlyMessage)
                .metadata(Metadata.builder()
                        .code(HttpStatus.CONFLICT.value())
                        .requestId(requestId)
                        .timestamp(Instant.now())
                        .build())
                .build();

        return ResponseEntity.status(HttpStatus.CONFLICT).body(response);
    }
    @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
    public ResponseEntity<BaseResponse<Object>> handleHttpRequestMethodNotSupportedException(
            HttpRequestMethodNotSupportedException e, HttpServletRequest request) {

        String requestId = RequestIdUtil.getCurrentRequestId(request);
        assert e.getSupportedMethods() != null;
        String supportedMethods = String.join(", ", e.getSupportedMethods());
        String errorMessage = String.format("Method '%s' not supported. Supported methods: %s",
                e.getMethod(), supportedMethods);

        log.error("HTTP Method not supported: {}", errorMessage);

        BaseResponse<Object> response = BaseResponse.builder()
                .status(BaseStatusMessageConstant.STATUS_FAILED)
                .message(errorMessage)
                .metadata(Metadata.builder()
                        .code(HttpStatus.METHOD_NOT_ALLOWED.value())
                        .requestId(requestId)
                        .timestamp(Instant.now())
                        .build())
                .build();

        return ResponseEntity.status(HttpStatus.METHOD_NOT_ALLOWED).body(response);
    }
    @ExceptionHandler(org.springframework.validation.BindException.class)
    public ResponseEntity<BaseResponse<Object>> handleBindException(
            org.springframework.validation.BindException e, HttpServletRequest request) {
        String requestId = RequestIdUtil.getCurrentRequestId(request);
        String errorMessage = e.getBindingResult()
                .getFieldErrors()
                .stream()
                .map(error -> error.getField() + ": " + error.getDefaultMessage())
                .collect(Collectors.joining(", "));
        log.error("Bind validation error: {}", errorMessage);
        BaseResponse<Object> response = BaseResponse.builder()
                .status(BaseStatusMessageConstant.STATUS_FAILED)
                .message(errorMessage)
                .metadata(Metadata.builder()
                        .code(HttpStatus.BAD_REQUEST.value())
                        .requestId(requestId)
                        .timestamp(Instant.now())
                        .build())
                .build();
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
    }
    @ExceptionHandler(ConstraintViolationException.class)
    public ResponseEntity<BaseResponse<Object>> handleJakartaConstraintViolationException(
            ConstraintViolationException e, HttpServletRequest request) {

        String requestId = RequestIdUtil.getCurrentRequestId(request);

        String errorMessage = e.getConstraintViolations()
                .stream()
                .map(violation -> violation.getPropertyPath() + ": " + violation.getMessage())
                .collect(Collectors.joining(", "));

        log.error("Validation constraint violation: {}", errorMessage);

        BaseResponse<Object> response = BaseResponse.builder()
                .status(BaseStatusMessageConstant.STATUS_FAILED)
                .message(errorMessage)
                .metadata(Metadata.builder()
                        .code(HttpStatus.BAD_REQUEST.value())
                        .requestId(requestId)
                        .timestamp(Instant.now())
                        .build())
                .build();

        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
    }

    @ExceptionHandler(SQLException.class)
    public ResponseEntity<BaseResponse<Object>> handleSQLException(
            SQLException e, HttpServletRequest request) {

        String requestId = RequestIdUtil.getCurrentRequestId(request);

        log.error("SQL Exception: {}", e.getMessage());

        BaseResponse<Object> response = BaseResponse.builder()
                .status(BaseStatusMessageConstant.STATUS_FAILED)
                .message("Database operation failed")
                .metadata(Metadata.builder()
                        .code(HttpStatus.INTERNAL_SERVER_ERROR.value())
                        .requestId(requestId)
                        .timestamp(Instant.now())
                        .build())
                .build();

        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<BaseResponse<Object>> handleException(
            Exception e, HttpServletRequest request) {

        String requestId = RequestIdUtil.getCurrentRequestId(request);

        log.error("Unexpected error: {}", e.getMessage());

        BaseResponse<Object> response = BaseResponse.builder()
                .status(BaseStatusMessageConstant.STATUS_FAILED)
                .message("Lỗi hệ thống. Vui lòng thử lại sau")
                .metadata(Metadata.builder()
                        .code(HttpStatus.INTERNAL_SERVER_ERROR.value())
                        .requestId(requestId)
                        .timestamp(Instant.now())
                        .build())
                .build();

        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
    }
}
