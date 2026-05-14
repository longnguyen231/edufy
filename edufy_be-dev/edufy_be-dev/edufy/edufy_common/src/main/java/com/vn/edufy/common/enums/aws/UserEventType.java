package com.vn.edufy.common.enums.aws;

import lombok.Getter;

@Getter
public enum UserEventType {
    VIEW_ITEM,
    VIEW_DETAIL,
    FAVOURITE,
    ADD_TO_CART,
    PURCHASE,
    RATE_ITEM,
    FEEDBACK
}
