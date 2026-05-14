package com.vn.edufy.application.dto.request.adminaccount;

import jakarta.validation.constraints.NotEmpty;
import java.util.Set;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class UpdateAdminRolesRequestDTO {
    @NotEmpty
    private Set<String> roles;
}
