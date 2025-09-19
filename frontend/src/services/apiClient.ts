import axios from 'axios';

interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

interface ApiConfig {
  [key: string]: any;
}

class ApiClient {
  private client: any;

  constructor() {
    this.client = axios.create({
      baseURL: process.env.REACT_APP_API_URL || 'http://localhost:3000',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Request interceptor to add auth token
    this.client.interceptors.request.use(
      (config: any) => {
        const token = localStorage.getItem('authToken');
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error: any) => {
        return Promise.reject(error);
      }
    );

    // Response interceptor to handle token refresh
    this.client.interceptors.response.use(
      (response: any) => response,
      async (error: any) => {
        const originalRequest = error.config;

        if (error.response?.status === 401 && !originalRequest._retry) {
          originalRequest._retry = true;

          try {
            // Try to refresh token
            const refreshResponse = await axios.post(
              `${this.client.defaults.baseURL}/api/auth/refresh`,
              {},
              {
                headers: {
                  Authorization: `Bearer ${localStorage.getItem('authToken')}`,
                },
              }
            );

            const { token } = (refreshResponse.data as any).data;
            localStorage.setItem('authToken', token);

            // Retry original request with new token
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return this.client(originalRequest);
          } catch (refreshError) {
            // Refresh failed, redirect to login
            localStorage.removeItem('authToken');
            window.location.href = '/login';
            return Promise.reject(refreshError);
          }
        }

        return Promise.reject(error);
      }
    );
  }

  // Authentication endpoints
  async login(email: string, password: string): Promise<any> {
    return this.client.post('/api/auth/login', { email, password });
  }

  async register(email: string, username: string, password: string): Promise<any> {
    return this.client.post('/api/auth/register', { email, username, password });
  }

  async logout(): Promise<any> {
    return this.client.post('/api/auth/logout');
  }

  async refreshToken(): Promise<any> {
    return this.client.post('/api/auth/refresh');
  }

  async getCurrentUser(): Promise<any> {
    return this.client.get('/api/auth/me');
  }

  // Character endpoints
  async getCharacters(): Promise<any> {
    return this.client.get('/api/characters');
  }

  async getCharacter(id: string): Promise<any> {
    return this.client.get(`/api/characters/${id}`);
  }

  async createCharacter(characterData: any): Promise<any> {
    return this.client.post('/api/characters/create', characterData);
  }

  // Generic HTTP methods
  async get(url: string, config?: ApiConfig): Promise<any> {
    return this.client.get(url, config);
  }

  async post(url: string, data?: any, config?: ApiConfig): Promise<any> {
    return this.client.post(url, data, config);
  }

  async put(url: string, data?: any, config?: ApiConfig): Promise<any> {
    return this.client.put(url, data, config);
  }

  async delete(url: string, config?: ApiConfig): Promise<any> {
    return this.client.delete(url, config);
  }
}

export const apiClient = new ApiClient();