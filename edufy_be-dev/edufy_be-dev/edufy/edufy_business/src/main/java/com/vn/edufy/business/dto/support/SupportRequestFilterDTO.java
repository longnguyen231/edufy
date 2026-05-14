package com.vn.edufy.business.dto.support;

import com.vn.edufy.common.enums.support.EntityType;
import com.vn.edufy.common.enums.support.SupportStatus;
import lombok.Getter;
import lombok.Setter;
import java.time.OffsetDateTime;
import java.util.Set;

@Getter
@Setter
public class SupportRequestFilterDTO {
    private String keyword;
    private Set<EntityType> entityTypes;
    private Set<SupportStatus> statuses;
    private OffsetDateTime createdFrom;
    private OffsetDateTime createdTo;
}
