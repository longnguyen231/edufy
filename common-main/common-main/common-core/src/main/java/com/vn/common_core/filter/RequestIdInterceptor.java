package com.vn.common_core.filter;

import com.vn.common_core.constant.RequestConstant;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.NonNull;
import lombok.extern.slf4j.Slf4j;
import org.slf4j.MDC;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

import java.util.UUID;

@Slf4j
@Component
public class RequestIdInterceptor implements HandlerInterceptor {

    @Override
    public boolean preHandle( @NonNull HttpServletRequest request,
                              @NonNull HttpServletResponse response,
                              @NonNull Object handler) {
        try {
            String requestId = request.getHeader(RequestConstant.REQUEST_ID_HEADER);
            if (requestId == null || requestId.trim().isEmpty()) {
                requestId = UUID.randomUUID().toString();
            }
            MDC.put(RequestConstant.REQUEST_ID_KEY, requestId);
            request.setAttribute(RequestConstant.REQUEST_ID_KEY, requestId);
            response.setHeader(RequestConstant.REQUEST_ID_HEADER, requestId);
            log.info("RequestId set: {} for {} {}", requestId, request.getMethod(), request.getRequestURI());
            return true;
        } catch (Exception e) {
            log.error("Error in RequestIdInterceptor preHandle", e);
            return true;
        }
    }

    @Override
    public void afterCompletion(@NonNull HttpServletRequest request, @NonNull HttpServletResponse response,
                                @NonNull Object handler, Exception ex) {
        try {
            String requestId = MDC.get(RequestConstant.REQUEST_ID_KEY);
            log.info("RequestId cleared: {}", requestId);
            MDC.clear();
        } catch (Exception e) {
            log.error("Error in RequestIdInterceptor afterCompletion", e);
            MDC.clear();
        }
    }
}