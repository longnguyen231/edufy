package com.vn.edufy.business.service.impl;


import com.vn.edufy.common.enums.aws.Variant;
import org.springframework.stereotype.Component;

@Component
public class AbRouter {

    private static final int FULL_PERCENT = 100;
    private static final int VARIANT_PERCENT = 50;

    public Variant chooseVariant(String userId) {
        int bucket = Math.abs(userId.hashCode()) % FULL_PERCENT; // 0..99

        return (bucket < VARIANT_PERCENT) ? Variant.A : Variant.B;
    }
}
