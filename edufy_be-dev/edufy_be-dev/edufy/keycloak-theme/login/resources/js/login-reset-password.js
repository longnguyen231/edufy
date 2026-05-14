// Biến toàn cục để quản lý countdown
let countdownInterval;
let resendCooldown = 10; // 10 giây cooldown

// Hàm xử lý khi form được submit thành công
function handleFormSubmitSuccess() {
    // Ẩn form container
    document.getElementById('form-container').style.display = 'none';

    // Hiển thị success container
    document.getElementById('success-container').style.display = 'block';

    // Bắt đầu countdown cho nút gửi lại
    startResendCountdown();
}

// Hàm bắt đầu đếm ngược cho nút gửi lại email
function startResendCountdown() {
    const resendBtn = document.querySelector('.btn-secondary');
    const countdownSpan = document.getElementById('resend-countdown');
    let timeLeft = resendCooldown;

    // Disable nút trong lúc đếm ngược
    resendBtn.disabled = true;
    resendBtn.classList.add('btn-disabled');

    // Hiển thị countdown
    countdownSpan.textContent = `(${timeLeft}s)`;

    countdownInterval = setInterval(() => {
        timeLeft--;

        if (timeLeft > 0) {
            countdownSpan.textContent = `(${timeLeft}s)`;
        } else {
            // Kết thúc countdown
            clearInterval(countdownInterval);
            countdownSpan.textContent = '';
            resendBtn.disabled = false;
            resendBtn.classList.remove('btn-disabled');
        }
    }, 1000);
}

// Hàm reset form để gửi lại email
function resetForm() {
    const resendBtn = document.querySelector('.btn-secondary');

    // Nếu nút đang bị disabled (đang trong cooldown), không làm gì
    if (resendBtn.disabled) {
        return false;
    }

    // Ẩn success container
    document.getElementById('success-container').style.display = 'none';

    // Hiển thị lại form container
    document.getElementById('form-container').style.display = 'block';

    // Clear interval nếu còn
    if (countdownInterval) {
        clearInterval(countdownInterval);
    }

    // Focus vào input
    document.getElementById('username').focus();

    // KHÔNG submit form, chỉ reset giao diện
    return false;
}

// Hàm gửi lại email (thực sự submit form)
function resendEmail() {
    const resendBtn = document.querySelector('.btn-secondary');

    // Nếu nút đang bị disabled (đang trong cooldown), không làm gì
    if (resendBtn.disabled) {
        return false;
    }

    // Submit form để gửi lại email
    const form = document.getElementById('forgot-password-form');
    if (form) {
        // Hiển thị loading state
        showLoadingState();

        // Submit form
        form.submit();
    }

    return false;
}

// Hàm hiển thị loading state
function showLoadingState() {
    const submitBtn = document.getElementById('submit-btn');
    const btnText = document.getElementById('btn-text');
    const btnLoading = document.getElementById('btn-loading');

    if (submitBtn && btnText && btnLoading) {
        submitBtn.disabled = true;
        btnText.style.display = 'none';
        btnLoading.style.display = 'inline-flex';
    }
}

// Xử lý khi DOM loaded
document.addEventListener('DOMContentLoaded', function () {
    const form = document.getElementById('forgot-password-form');
    const keycloakMessage = document.getElementById('keycloak-message');

    // Kiểm tra nếu có message success từ Keycloak
    if (keycloakMessage) {
        const messageText = keycloakMessage.textContent.toLowerCase();

        // Nếu message chứa từ khóa thành công (tuỳ vào message của Keycloak)
        if (messageText.includes('success') ||
            messageText.includes('sent') ||
            messageText.includes('email') ||
            messageText.includes('thành công') ||
            messageText.includes('đã gửi')) {

            // Tự động chuyển sang màn hình success
            handleFormSubmitSuccess();

            // Ẩn keycloak message sau khi đã xử lý
            keycloakMessage.style.display = 'none';
        }
    }

    // Xử lý form submit
    if (form) {
        form.addEventListener('submit', function (e) {
            // Hiển thị loading state
            showLoadingState();

            // Cho phép form submit bình thường (Keycloak sẽ xử lý)
            // Không cần e.preventDefault()
        });
    }

    // Xử lý input validation
    const usernameInput = document.getElementById('username');
    if (usernameInput) {
        usernameInput.addEventListener('invalid', function (e) {
            e.preventDefault();
            this.classList.add('error');

            // Custom validation message
            if (this.value.trim() === '') {
                this.setCustomValidity('Vui lòng nhập email hoặc tên đăng nhập');
            } else {
                this.setCustomValidity('');
            }
        });

        usernameInput.addEventListener('input', function () {
            this.classList.remove('error');
            this.setCustomValidity('');
        });
    }
});

// CSS bổ sung cho button disabled state
const style = document.createElement('style');
style.textContent = `
    .btn-disabled {
        opacity: 0.6;
        cursor: not-allowed !important;
    }
    
    .btn-disabled:hover {
        transform: none !important;
    }
    
    #resend-countdown {
        margin-left: 5px;
        font-weight: normal;
    }
    
    .spinner {
        animation: spin 1s linear infinite;
        width: 16px;
        height: 16px;
        margin-right: 8px;
    }
    
    @keyframes spin {
        from { transform: rotate(0deg); }
        to { transform: rotate(360deg); }
    }
    
    #btn-loading {
        display: inline-flex;
        align-items: center;
    }
    
    .form-control.error {
        border-color: #ef4444;
    }
    
    .form-control.error:focus {
        box-shadow: 0 0 0 3px rgba(239, 68, 68, 0.1);
    }
`;
document.head.appendChild(style);