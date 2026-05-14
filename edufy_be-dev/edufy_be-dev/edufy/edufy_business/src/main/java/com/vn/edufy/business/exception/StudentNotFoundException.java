package com.vn.edufy.business.exception;

import com.vn.common_core.exception.BusinessException;
import org.springframework.http.HttpStatus;

public class StudentNotFoundException extends BusinessException {

    public StudentNotFoundException(int code, String message, HttpStatus status) {
        super(code, message, status);
    }
}
