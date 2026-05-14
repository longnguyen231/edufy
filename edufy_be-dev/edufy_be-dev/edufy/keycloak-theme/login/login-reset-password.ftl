<!DOCTYPE html>
<html lang="vi" class="forgot-pf">

<head>
    <meta charset="utf-8">
    <meta name="robots" content="noindex, nofollow">
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>Quên mật khẩu - Edufy</title>
    <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;600;700;900&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="${url.resourcesPath}/css/login-reset-password.css">
</head>
<body>
    <div class="forgot-pf-page">
        <div class="forgot-pf-container">
            <div class="forgot-pf-box">
                <header class="forgot-pf-header">
                    <a href="${url.loginUrl}" class="forgot-pf-brand">
                        <svg class="forgot-pf-brand-icon" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M12 3L1 9l4 2.18v6L12 21l7-3.82v-6l2-1.09V17h2V9L12 3zm6.82 6L12 12.72 5.18 9 12 5.28 18.82 9zM17 15.99l-5 2.73-5-2.73v-3.72L12 15l5-2.73v3.72z" />
                        </svg>
                        <span class="forgot-pf-brand-text">Edufy</span>
                    </a>
                    <h1 class="forgot-pf-title">Quên mật khẩu</h1>
                    <p class="forgot-pf-subtitle">Nhập email để đặt lại mật khẩu của bạn</p>
                </header>
                <#if message?has_content>
                    <div class="alert alert-${message.type}" id="keycloak-message">
                        <span>
                            ${kcSanitize(message.summary)?no_esc}
                        </span>
                    </div>
                </#if>
                <div id="success-container" style="display: none;">
                    <div class="success-icon-wrapper">
                        <svg class="success-icon" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z" />
                        </svg>
                    </div>
                    <h2 class="success-title">Email đã được gửi thành công!</h2>
                    <p class="success-message">
                        Vui lòng kiểm tra hộp thư của bạn. Link đặt lại mật khẩu sẽ hết hạn sau 5 phút.
                    </p>
                    <div class="success-actions">
                        <button type="button" class="btn-secondary" onclick="return resendEmail()">
                            <span>Gửi lại email</span>
                            <span id="resend-countdown"></span>
                        </button>
                        <a href="${url.loginUrl}?execution=VERIFY_EMAIL" class="btn-link" id="verify-email-link">Đi đến xác thực email</a>
                    </div>
                </div>
                <div id="form-container">
                    <form id="forgot-password-form" class="forgot-pf-form" action="${url.loginAction}" method="post">
                        <div class="form-group">
                            <label for="username">Email hoặc tên đăng nhập</label>
                            <div class="input-wrapper">
                                <svg class="input-icon" viewBox="0 0 24 24" fill="currentColor">
                                    <path d="M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z" />
                                </svg>
                                <input
                                    type="text"
                                    id="username"
                                    name="username"
                                    class="form-control"
                                    placeholder="Nhập email hoặc tên đăng nhập"
                                    value="${(auth.attemptedUsername!'')}"
                                    autocomplete="username"
                                    autofocus
                                    required>
                            </div>
                        </div>
                        <button type="submit" class="btn-primary" id="submit-btn">
                            <span id="btn-text">Gửi link đặt lại mật khẩu</span>
                            <span id="btn-loading" style="display: none;">
                                <svg class="spinner" viewBox="0 0 24 24">
                                    <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" fill="none"></circle>
                                    <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                                Đang gửi...
                            </span>
                        </button>
                    </form>
                    <div class="back-to-login">
                        <a href="${url.loginUrl}">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z" />
                            </svg>
                            Quay lại đăng nhập
                        </a>
                    </div>
                </div>
            </div>
        </div>
    </div>
    <script src="${url.resourcesPath}/js/login-reset-password.js"></script>
</body>

</html>