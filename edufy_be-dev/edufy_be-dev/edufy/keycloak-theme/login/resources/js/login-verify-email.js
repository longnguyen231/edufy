let verifyCountdownInterval;
let verifyResendCooldown = 60; 

function resendVerificationEmail() {
    const resendBtn = document.getElementById('verify-resend-btn');

    if (resendBtn.disabled) {
        return false;
    }
    showVerifyLoadingState();
    const form = document.getElementById('verify-resend-form');
    if (form) {
        form.submit();
    }

    startVerifyResendCountdown();

    return false;
}

function showVerifyLoadingState() {
    const resendBtn = document.getElementById('verify-resend-btn');

    if (resendBtn) {
        const originalText = resendBtn.innerHTML;
        resendBtn.innerHTML = `
                    <svg class="verify-spinner" viewBox="0 0 24 24">
                        <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" fill="none"></circle>
                        <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Đang gửi...
                `;
        setTimeout(() => {
            resendBtn.innerHTML = originalText;
        }, 2000);
    }
}

function startVerifyResendCountdown() {
    const resendBtn = document.getElementById('verify-resend-btn');
    const countdownSpan = document.getElementById('verify-resend-countdown');
    let timeLeft = verifyResendCooldown;
    resendBtn.disabled = true;
    resendBtn.classList.add('verify-btn-disabled');
    countdownSpan.textContent = `(${timeLeft}s)`;

    verifyCountdownInterval = setInterval(() => {
        timeLeft--;

        if (timeLeft > 0) {
            countdownSpan.textContent = `(${timeLeft}s)`;
        } else {
            clearInterval(verifyCountdownInterval);
            countdownSpan.textContent = '';
            resendBtn.disabled = false;
            resendBtn.classList.remove('verify-btn-disabled');
        }
    }, 1000);
}

document.addEventListener('DOMContentLoaded', function () {
    const keycloakMessage = document.getElementById('verify-keycloak-message');
    if (keycloakMessage) {
        const messageText = keycloakMessage.textContent.toLowerCase();
        if (messageText.includes('sent') ||
            messageText.includes('resent') ||
            messageText.includes('đã gửi') ||
            messageText.includes('gửi lại')) {
            startVerifyResendCountdown();
            keycloakMessage.className = 'verify-alert verify-alert-success';
        }
    }
    startVerifyResendCountdown();
});