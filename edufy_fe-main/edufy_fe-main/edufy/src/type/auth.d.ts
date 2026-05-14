export interface AuthUser {
    id?: string;
    accountId?: string;
    email?: string;
    username?: string;
    name?: string;
    role?: string;
    roles?: string[];
    [key: string]: unknown;
}

export interface AuthState {
    user: AuthUser | null;
    accessToken: string | null;
    refreshToken: string | null;
    isAuthenticated: boolean;
    isRedirectToLogin: boolean;
}

export interface RegisterPayload {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    phone: string;
    dateOfBirth: string;
}

export type MailType = "REGISTER" | "FORGOT_PASSWORD";

export interface VerifyOtpPayload {
    email: string;
    code: string;
    type: MailType;
}

export interface ResendOtpPayload {
    email: string;
    type: MailType;
}

export interface SendOtpPayload {
    email: string;
    type: MailType;
}

export interface VerifyOtpCodePayload {
    email: string;
    code: string;
    type: MailType;
}

export interface ResetPasswordPayload {
    email: string;
    password: string;
}

export interface ChangePasswordPayload {
    oldPassword: string;
    newPassword: string;
}

export interface RegisterResponse {
    message: string;
    nextAction?: string;
}

export interface RegisterErrorResponse {
    message: string;
    code?: string;
}

export interface TutorTokenRequest {
    email: string;
    code: string;
}

export interface TutorAuthTokens {
    accessToken: string;
    refreshToken: string;
    role: string;
    fullName?: string;
}
