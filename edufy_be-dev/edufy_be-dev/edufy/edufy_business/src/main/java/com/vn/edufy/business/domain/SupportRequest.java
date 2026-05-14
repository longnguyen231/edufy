package com.vn.edufy.business.domain;

import com.vn.common_core.model.BaseModel;
import com.vn.edufy.common.enums.support.EntityType;
import com.vn.edufy.common.enums.support.SupportStatus;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.experimental.SuperBuilder;

@Getter
@Setter
@SuperBuilder
@NoArgsConstructor
@AllArgsConstructor
public class SupportRequest extends BaseModel {
    private String entityId;
    private EntityType entityType;
    private String fullName;
    private String phone;
    private String email;
    private String message;
    private SupportStatus status = SupportStatus.NEW;
}
