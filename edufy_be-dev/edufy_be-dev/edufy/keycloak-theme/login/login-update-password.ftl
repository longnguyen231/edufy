<!DOCTYPE html>
<html lang="vi" class="update-pwd">

<head>
    <meta charset="utf-8">
    <meta name="robots" content="noindex, nofollow">
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>Đổi mật khẩu - Edufy</title>
    <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;600;700;900&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="${url.resourcesPath}/css/login-update-password.css">
</head>

<body>
    <div class="update-pwd-page">
        <div class="update-pwd-container">
            <div class="update-pwd-box">
                <header class="update-pwd-header">
                    <a href="${url.loginUrl}" class="update-pwd-brand">
                        <svg class="update-pwd-brand-icon" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M12 3L1 9l4 2.18v6L12 21l7-3.82v-6l2-1.09V17h2V9L12 3zm6.82 6L12 12.72 5.18 9 12 5.28 18.82 9zM17 15.99l-5 2.73-5-2.73v-3.72L12 15l5-2.73v3.72z" />
                        </svg>
                        <span class="update-pwd-brand-text">Edufy</span>
                    </a>
                    <h1 class="update-pwd-title">Đổi mật khẩu</h1>
                    <p class="update-pwd-subtitle">Vui lòng nhập mật khẩu mới của bạn</p>
                </header>
                <#if message?has_content>
                    <div class="pwd-alert pwd-alert-${message.type}" id="pwd-keycloak-message">
                        <span>
                            ${kcSanitize(message.summary)?no_esc}
                        </span>
                    </div>
                </#if>
                <div id="pwd-success-container" class="pwd-success-container" style="display: none;">
                    <div class="pwd-success-icon-wrapper">
                        <svg class="pwd-success-icon" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z" />
                        </svg>
                    </div>
                    <h2 class="pwd-success-title">Mật khẩu đã được cập nhật!</h2>
                    <p class="pwd-success-message">
                        Mật khẩu của bạn đã được thay đổi thành công. Bạn có thể đăng nhập bằng mật khẩu mới.
                    </p>
                    <div class="pwd-success-actions">
                        <a href="${url.loginUrl}" class="pwd-btn-primary" style="display: inline-block; text-decoration: none; text-align: center;">Đăng nhập ngay</a>
                    </div>
                </div>
                <div id="pwd-form-container">
                    <form id="update-password-form" class="update-pwd-form" action="${url.loginAction}" method="post">
                        <div class="pwd-form-group">
                            <label for="password-new">Mật khẩu mới</label>
                            <div class="pwd-input-wrapper">
                                <svg class="pwd-input-icon" viewBox="0 0 24 24" fill="currentColor">
                                    <path d="M18,8h-1V6c0-2.76-2.24-5-5-5S7,3.24,7,6v2H6c-1.1,0-2,0.9-2,2v10c0,1.1,0.9,2,2,2h12c1.1,0,2-0.9,2-2V10C20,8.9,19.1,8,18,8z M12,17c-1.1,0-2-0.9-2-2s0.9-2,2-2s2,0.9,2,2S13.1,17,12,17z M15.1,8H8.9V6c0-1.71,1.39-3.1,3.1-3.1s3.1,1.39,3.1,3.1V8z" />
                                </svg>
                                <input
                                    type="password"
                                    id="password-new"
                                    name="password-new"
                                    class="pwd-form-control"
                                    placeholder="Nhập mật khẩu mới"
                                    autocomplete="new-password"
                                    autofocus
                                    required>
                                <button type="button" class="pwd-toggle-btn" onclick="togglePassword('password-new')">
                                    <svg class="pwd-toggle-icon" id="pwd-toggle-icon-new" viewBox="0 0 24 24" fill="currentColor">
                                        <path d="M12,9A3,3 0 0,0 9,12A3,3 0 0,0 12,15A3,3 0 0,0 15,12A3,3 0 0,0 12,9M12,17A5,5 0 0,1 7,12A5,5 0 0,1 12,7A5,5 0 0,1 17,12A5,5 0 0,1 12,17M12,4.5C7,4.5 2.73,7.61 1,12C2.73,16.39 7,19.5 12,19.5C17,19.5 21.27,16.39 23,12C21.27,7.61 17,4.5 12,4.5Z" />
                                    </svg>
                                </button>
                            </div>
                            <div class="pwd-strength-meter">
                                <div class="pwd-strength-bar" id="pwd-strength-bar"></div>
                            </div>
                            <div class="pwd-strength-text" id="pwd-strength-text"></div>
                        </div>
                        <div class="pwd-form-group">
                            <label for="password-confirm">Xác nhận mật khẩu</label>
                            <div class="pwd-input-wrapper">
                                <svg class="pwd-input-icon" viewBox="0 0 24 24" fill="currentColor">
                                    <path d="M18,8h-1V6c0-2.76-2.24-5-5-5S7,3.24,7,6v2H6c-1.1,0-2,0.9-2,2v10c0,1.1,0.9,2,2,2h12c1.1,0,2-0.9,2-2V10C20,8.9,19.1,8,18,8z M12,17c-1.1,0-2-0.9-2-2s0.9-2,2-2s2,0.9,2,2S13.1,17,12,17z M15.1,8H8.9V6c0-1.71,1.39-3.1,3.1-3.1s3.1,1.39,3.1,3.1V8z" />
                                </svg>
                                <input
                                    type="password"
                                    id="password-confirm"
                                    name="password-confirm"
                                    class="pwd-form-control"
                                    placeholder="Nhập lại mật khẩu mới"
                                    autocomplete="new-password"
                                    required>
                                <button type="button" class="pwd-toggle-btn" onclick="togglePassword('password-confirm')">
                                    <svg class="pwd-toggle-icon" id="pwd-toggle-icon-confirm" viewBox="0 0 24 24" fill="currentColor">
                                        <path d="M12,9A3,3 0 0,0 9,12A3,3 0 0,0 12,15A3,3 0 0,0 15,12A3,3 0 0,0 12,9M12,17A5,5 0 0,1 7,12A5,5 0 0,1 12,7A5,5 0 0,1 17,12A5,5 0 0,1 12,17M12,4.5C7,4.5 2.73,7.61 1,12C2.73,16.39 7,19.5 12,19.5C17,19.5 21.27,16.39 23,12C21.27,7.61 17,4.5 12,4.5Z" />
                                    </svg>
                                </button>
                            </div>
                        </div>
                        <button type="submit" class="pwd-btn-primary" id="pwd-submit-btn">
                            <span id="pwd-btn-text">Cập nhật mật khẩu</span>
                            <span id="pwd-btn-loading" class="pwd-btn-loading" style="display: none;">
                                <svg class="pwd-loading-spinner" viewBox="0 0 24 24">
                                    <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" fill="none"></circle>
                                    <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                                Đang cập nhật...
                            </span>
                        </button>
                    </form>
                    <div class="back-to-login-update">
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
    <script src="${url.resourcesPath}/js/login-update-password.js"></script>
</body>
</html>