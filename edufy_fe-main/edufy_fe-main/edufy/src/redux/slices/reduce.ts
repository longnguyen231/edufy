import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import { AuthState } from "../../type/auth";

const initialState: AuthState = {
  user: null,
  accessToken: null,
  refreshToken: null,
  isAuthenticated: false,
  isRedirectToLogin: false,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    signIn(state, action: PayloadAction<Partial<AuthState>>) {
      state.isAuthenticated = true;
      state.user = action.payload.user ?? null;
      state.accessToken = action.payload.accessToken ?? null;
      state.refreshToken = action.payload.refreshToken ?? null;
      state.isRedirectToLogin = false;
    },
    signOut(state) {
      state.isAuthenticated = false;
      state.user = null;
      state.accessToken = null;
      state.refreshToken = null;
      state.isRedirectToLogin = true;
    },
    clearRedirectFlag(state) {
      state.isRedirectToLogin = false;
    },
    updateTokens(state, action: PayloadAction<{ accessToken: string; refreshToken?: string }>) {
      state.accessToken = action.payload.accessToken;
      if (action.payload.refreshToken) {
        state.refreshToken = action.payload.refreshToken;
      }
      state.isAuthenticated = true;
      state.isRedirectToLogin = false;
    },
  },
});

export const { signIn, signOut, updateTokens, clearRedirectFlag } = authSlice.actions;
export const authReducer = authSlice.reducer;
