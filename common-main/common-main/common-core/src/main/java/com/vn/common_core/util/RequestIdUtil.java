package com.vn.common_core.util;

import com.vn.common_core.constant.RequestConstant;
import jakarta.servlet.http.HttpServletRequest;
import org.slf4j.MDC;
import org.springframework.stereotype.Component;

import java.util.UUID;

@Component
public class RequestIdUtil {

    public static String getCurrentRequestId() {
        return getCurrentRequestId(null);
    }

    public static String getCurrentRequestId(HttpServletRequest request) {
        String requestId = MDC.get(RequestConstant.REQUEST_ID_KEY);
        if (requestId != null && !requestId.isEmpty()) {
            return requestId;
        }

        if (request != null) {
            requestId = (String) request.getAttribute(RequestConstant.REQUEST_ID_KEY);
            if (requestId != null && !requestId.isEmpty()) {
                MDC.put(RequestConstant.REQUEST_ID_KEY, requestId);
                return requestId;
            }
            requestId = request.getHeader(RequestConstant.REQUEST_ID_HEADER);
            if (requestId != null && !requestId.isEmpty()) {
                MDC.put(RequestConstant.REQUEST_ID_KEY, requestId);
                return requestId;
            }
        }
        requestId = UUID.randomUUID().toString();
        MDC.put(RequestConstant.REQUEST_ID_KEY, requestId);
        return requestId;
    }
}