package com.vn.edufy.business.exception;

public class SignatureStampException extends RuntimeException {

    private final SignatureStampErrorCode errorCode;

    public SignatureStampException(SignatureStampErrorCode errorCode, String message) {
        super(message);
        this.errorCode = errorCode;
    }

    public SignatureStampException(SignatureStampErrorCode errorCode, String message, Throwable cause) {
        super(message, cause);
        this.errorCode = errorCode;
    }

    public SignatureStampErrorCode getErrorCode() {
        return errorCode;
    }
}
