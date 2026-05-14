const togglePassword = () => {
    const passwordInput = document.getElementById('password');
    const eyeOpen = document.getElementById('eye-open');
    const eyeClosed = document.getElementById('eye-closed');
    if (passwordInput.type === 'password') {
        passwordInput.type = 'text';
        eyeOpen.style.display = 'none';
        eyeClosed.style.display = 'block';
    } else {
        passwordInput.type = 'password';
        eyeOpen.style.display = 'block';
        eyeClosed.style.display = 'none';
    }
};

document.addEventListener('DOMContentLoaded', function() {
    const loginForm = document.getElementById('kc-form-login');
    const submitBtn = document.getElementById('login-submit-btn');
    const btnText = document.getElementById('login-btn-text');
    const btnLoading = document.getElementById('login-btn-loading');
    const showFieldError = (input, message) => {
        if (!input) return;
        input.classList.add('error');
        const formGroup = input.closest('.form-group') || input.parentElement.parentElement;
        if (!formGroup) return;
        let errorEl = formGroup.querySelector('.field-error');
        if (!errorEl) {
            errorEl = document.createElement('span');
            errorEl.className = 'field-error';
            formGroup.appendChild(errorEl);
        }
        errorEl.textContent = message;
    };



    const clearFieldError = (input) => {
        if (!input) return;
        input.classList.remove('error');

        const formGroup = input.closest('.form-group');
        const errorEl = formGroup.querySelector('.field-error');
        if (errorEl) {
            errorEl.remove();
        }
    };


    const enableButton = () => {
        if (submitBtn && btnText && btnLoading) {
            submitBtn.disabled = false;
            btnText.style.display = 'inline-block';
            btnLoading.style.display = 'none';
        }
    };

    const disableButton = () => {
        if (submitBtn && btnText && btnLoading) {
            submitBtn.disabled = true;
            btnText.style.display = 'none';
            btnLoading.style.display = 'inline-flex';
        }
    };

    const referrer = document.referrer;
    if (referrer && referrer.includes('reset-credentials')) {
        const errorMessage = document.getElementById('login-error-message');
        if (errorMessage) {
            errorMessage.style.display = 'none';
        }
    }
    const successMessage = document.getElementById('login-success-message');
    const infoMessage = document.getElementById('login-info-message');
    if (successMessage) {
        setTimeout(() => {
            successMessage.style.transition = 'opacity 0.5s ease';
            successMessage.style.opacity = '0';
            setTimeout(() => {
                successMessage.style.display = 'none';
            }, 500);
        }, 5000);
    }

    if (infoMessage) {
        setTimeout(() => {
            infoMessage.style.transition = 'opacity 0.5s ease';
            infoMessage.style.opacity = '0';
            setTimeout(() => {
                infoMessage.style.display = 'none';
            }, 500);
        }, 5000);
    }

    if (loginForm) {
        loginForm.addEventListener('submit', function(e) {
            e.preventDefault();
            const username = document.getElementById('username');
            const password = document.getElementById('password');
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^\w\s]).{8,}$/;
            let hasError = false;
            clearFieldError(username);
            clearFieldError(password);
            if (!username.value.trim()) {
                showFieldError(username, 'Vui lòng nhập email.');
                hasError = true;
            } else if (!emailRegex.test(username.value.trim())) {
                showFieldError(username, 'Email không hợp lệ.');
                hasError = true;
            }
            if (!password.value) {
                showFieldError(password, 'Vui lòng nhập mật khẩu.');
                hasError = true;
            } else if (!passwordRegex.test(password.value)) {
                showFieldError(
                    password,
                    'Mật khẩu phải có tối thiểu 8 ký tự, bao gồm chữ hoa, chữ thường, số và ký tự đặc biệt.'
                );
                hasError = true;
            }
            if (hasError) {
                enableButton();
                return;
            }
            disableButton();
            loginForm.submit();
        });
    }


    const usernameInput = document.getElementById('username');
    const passwordInput = document.getElementById('password');

    if (usernameInput) {
        usernameInput.addEventListener('input', function() {
            clearFieldError(this);
        });

        usernameInput.addEventListener('invalid', function(e) {
            e.preventDefault();
            this.classList.add('error');
        });
    }

    if (passwordInput) {
        passwordInput.addEventListener('input', function() {
            clearFieldError(this);
        });

        passwordInput.addEventListener('invalid', function(e) {
            e.preventDefault();
            this.classList.add('error');
        });
    }

    const inputs = document.querySelectorAll('.form-control');
    inputs.forEach((input, index) => {
        input.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                if (index < inputs.length - 1) {
                    inputs[index + 1].focus();
                } else {
                    const form = document.getElementById('kc-form-login');
                    if (form) {
                        form.requestSubmit();
                    }
                }
            }
        });
    });
});

const style = document.createElement('style');
style.textContent = `
    .alert {
        animation: slideInDown 0.3s ease;
    }
    
    @keyframes slideInDown {
        from {
            transform: translateY(-20px);
            opacity: 0;
        }
        to {
            transform: translateY(0);
            opacity: 1;
        }
    }
    
    .form-control.error {
        border-color: #ef4444;
    }
    
    .form-control.error:focus {
        box-shadow: 0 0 0 3px rgba(239, 68, 68, 0.1);
    }

    .field-error {
        display: block;
        font-size: 12px;
        margin-top: 4px;
        color: #ef4444;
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
    
    #login-btn-loading {
        display: inline-flex;
        align-items: center;
        justify-content: center;
    }
    
    .btn-primary:disabled {
        opacity: 0.7;
        cursor: not-allowed;
    }
    
    .alert-info {
        background-color: #EBF8FF;
        border-color: #90CDF4;
        color: #2C5282;
    }
`;
document.head.appendChild(style);
