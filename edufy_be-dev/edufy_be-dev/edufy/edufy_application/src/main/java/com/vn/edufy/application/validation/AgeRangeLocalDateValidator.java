package com.vn.edufy.application.validation;

import com.vn.edufy.common.constant.DateTimeConstant;
import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;

import java.time.LocalDate;
import java.time.Period;

public class AgeRangeLocalDateValidator implements ConstraintValidator<AgeRange, LocalDate> {

    private int minAge;
    private int maxAge;

    @Override
    public void initialize(AgeRange constraintAnnotation) {
        this.minAge = constraintAnnotation.min();
        this.maxAge = constraintAnnotation.max();
    }

    @Override
    public boolean isValid(LocalDate value, ConstraintValidatorContext context) {
        if (value == null) {
            return true;
        }
        int age = Period.between(value, LocalDate.now(DateTimeConstant.VIETNAM_ZONE_ID)).getYears();
        return age >= minAge && age <= maxAge;
    }
}
