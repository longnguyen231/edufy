// Hàm toggle password visibility
function togglePassword(fieldId) {
    const passwordInput = document.getElementById(fieldId);
    let eyeOpen, eyeClosed;
    
    if (fieldId === 'password') {
        eyeOpen = document.getElementById('eye-open-password');
        eyeClosed = document.getElementById('eye-closed-password');
    } else if (fieldId === 'password-confirm') {
        eyeOpen = document.getElementById('eye-open-confirm');
        eyeClosed = document.getElementById('eye-closed-confirm');
    }
    
    if (passwordInput && eyeOpen && eyeClosed) {
        if (passwordInput.type === 'password') {
            passwordInput.type = 'text';
            eyeOpen.style.display = 'none';
            eyeClosed.style.display = 'block';
        } else {
            passwordInput.type = 'password';
            eyeOpen.style.display = 'block';
            eyeClosed.style.display = 'none';
        }
    }
}

// Hàm validate email
function validateEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
}

// Hàm validate password strength
function validatePasswordStrength(password) {
    const minLength = 8;
    const hasUpperCase = /[A-Z]/.test(password);
    const hasLowerCase = /[a-z]/.test(password);
    const hasNumbers = /\d/.test(password);
    const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);
    
    if (password.length < minLength) {
        return { valid: false, message: 'Mật khẩu phải có ít nhất 8 ký tự' };
    }
    
    // Có thể thêm các điều kiện khác nếu cần
    if (!hasUpperCase || !hasLowerCase) {
        return { valid: false, message: 'Mật khẩu phải có cả chữ hoa và chữ thường' };
    }
    
    if (!hasNumbers) {
        return { valid: false, message: 'Mật khẩu phải có ít nhất một số' };
    }
    
    return { valid: true, message: '' };
}

// Hàm hiển thị/ẩn error message
function showError(inputId, message) {
    const input = document.getElementById(inputId);
    const existingError = document.getElementById(`dynamic-error-${inputId}`);
    
    if (input) {
        input.classList.add('error');
        
        if (!existingError && message) {
            const errorSpan = document.createElement('span');
            errorSpan.id = `dynamic-error-${inputId}`;
            errorSpan.className = 'error-message dynamic-error';
            errorSpan.textContent = message;
            errorSpan.setAttribute('aria-live', 'polite');
            
            // Thêm error message sau input wrapper
            const inputWrapper = input.closest('.input-wrapper');
            if (inputWrapper && inputWrapper.parentNode) {
                inputWrapper.parentNode.insertBefore(errorSpan, inputWrapper.nextSibling);
            }
        }
    }
}

// Hàm clear error message
function clearError(inputId) {
    const input = document.getElementById(inputId);
    const dynamicError = document.getElementById(`dynamic-error-${inputId}`);
    
    if (input) {
        input.classList.remove('error');
    }
    
    if (dynamicError) {
        dynamicError.remove();
    }
}

