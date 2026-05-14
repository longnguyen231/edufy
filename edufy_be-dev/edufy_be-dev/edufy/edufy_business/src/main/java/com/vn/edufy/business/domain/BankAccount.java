package com.vn.edufy.business.domain;

import com.vn.common_core.model.BaseModel;
import com.vn.edufy.common.enums.bank.EntityType;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.experimental.SuperBuilder;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@SuperBuilder
public class BankAccount extends BaseModel {
    private String entityId;
    private EntityType entityType;
    private String bankName;
    private String accountName;
    private String accountNumber;
    private String bankBin;
    private String shortName;
    private String logo;
    private boolean isDefault;
}
