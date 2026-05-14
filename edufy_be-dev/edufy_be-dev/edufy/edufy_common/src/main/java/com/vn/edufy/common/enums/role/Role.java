package com.vn.edufy.common.enums.role;

import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter
@AllArgsConstructor
public enum Role {
    ADMIN("admin"),
    TUTOR("tutor"),
    STUDENT("student"),
    GUEST("guest"),
    MANAGE_USERS("manage-users"),
    SYSTEM("system"),
    FINANCE("finance");
    private final String roleName;

    public static Role from(String value) {
        for (Role r : values()) {
            if (r.name().equalsIgnoreCase(value) ||
                    r.getRoleName().equalsIgnoreCase(value)) {
                return r;
            }
        }
        throw new IllegalArgumentException("Invalid role: " + value);
    }
}

