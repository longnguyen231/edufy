<!DOCTYPE html>
<html lang="vi" class="update-pwd">

<head>
    <meta charset="utf-8">
    <meta name="robots" content="noindex, nofollow">
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>Xác thực email - Edufy</title>
    <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;600;700;900&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="${url.resourcesPath}/css/login-verify-email.css">
</head>

<body>
    <div class="verify-email-page">
        <div class="verify-email-container">
            <div class="verify-email-box">
                <header class="verify-email-header">
                    <a href="${url.loginUrl}" class="verify-email-brand">
                        <svg class="verify-email-brand-icon" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M12 3L1 9l4 2.18v6L12 21l7-3.82v-6l2-1.09V17h2V9L12 3zm6.82 6L12 12.72 5.18 9 12 5.28 18.82 9zM17 15.99l-5 2.73-5-2.73v-3.72L12 15l5-2.73v3.72z" />
                        </svg>
                        <span class="verify-email-brand-text">Edufy</span>
                    </a>
                    <h1 class="verify-email-title">Xác thực email</h1>
                    <p class="verify-email-subtitle">Vui lòng kiểm tra email để hoàn tất đăng ký</p>
                </header>
                <!-- Hiển thị message từ Keycloak -->
                <#if message?has_content>
                    <div class="verify-alert verify-alert-${message.type}" id="verify-keycloak-message">
                        <span>
                            ${kcSanitize(message.summary)?no_esc}
                        </span>
                    </div>
                </#if>
                <!-- Email icon -->
                <div class="verify-email-icon-wrapper">
                    <svg class="verify-email-icon" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z" />
                    </svg>
                </div>
                <!-- Main message -->
                <div class="verify-email-message">
                    <p>
                        Chúng tôi đã gửi email xác thực đến địa chỉ:
                        <br>
                        <span class="verify-email-highlight">
                            ${(user.email)!'your-email@example.com'}
                        </span>
                    </p>
                </div>
                <!-- Instructions -->
                <div class="verify-instructions">
                    <div class="verify-instructions-title">Hướng dẫn xác thực:</div>
                    <ul class="verify-instructions-list">
                        <li>Kiểm tra hộp thư đến của bạn</li>
                        <li>Tìm email từ Edufy (kiểm tra cả thư mục spam)</li>
                        <li>Nhấn vào liên kết xác thực trong email</li>
                        <li>Hoàn tất quá trình đăng ký</li>
                    </ul>
                </div>
                <!-- Actions -->
                <div class="verify-email-actions">
                    <!-- Form ẩn để gửi lại email -->
                    <form id="verify-resend-form" class="verify-email-form" action="${url.loginAction}" method="post">
                        <input type="hidden" name="action" value="resend-email" />
                    </form>
                    <button type="button" class="verify-btn-secondary" id="verify-resend-btn" onclick="resendVerificationEmail()">
                        <span>Gửi lại email xác thực</span>
                        <span id="verify-resend-countdown" class="verify-countdown"></span>
                    </button>
                    <br>
                    <a href="${url.loginUrl}" class="verify-btn-link">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z" />
                        </svg>
                        Quay lại đăng nhập
                    </a>
                </div>
            </div>
        </div>
    </div>
    <script src="${url.resourcesPath}/js/login-verify-email.js"></script>
</body>

</html>