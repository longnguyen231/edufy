<!DOCTYPE html>
<html lang="vi" class="expired-page">

<head>
    <meta charset="utf-8">
    <meta name="robots" content="noindex, nofollow">
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>Phiên đăng nhập hết hạn - Edufy</title>
    <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;600;700;900&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="${url.resourcesPath}/css/login-expired.css">
</head>

<body>
    <div class="expired-session-page">
        <div class="expired-session-container">
            <div class="expired-session-box">
                <header class="expired-session-header">
                    <a href="${url.loginUrl}" class="expired-session-brand">
                        <svg class="expired-session-brand-icon" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M12 3L1 9l4 2.18v6L12 21l7-3.82v-6l2-1.09V17h2V9L12 3zm6.82 6L12 12.72 5.18 9 12 5.28 18.82 9zM17 15.99l-5 2.73-5-2.73v-3.72L12 15l5-2.73v3.72z" />
                        </svg>
                        <span class="expired-session-brand-text">Edufy</span>
                    </a>
                    <h1 class="expired-session-title">Phiên đăng nhập hết hạn</h1>
                    <p class="expired-session-subtitle">Phiên làm việc của bạn đã hết hạn, vui lòng đăng nhập lại</p>
                </header>
                <!-- Hiển thị message từ Keycloak -->
                <#if message?has_content>
                    <div class="expired-alert expired-alert-${message.type}" id="expired-keycloak-message">
                        <span>
                            ${kcSanitize(message.summary)?no_esc}
                        </span>
                    </div>
                </#if>
                <!-- Expired icon -->
                <div class="expired-session-icon-wrapper">
                    <svg class="expired-session-icon" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zM12.5 7H11v6l5.25 3.15.75-1.23-4.5-2.67z" />
                    </svg>
                </div>
                <!-- Main message -->
                <div class="expired-session-message">
                    <p>
                        Phiên đăng nhập của bạn đã hết hạn để đảm bảo an toàn.
                        <br>
                        <span class="expired-session-highlight">Vui lòng đăng nhập lại để tiếp tục</span>
                    </p>
                </div>
                <!-- Instructions -->
                <div class="expired-instructions">
                    <div class="expired-instructions-title">Lý do phiên hết hạn:</div>
                    <ul class="expired-instructions-list">
                        <li>Không hoạt động trong thời gian dài</li>
                        <li>Để đảm bảo tính bảo mật của tài khoản</li>
                        <li>Phiên làm việc đã vượt quá thời hạn cho phép</li>
                        <li>Cần xác thực lại danh tính</li>
                    </ul>
                </div>
            </div>
        </div>
    </div>
    <script src="${url.resourcesPath}/js/login-expired.js"></script>
</body>

</html>