package com.vn.edufy.business.dto.feedback;

import com.vn.common_core.model.BasePaginatedData;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class FeedbackSearchDTO extends BasePaginatedData<Void> {
    private String tutorId;
}
