package com.vn.edufy.business.domain;

import com.vn.common_core.model.BaseModel;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.experimental.SuperBuilder;

import java.math.BigDecimal;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@SuperBuilder
public class Feedback extends BaseModel {
    private BigDecimal star;
    private String studentId;
    private String tutorId;
    private String content;
    private String sessionId;
}
