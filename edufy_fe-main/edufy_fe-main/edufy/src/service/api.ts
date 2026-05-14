import axios, { AxiosError } from "axios";
import { store } from "../redux/store";
import { signOut, updateTokens } from "../redux/slices/reduce";
import { TokenResponse } from "../type/token";
import { BaseResponse } from "../type/response";
import authService from "./auth";
import { buildSessionHeaders } from "@/src/lib/session-tracker";
import { persistAccessTokenCookie, clearAccessTokenCookie } from "@/src/util/auth-cookie";

const baseConfig = {
  baseURL: process.env.NEXT_PUBLIC_API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: false,
};

export const publicApi = axios.create(baseConfig);
export const authenticatedApi = axios.create(baseConfig);
let isRefreshing = false;
let failedQueue: { resolve: (token: string) => void; reject: (err: unknown) => void }[] = [];

const forceLocalSignOut = () => {
  clearAccessTokenCookie();
  store.dispatch(signOut());
};

const processQueue = (error: unknown, token?: string) => {
  failedQueue.forEach(({ resolve, reject }) => {
    if (error) reject(error);
    else resolve(token!);
  });
  failedQueue = [];
};

const refreshToken = async (): Promise<string> => {
  const authState = store.getState().auth;
  const refreshTokenValue = authState.refreshToken;

  if (!authState.isAuthenticated || !refreshTokenValue) {
    throw new Error("User not authenticated");
  }

  const response = await publicApi.post<BaseResponse<TokenResponse>>(
    "/v1/auth/refresh-token",
    { refreshToken: refreshTokenValue }
  );

  const token = response.data.data;
  if (!token?.accessToken) {
    throw new Error("Invalid token response");
  }

  store.dispatch(
    updateTokens({
      accessToken: token.accessToken,
      refreshToken: token.refreshToken,
    })
  );

  if (typeof window !== "undefined") {
    persistAccessTokenCookie(token.accessToken);
  }

  return token.accessToken;
};

const getNewToken = async (): Promise<string> => {
  if (!isRefreshing) {
    isRefreshing = true;
    try {
      const newToken = await refreshToken();
      processQueue(null, newToken);
      return newToken;
    } catch (err) {
      processQueue(err);
      throw err;
    } finally {
      isRefreshing = false;
    }
  }
  return new Promise<string>((resolve, reject) => {
    failedQueue.push({ resolve, reject });
  });
};

authenticatedApi.interceptors.request.use(
  (config) => {
    const state = store.getState();
    const accessToken = state.auth.accessToken;

    const sessionHeaders = buildSessionHeaders(state.auth.user?.id ?? null);
    config.headers = config.headers || {};
    Object.entries(sessionHeaders).forEach(([key, value]) => {
      (config.headers as any)[key] = value;
    });

    if (accessToken) {
      (config.headers as any).Authorization = `Bearer ${accessToken}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

publicApi.interceptors.request.use(
  (config) => {
    const state = store.getState();
    const sessionHeaders = buildSessionHeaders(state.auth.user?.id ?? null);

    config.headers = config.headers || {};
    Object.entries(sessionHeaders).forEach(([key, value]) => {
      (config.headers as any)[key] = value;
    });
    return config;
  },
  (error) => Promise.reject(error)
);

authenticatedApi.interceptors.response.use(
  (response) => {
    const data = response.data as BaseResponse<unknown>;
    if (data?.status && data.status !== "success") {
      return Promise.reject(new Error(data.message || "Đã xảy ra lỗi không xác định"));
    }
    return response;
  },
  async (error: AxiosError<BaseResponse<null>>) => {
    const { response, config } = error;
    const status = response?.status;
    const metadataCode = response?.data?.metadata?.code;

    const originalConfig = config as any;
    const skipAuthHandler = Boolean(originalConfig?.skipAuthErrorHandler);
    const shouldRenewToken =
      (status === 401 || metadataCode === 401) && !originalConfig?._retry && !skipAuthHandler;

    if (shouldRenewToken) {
      originalConfig._retry = true;

      try {
        const currentState = store.getState();
        if (!currentState.auth.isAuthenticated || !currentState.auth.refreshToken) {
          forceLocalSignOut();
          return Promise.reject(new Error("User not authenticated"));
        }

        const newToken = await getNewToken();

        originalConfig.headers = originalConfig.headers || {};
        originalConfig.headers.Authorization = `Bearer ${newToken}`;

        return authenticatedApi(originalConfig);
      } catch (refreshError) {
        const { refreshToken: latestRefreshToken, accessToken: latestAccessToken } = store.getState().auth;

        if (latestRefreshToken) {
          void authService
            .logout(latestRefreshToken, {
              accessTokenOverride: latestAccessToken ?? undefined,
            })
            .catch((logoutError) => {
              console.warn("Không thể gọi API đăng xuất tự động:", logoutError);
            });
        }

        forceLocalSignOut();
        return Promise.reject(refreshError);
      }
    }

    if (response) {
      const serverMessage = (response.data?.message ?? "").toString().trim();
      const normalizedMessage = serverMessage.normalize("NFC").toLowerCase();
      const isRefreshTokenMissing =
        normalizedMessage.includes("refresh token") &&
        (normalizedMessage.includes("không được để trống") || normalizedMessage.includes("không hợp lệ"));

      if (isRefreshTokenMissing) {
        forceLocalSignOut();
        return Promise.reject(
          new Error("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại."),
        );
      }

      const message = serverMessage || `Lỗi ${response.status}: ${response.statusText}`;
      return Promise.reject(new Error(message));
    }

    if ((error as any).request) {
      return Promise.reject(new Error("Không thể kết nối đến máy chủ. Vui lòng thử lại sau."));
    }

    return Promise.reject(new Error(error.message || "Đã xảy ra lỗi không xác định."));
  }
);

export default authenticatedApi;
