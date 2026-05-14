package com.vn.edufy.common.util;

public class EmailUtil {
    public static String getUsernameFromEmail(String email) {
        if (email != null && email.contains("@")) {
            return email.split("@")[0];
        }
        return null;
    }
}
