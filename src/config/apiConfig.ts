// API Configuration
// This is a temporary solution for testing - replace with proper auth flow in production

interface ApiConfig {
  baseURL: string
  backendAPI: string
  rootAPI: string
  globalToken: string | null
}

// Extend Window interface for TypeScript
declare global {
  interface Window {
    setToken: (token: string) => void
    clearToken: () => void
    getToken: () => string | null
    apiConfig: ApiConfig
  }
}

// Global configuration object
export const apiConfig: ApiConfig = {
  // API Base URLs - these can be overridden by environment variables
  baseURL: import.meta.env.VITE_API_BASE_URL || '',
  backendAPI: import.meta.env.VITE_BACKEND_API || 'http://localhost:3009',
  rootAPI: import.meta.env.VITE_ROOT_API || 'http://localhost:8055',

  // Global token for testing purposes
  // TODO: Replace this with proper authentication flow
  globalToken: null
}

// Helper function to set the global token
export const setGlobalToken = (token: string) => {
  apiConfig.globalToken = token
  // Also store in localStorage for persistence (if available)
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('accessToken', token)
    }
  } catch (error) {
    console.warn('Could not store token in localStorage:', error)
  }
  console.log('🔑 Global token set successfully')
}

// Helper function to get the current token
export const getGlobalToken = (): string | null => {
  // Priority: 1. Global config, 2. localStorage, 3. null
  try {
    return apiConfig.globalToken ||
           (typeof localStorage !== 'undefined' ? localStorage.getItem('accessToken') : null) ||
           null
  } catch (error) {
    console.warn('Could not access localStorage:', error)
    return apiConfig.globalToken || null
  }
}

// Helper function to clear the token
export const clearGlobalToken = () => {
  apiConfig.globalToken = null
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem('accessToken')
    }
  } catch (error) {
    console.warn('Could not clear token from localStorage:', error)
  }
  console.log('🔑 Global token cleared')
}

// Export for easy access in console
// Usage in browser console: window.setToken('your-real-token-here')
export const initializeWindowHelpers = () => {
  if (typeof window !== 'undefined' && window !== null) {
    try {
      window.setToken = setGlobalToken
      window.clearToken = clearGlobalToken
      window.getToken = getGlobalToken
      window.apiConfig = apiConfig
      console.log('🚀 Token helpers available: window.setToken(), window.getToken(), window.clearToken()')
    } catch (error) {
      console.warn('Could not initialize window helpers:', error)
    }
  }
}

// Initialize helpers when the module is loaded in browser
if (typeof window !== 'undefined' && window !== null) {
  // Use a timeout to ensure DOM is ready
  setTimeout(initializeWindowHelpers, 100)
}