// HTTP Client service for API calls
import { getGlobalToken } from '@/config/apiConfig'

interface RequestConfig {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  headers?: Record<string, string>
  body?: any
  params?: Record<string, any>
}

interface ApiResponse<T = any> {
  data: T
  meta?: {
    filter_count?: number
    total_count?: number
  }
}

class HttpClient {
  private baseURL: string

  constructor(baseURL: string = '') {
    this.baseURL = baseURL
  }

  private buildUrl(endpoint: string, params?: Record<string, any>): string {
    const url = new URL(endpoint, this.baseURL || window.location.origin)

    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== null && value !== undefined) {
          if (typeof value === 'object') {
            url.searchParams.append(key, JSON.stringify(value))
          } else {
            url.searchParams.append(key, String(value))
          }
        }
      })
    }

    return url.toString()
  }

  private async makeRequest<T = any>(endpoint: string, config: RequestConfig = {}): Promise<ApiResponse<T>> {
    const { method = 'GET', headers = {}, body, params } = config

    // Get auth token from global config or localStorage
    const token = getGlobalToken()
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    // Set default headers
    if (body && typeof body === 'object') {
      headers['Content-Type'] = 'application/json'
    }

    const url = this.buildUrl(endpoint, method === 'GET' ? params : undefined)

    const fetchConfig: RequestInit = {
      method,
      headers,
    }

    if (body) {
      fetchConfig.body = typeof body === 'string' ? body : JSON.stringify(body)
    }

    try {
      const response = await fetch(url, fetchConfig)

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`)
      }

      // Handle different response types
      const contentType = response.headers.get('content-type')
      if (contentType?.includes('application/json')) {
        const data = await response.json()
        return data
      } else if (contentType?.includes('application/pdf') || contentType?.includes('application/octet-stream')) {
        const blob = await response.blob()
        return { data: blob } as ApiResponse<T>
      } else {
        const text = await response.text()
        return { data: text } as ApiResponse<T>
      }
    } catch (error) {
      console.error('HTTP Request failed:', error)
      throw error
    }
  }

  async get<T = any>(endpoint: string, params?: Record<string, any>): Promise<ApiResponse<T>> {
    return this.makeRequest<T>(endpoint, { method: 'GET', params })
  }

  async post<T = any>(endpoint: string, body?: any, options?: { responseType?: 'json' | 'blob' }): Promise<ApiResponse<T>> {
    const config: RequestConfig = { method: 'POST', body }

    if (options?.responseType === 'blob') {
      // For blob responses, we need to handle them differently
      const token = getGlobalToken()
      const headers: Record<string, string> = {
        'Content-Type': 'application/json'
      }
      if (token) {
        headers['Authorization'] = `Bearer ${token}`
      }

      const url = this.buildUrl(endpoint)
      const response = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify(body)
      })

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`)
      }

      const blob = await response.blob()
      return { data: blob } as ApiResponse<T>
    }

    return this.makeRequest<T>(endpoint, config)
  }

  async put<T = any>(endpoint: string, body?: any): Promise<ApiResponse<T>> {
    return this.makeRequest<T>(endpoint, { method: 'PUT', body })
  }

  async delete<T = any>(endpoint: string): Promise<ApiResponse<T>> {
    return this.makeRequest<T>(endpoint, { method: 'DELETE' })
  }
}

// Create default instance
const httpClient = new HttpClient()

// Export both the class and default instance
export { HttpClient, httpClient }
export default httpClient