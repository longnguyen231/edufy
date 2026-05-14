<!DOCTYPE html>
<html lang="vi" class="login-pf">
<head>
    <meta charset="utf-8">
    <meta name="robots" content="noindex, nofollow">
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>Lỗi đăng nhập - Edufy</title>
    <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;600;700;900&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="${url.resourcesPath}/css/login.css">
    <link rel="stylesheet" href="${url.resourcesPath}/css/error.css">
</head>

<body>
<#assign frontendUrl = "https://www.edufy.edu.vn">
<div class="login-pf-page">
    <div class="login-pf-container">
        <div class="login-pf-box error-box">
            <header class="login-pf-header">
                <a href="${frontendUrl}" class="login-pf-brand">
                    <svg class="login-pf-brand-icon" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12 3L1 9l4 2.18v6L12 21l7-3.82v-6l2-1.09V17h2V9L12 3zm6.82 6L12 12.72 5.18 9 12 5.28 18.82 9zM17 15.99l-5 2.73-5-2.73v-3.72L12 15l5-2.73v3.72z" />
                    </svg>
                    <span class="login-pf-brand-text">Edufy</span>
                </a>
                <h1 class="login-pf-title">Đăng nhập không thành công</h1>
                <p class="login-pf-subtitle">
                    Đã xảy ra lỗi trong quá trình đăng nhập.
                </p>
            </header>

            <div class="error-content">
                <div class="error-icon-wrapper">
                    <svg class="error-icon" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M11.001 10h2v5h-2zm0 7h2v2h-2z"></path>
                        <path d="M11.001 2l-9 16h18zm0 3.3L17.53 16h-13.06z"></path>
                    </svg>
                </div>

                <#-- Thông báo chính từ Keycloak (VD: accountDisabledMessage) -->
                <#if message?has_content>
                    <p class="error-main-message">
                        ${kcSanitize(message.summary)?no_esc}
                    </p>
                <#else>
                    <p class="error-main-message">
                        Không thể xử lý yêu cầu đăng nhập. Vui lòng thử lại sau hoặc liên hệ quản trị viên.
                    </p>
                </#if>

                <p class="error-helper-text">
                    Nếu bạn đăng nhập bằng Google và nhận thông báo này,
                    rất có thể tài khoản Edufy của bạn đã bị khóa hoặc chưa được kích hoạt.
                    Vui lòng liên hệ quản trị viên để được hỗ trợ.
                </p>

                <div class="error-actions">
                    <a href="${url.loginUrl}" class="btn-primary error-btn">
                        Quay lại trang đăng nhập
                    </a>

                    <a href="https://www.edufy.edu.vn/contact" class="error-secondary-link">
                        Liên hệ hỗ trợ Edufy
                    </a>
                </div>
            </div>

        </div>
    </div>
</div>
</body>
</html>
