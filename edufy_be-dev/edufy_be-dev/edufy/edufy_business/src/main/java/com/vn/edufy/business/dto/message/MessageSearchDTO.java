package com.vn.edufy.business.dto.message;

import com.vn.common_core.model.BasePaginatedData;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
public class MessageSearchDTO extends BasePaginatedData<MessageFilterDTO> {
    private String senderUsername;
    private String receiverUsername;
}
