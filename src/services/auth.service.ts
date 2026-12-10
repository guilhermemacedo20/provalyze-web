import { apiRequest } from "./api";
import { User } from "./users.service";

export type LoginResponse = {
  accessToken: string;
  refreshToken: string;
  user: User;
};

export type ChangePasswordResponse = {
  message: string;
  accessToken: string;
  refreshToken: string;
};

export type AcceptTermsResponse = {
  termsAcceptedAt: string;
  termsVersion: string;
};

export const authService = {
  login(email: string, password: string) {
    return apiRequest<LoginResponse>("/auth/login", {
      method: "POST",
      body: { email, password },
    });
  },

  register(data: {
    name: string;
    email: string;
    role: "STUDENT";
    password: string;
    acceptTerms: true;
  }) {
    return apiRequest<User>("/auth/register", {
      method: "POST",
      body: data,
    });
  },

  terms() {
    return apiRequest<{ version: string }>("/auth/terms");
  },

  acceptTerms() {
    return apiRequest<AcceptTermsResponse>("/auth/accept-terms", {
      method: "POST",
      body: { acceptTerms: true },
    });
  },

  forgotPassword(email: string) {
    return apiRequest<{ message: string }>("/auth/forgot-password", {
      method: "POST",
      body: { email },
    });
  },

  resetPassword(data: {
    email: string;
    code: string;
    newPassword: string;
    acceptTerms: true;
  }) {
    return apiRequest<{ message: string }>("/auth/reset-password", {
      method: "POST",
      body: data,
    });
  },

  changePassword(data: {
    email: string;
    actualPassword: string;
    newPassword: string;
  }) {
    return apiRequest<ChangePasswordResponse>("/auth/change-password", {
      method: "POST",
      body: data,
    });
  },

  me() {
    return apiRequest<User>("/auth/me");
  },

  export() {
    return apiRequest<unknown>("/auth/me/export");
  },
};
