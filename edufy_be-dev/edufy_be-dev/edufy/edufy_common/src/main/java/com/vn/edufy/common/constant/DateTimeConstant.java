package com.vn.edufy.common.constant;

import java.time.ZoneId;
import java.time.ZoneOffset;

public final class DateTimeConstant {
    public static final String VIETNAM_ZONE = "Asia/Ho_Chi_Minh";
    public static final ZoneId VIETNAM_ZONE_ID = ZoneId.of(VIETNAM_ZONE);
    public static final ZoneOffset VIETNAM_ZONE_OFFSET = ZoneOffset.ofHours(7);

    private DateTimeConstant() {
    }
}
