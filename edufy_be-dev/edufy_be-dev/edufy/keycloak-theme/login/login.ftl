<!DOCTYPE html>
<html lang="vi" class="login-pf">

<head>
    <meta charset="utf-8">
    <meta name="robots" content="noindex, nofollow">
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>Đăng nhập - Edufy</title>
    <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;600;700;900&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="${url.resourcesPath}/css/login.css">
</head>

<body>
    <#assign frontendUrl = "https://www.edufy.edu.vn">
    <div class="login-pf-page">
        <div class="login-pf-container">
            <div class="login-pf-box">
                <header class="login-pf-header">
                    <a href="https://www.edufy.edu.vn/home" class="login-pf-brand">
                        <svg class="login-pf-brand-icon" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M12 3L1 9l4 2.18v6L12 21l7-3.82v-6l2-1.09V17h2V9L12 3zm6.82 6L12 12.72 5.18 9 12 5.28 18.82 9zM17 15.99l-5 2.73-5-2.73v-3.72L12 15l5-2.73v3.72z" />
                        </svg>
                        <span class="login-pf-brand-text">Edufy</span>
                    </a>
                    <h1 class="login-pf-title">Đăng nhập</h1>
                    <p class="login-pf-subtitle">Chào mừng bạn quay trở lại</p>
                </header>
                <#if message?has_content && message.type == 'error'>
                    <div class="alert alert-error" id="login-error-message">
                        <span>${kcSanitize(message.summary)?no_esc}</span>
                    </div>
                </#if>
                <form id="kc-form-login" class="login-pf-form" action="${url.loginAction}" method="post" novalidate>
                    <div class="form-group">
                        <label for="username">Email</label>
                        <div class="input-wrapper">
                            <svg class="input-icon" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z" />
                            </svg>
                            <input
                                type="text"
                                id="username"
                                name="username"
                                class="form-control <#if messagesPerField.existsError('username')>error</#if>"
                                value="${(login.username!auth.attemptedUsername!'')}"
                                placeholder="Nhập email"
                                autocomplete="username"
                                autofocus
                                required>
                        </div>
                    </div>
                    
                    <div class="form-group">
                        <label for="password">Mật khẩu</label>
                        <div class="input-wrapper password-wrapper">
                            <svg class="input-icon" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M18,8h-1V6c0-2.76-2.24-5-5-5S7,3.24,7,6v2H6c-1.1,0-2,0.9-2,2v10c0,1.1,0.9,2,2,2h12c1.1,0,2-0.9,2-2V10C20,8.9,19.1,8,18,8z M12,17c-1.1,0-2-0.9-2-2s0.9-2,2-2s2,0.9,2,2S13.1,17,12,17z M15.1,8H8.9V6c0-1.71,1.39-3.1,3.1-3.1s3.1,1.39,3.1,3.1V8z" />
                            </svg>
                            <input
                                type="password"
                                id="password"
                                name="password"
                                class="form-control <#if messagesPerField.existsError('password')>error</#if>"
                                placeholder="Nhập mật khẩu"
                                autocomplete="current-password"
                                required>
                            <button type="button" class="password-toggle" onclick="togglePassword()">
                                <svg id="eye-open" viewBox="0 0 24 24" fill="currentColor" style="width: 20px; height: 20px;">
                                    <path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z" />
                                </svg>
                                <svg id="eye-closed" viewBox="0 0 24 24" fill="currentColor" style="width: 20px; height: 20px; display: none;">
                                    <path d="M12 7c2.76 0 5 2.24 5 5 0 .65-.13 1.26-.36 1.83l2.92 2.92c1.51-1.26 2.7-2.89 3.43-4.75-1.73-4.39-6-7.5-11-7.5-1.4 0-2.74.25-3.98.7l2.16 2.16C10.74 7.13 11.35 7 12 7zM2 4.27l2.28 2.28.46.46C3.08 8.3 1.78 10.02 1 12c1.73 4.39 6 7.5 11 7.5 1.55 0 3.03-.3 4.38-.84l.42.42L19.73 22 21 20.73 3.27 3 2 4.27zM7.53 9.8l1.55 1.55c-.05.21-.08.43-.08.65 0 1.66 1.34 3 3 3 .22 0 .44-.03.65-.08l1.55 1.55c-.67.33-1.41.53-2.2.53-2.76 0-5-2.24-5-5 0-.79.2-1.53.53-2.2zm4.31-.78l3.15 3.15.02-.16c0-1.66-1.34-3-3-3l-.17.01z" />
                                </svg>
                            </button>
                        </div>
                    </div>
                    
                <div class="forgot-password">
                        <a href="${frontendUrl}/forgot-password">Quên mật khẩu?</a>
                </div>
                    
                    <button type="submit" class="btn-primary" name="login" id="login-submit-btn">
                        <span id="login-btn-text">Đăng nhập</span>
                        <span id="login-btn-loading" style="display: none;">
                            <svg class="spinner" viewBox="0 0 24 24" style="width: 16px; height: 16px;">
                                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" fill="none"></circle>
                                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                            Đang xử lý...
                        </span>
                    </button>
                </form>
                <div class="divider">
                    <span>hoặc</span>
                </div>
                <div id="kc-social-providers">
                    <#if social.providers??>
                        <#list social.providers as p>
                            <a href="${p.loginUrl}" class="btn-social btn-${p.alias}">
                                <#if p.alias=="google">
                                    <svg class="google-icon" width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                                        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                                        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                                        <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                                        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                                    </svg>
                                    Đăng nhập bằng Google
                                </#if>
                            </a>
                        </#list>
                    </#if>
                </div>
                <div class="register-link">
                    Chưa có tài khoản? <a href="${frontendUrl}/register">Đăng ký ngay</a>
                </div>
            </div>
        </div>
    </div>
    
    <script src="${url.resourcesPath}/js/login.js"></script>
</body>

</html>
