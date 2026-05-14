package com.vn.edufy.application.validation;

import com.vn.edufy.common.constant.DateTimeConstant;
import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;

import java.time.Instant;
import java.time.LocalDate;
import java.time.Period;

public class AgeRangeValidator implements ConstraintValidator<AgeRange, Instant> {

    private int minAge;
    private int maxAge;

    @Override
    public void initialize(AgeRange constraintAnnotation) {
        this.minAge = constraintAnnotation.min();
        this.maxAge = constraintAnnotation.max();
    }

    @Override
    public boolean isValid(Instant value, ConstraintValidatorContext context) {
        if (value == null) {
            return true;
        }
        LocalDate birthDate = value.atZone(DateTimeConstant.VIETNAM_ZONE_ID).toLocalDate();
        int age = Period.between(birthDate, LocalDate.now(DateTimeConstant.VIETNAM_ZONE_ID)).getYears();
        return age >= minAge && age <= maxAge;
    }
}
