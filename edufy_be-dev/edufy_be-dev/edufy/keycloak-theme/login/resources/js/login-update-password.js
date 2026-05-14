// Toggle password visibility
function togglePassword(fieldId) {
    const passwordField = document.getElementById(fieldId);
    const toggleIcon = document.getElementById('pwd-toggle-icon-' + fieldId.split('-')[1]);

    if (passwordField.type === 'password') {
        passwordField.type = 'text';
        toggleIcon.innerHTML = '<path d="M11.83,9L15,12.16C15,12.11 15,12.05 15,12A3,3 0 0,0 12,9C11.94,9 11.89,9 11.83,9M7.53,9.8L9.08,11.35C9.03,11.56 9,11.77 9,12A3,3 0 0,0 12,15C12.22,15 12.44,14.97 12.65,14.92L14.2,16.47C13.53,16.8 12.79,17 12,17A5,5 0 0,1 7,12C7,11.21 7.2,10.47 7.53,9.8M2,4.27L4.28,6.55L4.73,7C3.08,8.3 1.78,10 1,12C2.73,16.39 7,19.5 12,19.5C13.55,19.5 15.03,19.2 16.38,18.66L16.81,19.09L19.73,22L21,20.73L3.27,3M12,7A5,5 0 0,1 17,12C17,12.64 16.87,13.26 16.64,13.82L19.57,16.75C21.07,15.5 22.27,13.86 23,12C21.27,7.61 17,4.5 12,4.5C10.6,4.5 9.26,4.75 8,5.2L10.17,7.35C10.76,7.13 11.37,7 12,7Z" />';
    } else {
        passwordField.type = 'password';
        toggleIcon.innerHTML = '<path d="M12,9A3,3 0 0,0 9,12A3,3 0 0,0 12,15A3,3 0 0,0 15,12A3,3 0 0,0 12,9M12,17A5,5 0 0,1 7,12A5,5 0 0,1 12,7A5,5 0 0,1 17,12A5,5 0 0,1 12,17M12,4.5C7,4.5 2.73,7.61 1,12C2.73,16.39 7,19.5 12,19.5C17,19.5 21.27,16.39 23,12C21.27,7.61 17,4.5 12,4.5Z" />';
    }
}

// Password strength checker
function checkPasswordStrength(password) {
    let strength = 0;
    let feedback = '';

    if (password.length >= 8) strength += 1;
    if (password.match(/[a-z]/)) strength += 1;
    if (password.match(/[A-Z]/)) strength += 1;
    if (password.match(/[0-9]/)) strength += 1;
    if (password.match(/[^a-zA-Z0-9]/)) strength += 1;

    const strengthBar = document.getElementById('pwd-strength-bar');
    const strengthText = document.getElementById('pwd-strength-text');

    if (password.length === 0) {
        strengthBar.style.width = '0%';
        strengthText.textContent = '';
        return;
    }

    switch (strength) {
        case 0:
        case 1:
        case 2:
            strengthBar.className = 'pwd-strength-bar pwd-strength-weak';
            strengthBar.style.width = '33%';
            feedback = 'Mật khẩu yếu';
            break;
        case 3:
        case 4:
            strengthBar.className = 'pwd-strength-bar pwd-strength-medium';
            strengthBar.style.width = '66%';
            feedback = 'Mật khẩu trung bình';
            break;
        case 5:
            strengthBar.className = 'pwd-strength-bar pwd-strength-strong';
            strengthBar.style.width = '100%';
            feedback = 'Mật khẩu mạnh';
            break;
    }

    strengthText.textContent = feedback;
}

// Show loading state
function showPwdLoadingState() {
    const submitBtn = document.getElementById('pwd-submit-btn');
    const btnText = document.getElementById('pwd-btn-text');
    const btnLoading = document.getElementById('pwd-btn-loading');

    if (submitBtn && btnText && btnLoading) {
        submitBtn.disabled = true;
        btnText.style.display = 'none';
        btnLoading.style.display = 'inline-flex';
    }
}

// Handle successful form submission
function handlePwdFormSubmitSuccess() {
    document.getElementById('pwd-form-container').style.display = 'none';
    document.getElementById('pwd-success-container').style.display = 'block';
}

// DOM loaded event handler
document.addEventListener('DOMContentLoaded', function () {
    const form = document.getElementById('update-password-form');
    const passwordNew = document.getElementById('password-new');
    const passwordConfirm = document.getElementById('password-confirm');
    const keycloakMessage = document.getElementById('pwd-keycloak-message');

    // Check for success message from Keycloak
    if (keycloakMessage) {
        const messageText = keycloakMessage.textContent.toLowerCase();

        if (messageText.includes('success') ||
            messageText.includes('updated') ||
            messageText.includes('thành công') ||
            messageText.includes('cập nhật')) {

            handlePwdFormSubmitSuccess();
            keycloakMessage.style.display = 'none';
        }
    }

    // Password strength checking
    if (passwordNew) {
        passwordNew.addEventListener('input', function () {
            checkPasswordStrength(this.value);
            this.classList.remove('error');
            validatePasswordMatch();
        });

        passwordNew.addEventListener('invalid', function (e) {
            e.preventDefault();
            this.classList.add('error');
        });
    }

    // Password confirmation validation
    if (passwordConfirm) {
        passwordConfirm.addEventListener('input', function () {
            this.classList.remove('error');
            validatePasswordMatch();
        });

        passwordConfirm.addEventListener('invalid', function (e) {
            e.preventDefault();
            this.classList.add('error');
        });
    }

    // Validate password match
    function validatePasswordMatch() {
        if (passwordNew && passwordConfirm) {
            if (passwordConfirm.value && passwordNew.value !== passwordConfirm.value) {
                passwordConfirm.setCustomValidity('Mật khẩu xác nhận không khớp');
                passwordConfirm.classList.add('error');
            } else {
                passwordConfirm.setCustomValidity('');
                passwordConfirm.classList.remove('error');
            }
        }
    }

    // Form submission
    if (form) {
        form.addEventListener('submit', function (e) {
            // Validate passwords match before submission
            if (passwordNew.value !== passwordConfirm.value) {
                e.preventDefault();
                passwordConfirm.classList.add('error');
                passwordConfirm.focus();
                return;
            }

            showPwdLoadingState();
            // Allow form to submit normally (Keycloak will handle)
        });
    }
});