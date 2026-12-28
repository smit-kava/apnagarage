import axios, { type AxiosError, type AxiosInstance } from 'axios';
import type { ApiResponse } from '../types';

const DEFAULT_API_BASE_URL = 'http://localhost:5000/api';

/**
 * Typed HTTP client wrapper around Axios for Apna Garage API responses.
 */
export class ApiClient {
  readonly http: AxiosInstance;

  constructor(baseURL: string) {
    this.http = axios.create({
      baseURL,
      timeout: 15000,
    });

    this.http.interceptors.request.use((config) => {
      const token = localStorage.getItem('apna_token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    });
  }

  async get<T>(url: string, params?: Record<string, string>): Promise<T> {
    const response = await this.http.get<ApiResponse<T>>(url, { params });
    return response.data.data;
  }

  async post<T>(url: string, body?: unknown): Promise<T> {
    const response = await this.http.post<ApiResponse<T>>(url, body);
    return response.data.data;
  }

  async patch<T>(url: string, body?: unknown): Promise<T> {
    const response = await this.http.patch<ApiResponse<T>>(url, body);
    return response.data.data;
  }

  async delete<T>(url: string): Promise<T> {
    const response = await this.http.delete<ApiResponse<T>>(url);
    return response.data.data;
  }

  static getErrorMessage(error: unknown, fallback: string): string {
    const axiosError = error as AxiosError<ApiResponse<unknown>> | null;
    if (axiosError?.response?.data?.message) {
      return axiosError.response.data.message;
    }
    if (error instanceof Error && error.message) {
      return error.message;
    }
    return fallback;
  }
}

export const apiClient = new ApiClient(
  import.meta.env.VITE_API_URL || DEFAULT_API_BASE_URL
);

// Convenient exports preserving existing usage across modules
export const api = apiClient.http;
export const get = <T>(url: string, params?: Record<string, string>) =>
  apiClient.get<T>(url, params);
export const post = <T>(url: string, body?: unknown) =>
  apiClient.post<T>(url, body);
export const patch = <T>(url: string, body?: unknown) =>
  apiClient.patch<T>(url, body);
export const del = <T>(url: string) => apiClient.delete<T>(url);
export const getApiErrorMessage = ApiClient.getErrorMessage;
