package com.vn.edufy.business.handler;

import com.vn.common_core.constant.BaseStatusMessageConstant;
import com.vn.common_core.response.BaseResponse;
import com.vn.common_core.response.Metadata;
import com.vn.common_core.util.RequestIdUtil;
import com.vn.edufy.business.exception.StudentNotFoundException;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.time.Instant;

@RestControllerAdvice
public class EdufyExceptionHandler {

    @ExceptionHandler(StudentNotFoundException.class)
    public ResponseEntity<BaseResponse<Object>> handleStudentNotFoundException(StudentNotFoundException ex) {
        String requestId = RequestIdUtil.getCurrentRequestId();
        var response = BaseResponse.builder()
                .status(BaseStatusMessageConstant.NOT_FOUND)
                .message(ex.getMessage())
                .metadata(Metadata.builder()
                        .code(ex.getCode())
                        .requestId(requestId)
                        .timestamp(Instant.now())
                        .build())
                .build();
        return ResponseEntity.status(ex.getStatus()).body(response);
    }

}
