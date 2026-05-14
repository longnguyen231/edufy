let expiredCountdownInterval;
let expiredRestartCooldown = 60; 

function restartLogin() {
    const restartBtn = document.getElementById('expired-restart-btn');

    if (restartBtn.disabled) {
        return false;
    }
    showExpiredLoadingState();
    const form = document.getElementById('expired-restart-form');
    if (form) {
        form.submit();
    }

    startExpiredRestartCountdown();

    return false;
}

function continueLogin() {
    showExpiredLoadingState();
    if (typeof url !== 'undefined' && url.loginUrl) {
        window.location.href = url.loginUrl;
    } else {
        window.location.reload();
    }
}

function showExpiredLoadingState() {
    const restartBtn = document.getElementById('expired-restart-btn');

    if (restartBtn) {
        const originalText = restartBtn.innerHTML;
        restartBtn.innerHTML = `
                    <svg class="expired-spinner" viewBox="0 0 24 24">
                        <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" fill="none"></circle>
                        <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Đang xử lý...
                `;
        setTimeout(() => {
            restartBtn.innerHTML = originalText;
        }, 2000);
    }
}

function startExpiredRestartCountdown() {
    const restartBtn = document.getElementById('expired-restart-btn');
    const countdownSpan = document.getElementById('expired-restart-countdown');
    let timeLeft = expiredRestartCooldown;
    restartBtn.disabled = true;
    restartBtn.classList.add('expired-btn-disabled');
    if (countdownSpan) {
        countdownSpan.textContent = `(${timeLeft}s)`;
    }

    expiredCountdownInterval = setInterval(() => {
        timeLeft--;

        if (timeLeft > 0) {
            if (countdownSpan) {
                countdownSpan.textContent = `(${timeLeft}s)`;
            }
        } else {
            clearInterval(expiredCountdownInterval);
            if (countdownSpan) {
                countdownSpan.textContent = '';
            }
            restartBtn.disabled = false;
            restartBtn.classList.remove('expired-btn-disabled');
        }
    }, 1000);
}

document.addEventListener('DOMContentLoaded', function () {
    const keycloakMessage = document.getElementById('expired-keycloak-message');
    if (keycloakMessage) {
        const messageText = keycloakMessage.textContent.toLowerCase();
        if (messageText.includes('expired') ||
            messageText.includes('timeout') ||
            messageText.includes('hết hạn') ||
            messageText.includes('đã hết')) {
            keycloakMessage.className = 'expired-alert expired-alert-error';
        }
    }
    
    // Auto focus vào nút đăng nhập lại sau 3 giây
    setTimeout(() => {
        const restartBtn = document.getElementById('expired-restart-btn');
        if (restartBtn) {
            restartBtn.focus();
        }
    }, 3000);
});