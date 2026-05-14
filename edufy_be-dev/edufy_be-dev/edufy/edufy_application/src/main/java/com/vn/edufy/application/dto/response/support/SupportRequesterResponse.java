package com.vn.edufy.application.dto.response.support;

import com.vn.edufy.common.enums.support.EntityType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SupportRequesterResponse {
    private String id;
    private EntityType entityType;
    private String firstName;
    private String lastName;
    private String username;
    private String email;
    private String phone;
    private String avatar;
}
