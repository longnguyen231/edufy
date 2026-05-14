package com.vn.edufy.infrastructure.projection;

import java.math.BigDecimal;

public interface TutorPayrollProjection {
    String getTutorId();
    BigDecimal getTotalAmount();
}
