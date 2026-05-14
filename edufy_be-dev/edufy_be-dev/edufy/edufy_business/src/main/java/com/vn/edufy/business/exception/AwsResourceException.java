package com.vn.edufy.business.exception;

import java.io.Serial;

public class AwsResourceException extends Exception {
    @Serial
    private static final long serialVersionUID = 1L;

    private final String name;
    private final String arn;

    public AwsResourceException(String name, String arn) {
        super();
        this.name = name;
        this.arn = arn;
    }

    @Override
    public String getMessage() {
        return "Resource creation completed unsuccessfully. Resource name: " + name + ", Arn: " + arn
                + ". Please check you resource status and retry.";
    }
}