// Xử lý khi DOM loaded
document.addEventListener('DOMContentLoaded', function() {
    const registerForm = document.getElementById('kc-form-register');
    const submitBtn = registerForm ? registerForm.querySelector('input[type="submit"]') : null;
    
    // Tạo loading button template
    if (submitBtn) {
        const submitBtnParent = submitBtn.parentNode;
        const btnWrapper = document.createElement('div');
        btnWrapper.className = 'submit-btn-wrapper';
        
        // Wrap submit button
        submitBtnParent.insertBefore(btnWrapper, submitBtn);
        btnWrapper.appendChild(submitBtn);
        
        // Thêm loading state element
        const loadingState = document.createElement('button');
        loadingState.className = 'btn-primary btn-loading';
        loadingState.type = 'button';
        loadingState.style.display = 'none';
        loadingState.disabled = true;
        loadingState.innerHTML = `
            <svg class="spinner" viewBox="0 0 24 24" style="width: 20px; height: 20px;">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" fill="none"></circle>
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            <span>Đang xử lý...</span>
        `;
        btnWrapper.appendChild(loadingState);
    }
    
    // Real-time validation cho các input
    const firstName = document.getElementById('firstName');
    const lastName = document.getElementById('lastName');
    const email = document.getElementById('email');
    const username = document.getElementById('username');
    const password = document.getElementById('password');
    const passwordConfirm = document.getElementById('password-confirm');
    
    // Validate First Name
    if (firstName) {
        firstName.addEventListener('blur', function() {
            if (this.value.trim() === '') {
                showError('firstName', 'Vui lòng nhập tên');
            } else if (this.value.trim().length < 2) {
                showError('firstName', 'Tên phải có ít nhất 2 ký tự');
            } else {
                clearError('firstName');
            }
        });
        
        firstName.addEventListener('input', function() {
            if (this.value.trim().length >= 2) {
                clearError('firstName');
            }
        });
    }
    
    // Validate Last Name
    if (lastName) {
        lastName.addEventListener('blur', function() {
            if (this.value.trim() === '') {
                showError('lastName', 'Vui lòng nhập họ và tên đệm');
            } else if (this.value.trim().length < 2) {
                showError('lastName', 'Họ và tên đệm phải có ít nhất 2 ký tự');
            } else {
                clearError('lastName');
            }
        });
        
        lastName.addEventListener('input', function() {
            if (this.value.trim().length >= 2) {
                clearError('lastName');
            }
        });
    }
    
    // Validate Email
    if (email) {
        email.addEventListener('blur', function() {
            if (this.value.trim() === '') {
                showError('email', 'Vui lòng nhập email');
            } else if (!validateEmail(this.value)) {
                showError('email', 'Email không đúng định dạng');
            } else {
                clearError('email');
            }
        });
        
        email.addEventListener('input', function() {
            if (validateEmail(this.value)) {
                clearError('email');
            }
        });
    }
    
    // Validate Username
    if (username) {
        username.addEventListener('blur', function() {
            if (this.value.trim() === '') {
                showError('username', 'Vui lòng nhập tên đăng nhập');
            } else if (this.value.trim().length < 3) {
                showError('username', 'Tên đăng nhập phải có ít nhất 3 ký tự');
            } else if (!/^[a-zA-Z0-9._-]+$/.test(this.value)) {
                showError('username', 'Tên đăng nhập chỉ được chứa chữ cái, số và ._-');
            } else {
                clearError('username');
            }
        });
        
        username.addEventListener('input', function() {
            if (this.value.trim().length >= 3 && /^[a-zA-Z0-9._-]+$/.test(this.value)) {
                clearError('username');
            }
        });
    }
    
    // Validate Password
    if (password) {
        password.addEventListener('blur', function() {
            if (this.value === '') {
                showError('password', 'Vui lòng nhập mật khẩu');
            } else {
                const validation = validatePasswordStrength(this.value);
                if (!validation.valid) {
                    showError('password', validation.message);
                } else {
                    clearError('password');
                }
            }
            
            // Check password confirm if it has value
            if (passwordConfirm && passwordConfirm.value) {
                if (this.value !== passwordConfirm.value) {
                    showError('password-confirm', 'Mật khẩu không khớp');
                } else {
                    clearError('password-confirm');
                }
            }
        });
        
        password.addEventListener('input', function() {
            const validation = validatePasswordStrength(this.value);
            if (validation.valid) {
                clearError('password');
            }
        });
    }
    
    // Validate Password Confirm
    if (passwordConfirm) {
        passwordConfirm.addEventListener('blur', function() {
            if (this.value === '') {
                showError('password-confirm', 'Vui lòng nhập lại mật khẩu');
            } else if (password && this.value !== password.value) {
                showError('password-confirm', 'Mật khẩu không khớp');
            } else {
                clearError('password-confirm');
            }
        });
        
        passwordConfirm.addEventListener('input', function() {
            if (password && this.value === password.value) {
                clearError('password-confirm');
            }
        });
    }
    
    // Xử lý form submit
    if (registerForm) {
        registerForm.addEventListener('submit', function(e) {
            let hasError = false;
            
            // Validate all required fields
            if (firstName && firstName.value.trim() === '') {
                showError('firstName', 'Vui lòng nhập tên');
                hasError = true;
            }
            
            if (lastName && lastName.value.trim() === '') {
                showError('lastName', 'Vui lòng nhập họ và tên đệm');
                hasError = true;
            }
            
            if (email && !validateEmail(email.value)) {
                showError('email', 'Vui lòng nhập email hợp lệ');
                hasError = true;
            }
            
            if (username && username.value.trim().length < 3) {
                showError('username', 'Tên đăng nhập phải có ít nhất 3 ký tự');
                hasError = true;
            }
            
            if (password) {
                const validation = validatePasswordStrength(password.value);
                if (!validation.valid) {
                    showError('password', validation.message);
                    hasError = true;
                }
            }
            
            if (passwordConfirm && password && passwordConfirm.value !== password.value) {
                showError('password-confirm', 'Mật khẩu không khớp');
                hasError = true;
            }
            
            if (hasError) {
                e.preventDefault();
                
                // Focus vào field lỗi đầu tiên
                const firstError = document.querySelector('.form-control.error');
                if (firstError) {
                    firstError.focus();
                }
                return false;
            }
            
            // Hiển thị loading state
            if (submitBtn) {
                const loadingBtn = document.querySelector('.btn-loading');
                if (loadingBtn) {
                    submitBtn.style.display = 'none';
                    loadingBtn.style.display = 'inline-flex';
                }
            }
        });
    }
    
    // Auto-focus field đầu tiên
    if (firstName) {
        firstName.focus();
    } else if (email) {
        email.focus();
    }
});

// CSS bổ sung
const style = document.createElement('style');
style.textContent = `
    .submit-btn-wrapper {
        position: relative;
        width: 100%;
    }
    
    .btn-loading {
        width: 100%;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 10px;
        opacity: 0.8;
        cursor: not-allowed !important;
    }
    
    .spinner {
        animation: spin 1s linear infinite;
    }
    
    @keyframes spin {
        from { transform: rotate(0deg); }
        to { transform: rotate(360deg); }
    }
    
    .form-control.error {
        border-color: #ef4444 !important;
    }
    
    .form-control.error:focus {
        box-shadow: 0 0 0 3px rgba(239, 68, 68, 0.1) !important;
    }
    
    .error-message {
        color: #ef4444;
        font-size: 12px;
        margin-top: 4px;
        display: block;
    }
    
    .dynamic-error {
        animation: slideInDown 0.2s ease;
    }
    
    @keyframes slideInDown {
        from {
            transform: translateY(-10px);
            opacity: 0;
        }
        to {
            transform: translateY(0);
            opacity: 1;
        }
    }
    
    .form-control:focus:not(.error) {
        border-color: #6366f1;
        box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.1);
    }
    
    /* Password strength indicator */
    .password-strength {
        margin-top: 8px;
        padding: 8px;
        background: #f3f4f6;
        border-radius: 4px;
        font-size: 12px;
    }
    
    .password-strength.weak {
        background: #fee2e2;
        color: #991b1b;
    }
    
    .password-strength.medium {
        background: #fed7aa;
        color: #92400e;
    }
    
    .password-strength.strong {
        background: #d1fae5;
        color: #065f46;
    }
`;
document.head.appendChild(style);