package com.vn.common_core.response;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonPropertyOrder;
import com.vn.common_core.constant.BaseStatusMessageConstant;
import com.vn.common_core.util.RequestIdUtil;
import lombok.Builder;
import lombok.Getter;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;

import java.time.Instant;
import java.util.List;

@Getter
@Builder
@Slf4j
@JsonInclude(JsonInclude.Include.NON_NULL)
@JsonPropertyOrder({
        "status",
        "message",
        "data",
        "metadata"
})
public class BaseResponse<T> {
    private String status;
    private String message;
    private Metadata metadata;
    private T data;

    public static <T> BaseResponse<T> success(T data, String message) {
        return BaseResponse.<T>builder()
                .status(BaseStatusMessageConstant.STATUS_SUCCESS)
                .message(message)
                .metadata(Metadata.builder()
                        .code(HttpStatus.OK.value())
                        .requestId(RequestIdUtil.getCurrentRequestId())
                        .timestamp(Instant.now())
                        .build())
                .data(data)
                .build();
    }

    public static <T> BaseResponse<List<T>> success(Page<T> data, String message) {
        return BaseResponse.<List<T>>builder()
                .status(BaseStatusMessageConstant.STATUS_SUCCESS)
                .message(message)
                .metadata(Metadata.builder()
                        .code(HttpStatus.OK.value())
                        .page(data.getNumber())
                        .size(data.getSize())
                        .total(data.getTotalElements())
                        .requestId(RequestIdUtil.getCurrentRequestId())
                        .timestamp(Instant.now())
                        .build())
                .data(data.getContent())
                .build();
    }

    public static <T> BaseResponse<T> success(String message) {
        return BaseResponse.<T>builder()
                .status(BaseStatusMessageConstant.STATUS_SUCCESS)
                .message(message)
                .metadata(Metadata.builder()
                        .code(HttpStatus.OK.value())
                        .requestId(RequestIdUtil.getCurrentRequestId())
                        .timestamp(Instant.now())
                        .build())
                .data(null)
                .build();
    }

    public static <T> BaseResponse<T> error(int code, String message) {
        return BaseResponse.<T>builder()
                .status(BaseStatusMessageConstant.STATUS_FAILED)
                .message(message)
                .metadata(Metadata.builder()
                        .code(code)
                        .requestId(RequestIdUtil.getCurrentRequestId())
                        .timestamp(Instant.now())
                        .build())
                .build();
    }

    public static <T> BaseResponse<T> error(HttpStatus status, String message) {
        return BaseResponse.<T>builder()
                .status(BaseStatusMessageConstant.STATUS_FAILED)
                .message(message)
                .metadata(Metadata.builder()
                        .code(status.value())
                        .requestId(RequestIdUtil.getCurrentRequestId())
                        .timestamp(Instant.now())
                        .build())
                .build();
    }

    public static <T> BaseResponse<T> noContent(String message) {
        return BaseResponse.<T>builder()
                .status(BaseStatusMessageConstant.STATUS_SUCCESS)
                .message(message)
                .metadata(Metadata.builder()
                        .code(HttpStatus.NO_CONTENT.value())
                        .requestId(RequestIdUtil.getCurrentRequestId())
                        .timestamp(Instant.now())
                        .build())
                .data(null)
                .build();
    }

    public static <T> BaseResponse<T> success(T data) {
        return success(data, BaseStatusMessageConstant.SUCCESSFULLY);
    }

    public static <T> BaseResponse<List<T>> success(Page<T> data) {
        return success(data, BaseStatusMessageConstant.SUCCESSFULLY);
    }

    public static <T> BaseResponse<T> success() {
        return success(BaseStatusMessageConstant.SUCCESSFULLY);
    }

    public static <T> BaseResponse<T> noContent() {
        return noContent(BaseStatusMessageConstant.NO_CONTENT);
    }

    public static <T> BaseResponse<T> badRequest(String message) {
        return error (HttpStatus.BAD_REQUEST, message);
    }

    public static <T> BaseResponse<T> badRequest() {
        return badRequest(BaseStatusMessageConstant.BAD_REQUEST);
    }

    public static <T> BaseResponse<T> notFound(String message) {
        return error(HttpStatus.NOT_FOUND, message);
    }

    public static <T> BaseResponse<T> notFound() {
        return notFound(BaseStatusMessageConstant.NOT_FOUND);
    }

    public static <T> BaseResponse<T> internalServerError(String message) {
        return error(HttpStatus.INTERNAL_SERVER_ERROR, message);
    }

    public static <T> BaseResponse<T> internalServerError() {
        return internalServerError(BaseStatusMessageConstant.INTERNAL_SERVER_ERROR);
    }

    public static <T> BaseResponse<T> unauthorized() {
        return error(HttpStatus.UNAUTHORIZED, BaseStatusMessageConstant.UNAUTHORIZED);
    }

    public static <T> BaseResponse<T> forbidden() {
        return error(HttpStatus.FORBIDDEN, BaseStatusMessageConstant.FORBIDDEN);
    }
}