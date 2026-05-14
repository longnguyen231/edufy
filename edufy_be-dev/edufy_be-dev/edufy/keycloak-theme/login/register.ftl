<!DOCTYPE html>
<html lang="vi" class="register-pf">

<head>
    <meta charset="utf-8">
    <meta name="robots" content="noindex, nofollow">
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>Đăng ký - Edufy</title>
    <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;600;700;900&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="${url.resourcesPath}/css/register.css">
</head>

<body>
    <div class="register-pf-page">
        <div class="register-pf-container">
            <div class="register-pf-box">
                <header class="register-pf-header">
                    <a href="#" class="register-pf-brand">
                        <svg class="register-pf-brand-icon" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M12 3L1 9l4 2.18v6L12 21l7-3.82v-6l2-1.09V17h2V9L12 3zm6.82 6L12 12.72 5.18 9 12 5.28 18.82 9zM17 15.99l-5 2.73-5-2.73v-3.72L12 15l5-2.73v3.72z" />
                        </svg>
                        <span class="register-pf-brand-text">Edufy</span>
                    </a>
                    <h1 class="register-pf-title">Đăng ký</h1>
                    <p class="register-pf-subtitle">Tạo tài khoản để bắt đầu học tập</p>
                </header>
                <form id="kc-form-register" action="${url.registrationAction}" method="post">
                    <div class="form-row">
                        <div class="form-group">
                            <label for="firstName" class="${properties.kcLabelClass!''}">
                                Tên
                                <span class="required">*</span>
                            </label>
                            <div class="input-wrapper">
                                <svg class="input-icon" viewBox="0 0 24 24" fill="currentColor">
                                    <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
                                </svg>
                                <input
                                    type="text"
                                    id="firstName"
                                    name="firstName"
                                    class="form-control${messagesPerField.existsError('firstName')?then(' error', '')}"
                                    value="${(register.formData.firstName!'')}"
                                    autocomplete="given-name"
                                    tabindex="${realm.registrationEmailAsUsername?then('1', '2')}" />
                            </div>
                            <#if messagesPerField.existsError('firstName')>
                                <span id="input-error-firstname" class="error-message" aria-live="polite">
                                    ${kcSanitize(messagesPerField.get('firstName'))?no_esc}
                                </span>
                            </#if>
                        </div>
                        <div class="form-group">
                            <label for="lastName" class="${properties.kcLabelClass!''}">
                                Họ và tên đệm
                                <span class="required">*</span>
                            </label>
                            <div class="input-wrapper">
                                <svg class="input-icon" viewBox="0 0 24 24" fill="currentColor">
                                    <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
                                </svg>
                                <input
                                    type="text"
                                    id="lastName"
                                    name="lastName"
                                    class="form-control${messagesPerField.existsError('lastName')?then(' error', '')}"
                                    value="${(register.formData.lastName!'')}"
                                    autocomplete="family-name"
                                    tabindex="${realm.registrationEmailAsUsername?then('2', '3')}" />
                            </div>
                            <#if messagesPerField.existsError('lastName')>
                                <span id="input-error-lastname" class="error-message" aria-live="polite">
                                    ${kcSanitize(messagesPerField.get('lastName'))?no_esc}
                                </span>
                            </#if>
                        </div>
                    </div>
                    <div class="form-group">
                        <label for="email" class="${properties.kcLabelClass!''}">
                            ${msg("email")}
                            <span class="required">*</span>
                        </label>
                        <div class="input-wrapper">
                            <svg class="input-icon" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z" />
                            </svg>
                            <input
                                type="email"
                                id="email"
                                name="email"
                                class="form-control <#if messagesPerField.existsError('email')>error</#if>"
                                value="${(register.formData.email!'')}"
                                autocomplete="email"
                                tabindex="1" />
                        </div>
                        <#if messagesPerField.existsError('email')>
                            <span id="input-error-email" class="error-message" aria-live="polite">
                                ${kcSanitize(messagesPerField.get('email'))?no_esc}
                            </span>
                        </#if>
                    </div>
                    <#if !realm.registrationEmailAsUsername>
                        <div class="form-group">
                            <label for="username" class="${properties.kcLabelClass!''}">
                                Tên đăng nhập
                                <span class="required">*</span>
                            </label>
                            <div class="input-wrapper">
                                <svg class="input-icon" viewBox="0 0 24 24" fill="currentColor">
                                    <path d="M12 2C13.1 2 14 2.9 14 4C14 5.1 13.1 6 12 6C10.9 6 10 5.1 10 4C10 2.9 10.9 2 12 2ZM21 9V7L15 1H5C3.89 1 3 1.89 3 3V21C3 22.11 3.89 23 5 23H19C20.11 23 21 22.11 21 21V9M19 9H14V4H5V21H19V9Z" />
                                </svg>
                                <input
                                    type="text"
                                    id="username"
                                    name="username"
                                    class="form-control <#if messagesPerField.existsError('username')>error</#if>"
                                    value="${(register.formData.username!'')}"
                                    autocomplete="username"
                                    tabindex="1" />
                            </div>
                            <#if messagesPerField.existsError('username')>
                                <span id="input-error-username" class="error-message" aria-live="polite">
                                    ${kcSanitize(messagesPerField.get('username'))?no_esc}
                                </span>
                            </#if>
                        </div>
                    </#if>
                    <#if passwordRequired??>
                        <div class="form-group">
                            <label for="password" class="${properties.kcLabelClass!''}">
                                Mật khẩu
                                <span class="required">*</span>
                            </label>
                            <div class="input-wrapper password-wrapper">
                                <svg class="input-icon" viewBox="0 0 24 24" fill="currentColor">
                                    <path d="M18,8h-1V6c0-2.76-2.24-5-5-5S7,3.24,7,6v2H6c-1.1,0-2,0.9-2,2v10c0,1.1,0.9,2,2,2h12c1.1,0,2-0.9,2-2V10C20,8.9,19.1,8,18,8z M12,17c-1.1,0-2-0.9-2-2s0.9-2,2-2s2,0.9,2,2S13.1,17,12,17z M15.1,8H8.9V6c0-1.71,1.39-3.1,3.1-3.1s3.1,1.39,3.1,3.1V8z" />
                                </svg>
                                <input
                                    type="password"
                                    id="password"
                                    name="password"
                                    class="form-control${messagesPerField.existsError('password')?then(' error', '')}"
                                    autocomplete="new-password"
                                    tabindex="${realm.registrationEmailAsUsername?then('3', '4')}" />
                                <button type="button" class="password-toggle" onclick="togglePassword('password')">
                                    <svg id="eye-open-password" viewBox="0 0 24 24" fill="currentColor" style="width: 20px; height: 20px;">
                                        <path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z" />
                                    </svg>
                                    <svg id="eye-closed-password" viewBox="0 0 24 24" fill="currentColor" style="width: 20px; height: 20px; display: none;">
                                        <path d="M12 7c2.76 0 5 2.24 5 5 0 .65-.13 1.26-.36 1.83l2.92 2.92c1.51-1.26 2.7-2.89 3.43-4.75-1.73-4.39-6-7.5-11-7.5-1.4 0-2.74.25-3.98.7l2.16 2.16C10.74 7.13 11.35 7 12 7zM2 4.27l2.28 2.28.46.46C3.08 8.3 1.78 10.02 1 12c1.73 4.39 6 7.5 11 7.5 1.55 0 3.03-.3 4.38-.84l.42.42L19.73 22 21 20.73 3.27 3 2 4.27zM7.53 9.8l1.55 1.55c-.05.21-.08.43-.08.65 0 1.66 1.34 3 3 3 .22 0 .44-.03.65-.08l1.55 1.55c-.67.33-1.41.53-2.2.53-2.76 0-5-2.24-5-5 0-.79.2-1.53.53-2.2zm4.31-.78l3.15 3.15.02-.16c0-1.66-1.34-3-3-3l-.17.01z" />
                                    </svg>
                                </button>
                            </div>
                            <#if messagesPerField.existsError('password')>
                                <span id="input-error-password" class="error-message" aria-live="polite">
                                    ${kcSanitize(messagesPerField.get('password'))?no_esc}
                                </span>
                            </#if>
                        </div>
                        <div class="form-group">
                            <label for="password-confirm" class="${properties.kcLabelClass!''}">
                                Nhập lại mật khẩu
                                <span class="required">*</span>
                            </label>
                            <div class="input-wrapper password-wrapper">
                                <svg class="input-icon" viewBox="0 0 24 24" fill="currentColor">
                                    <path d="M18,8h-1V6c0-2.76-2.24-5-5-5S7,3.24,7,6v2H6c-1.1,0-2,0.9-2,2v10c0,1.1,0.9,2,2,2h12c1.1,0,2-0.9,2-2V10C20,8.9,19.1,8,18,8z M12,17c-1.1,0-2-0.9-2-2s0.9-2,2-2s2,0.9,2,2S13.1,17,12,17z M15.1,8H8.9V6c0-1.71,1.39-3.1,3.1-3.1s3.1,1.39,3.1,3.1V8z" />
                                </svg>
                                <input
                                    type="password"
                                    id="password-confirm"
                                    name="password-confirm"
                                    class="form-control${messagesPerField.existsError('password-confirm')?then(' error', '')}"
                                    autocomplete="new-password"
                                    tabindex="${realm.registrationEmailAsUsername?then('4', '5')}" />
                                <button type="button" class="password-toggle" onclick="togglePassword('password-confirm')">
                                    <svg id="eye-open-confirm" viewBox="0 0 24 24" fill="currentColor" style="width: 20px; height: 20px;">
                                        <path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z" />
                                    </svg>
                                    <svg id="eye-closed-confirm" viewBox="0 0 24 24" fill="currentColor" style="width: 20px; height: 20px; display: none;">
                                        <path d="M12 7c2.76 0 5 2.24 5 5 0 .65-.13 1.26-.36 1.83l2.92 2.92c1.51-1.26 2.7-2.89 3.43-4.75-1.73-4.39-6-7.5-11-7.5-1.4 0-2.74.25-3.98.7l2.16 2.16C10.74 7.13 11.35 7 12 7zM2 4.27l2.28 2.28.46.46C3.08 8.3 1.78 10.02 1 12c1.73 4.39 6 7.5 11 7.5 1.55 0 3.03-.3 4.38-.84l.42.42L19.73 22 21 20.73 3.27 3 2 4.27zM7.53 9.8l1.55 1.55c-.05.21-.08.43-.08.65 0 1.66 1.34 3 3 3 .22 0 .44-.03.65-.08l1.55 1.55c-.67.33-1.41.53-2.2.53-2.76 0-5-2.24-5-5 0-.79.2-1.53.53-2.2zm4.31-.78l3.15 3.15.02-.16c0-1.66-1.34-3-3-3l-.17.01z" />
                                    </svg>
                                </button>
                            </div>
                            <#if messagesPerField.existsError('password-confirm')>
                                <span id="input-error-password-confirm" class="error-message" aria-live="polite">
                                    ${kcSanitize(messagesPerField.get('password-confirm'))?no_esc}
                                </span>
                            </#if>
                        </div>
                    </#if>
                    <#if recaptchaRequired??>
                        <div class="form-group">
                            <div class="${properties.kcInputWrapperClass!''}">
                                <div class="g-recaptcha" data-size="compact" data-sitekey="${recaptchaSiteKey}"></div>
                            </div>
                        </div>
                    </#if>
                    <div class="form-group">
                        <div id="kc-form-buttons" class="${properties.kcFormButtonsClass!''}">
                            <input class="btn-primary" type="submit" value="Đăng ký" tabindex="6" />
                        </div>
                    </div>
                </form>
                <div class="divider">
                    <span>hoặc</span>
                </div>
                <#if social.providers??>
                    <div id="kc-social-providers" class="${properties.kcFormSocialAccountSectionClass!''}">
                        <#list social.providers as p>
                            <a href="${p.loginUrl}" class="btn-google" id="social-${p.alias}">
                                <#if p.alias="google">
                                    <svg class="google-icon" width="20" height="20" viewBox="0 0 24 24">
                                        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                                        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                                        <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                                        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                                    </svg>
                                    Đăng ký bằng Google
                                    <#else>
                                        <span class="${properties.kcFormSocialAccountNameClass!''} kc-social-icon-text">
                                            ${p.displayName!''}
                                        </span>
                                </#if>
                            </a>
                        </#list>
                    </div>
                </#if>
                <div class="register-link">
                    Đã có tài khoản? <a href="${url.loginUrl}">Đăng nhập ngay</a>
                </div>
            </div>
        </div>
    </div>
    <script src="${url.resourcesPath}/js/register.js"></script>
</body>
</html>