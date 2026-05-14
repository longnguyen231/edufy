package com.vn.edufy.business.domain;

import com.vn.common_core.model.BaseModel;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.experimental.SuperBuilder;

import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@SuperBuilder
public class Message extends BaseModel {
    private String message;
    private String senderId;
    private String receiverId;
    private boolean isRead;
    private List<Attachment> attachments;
}
