import { defineStore } from 'pinia'
import type { AuthState, LoginCredentials, User } from '@/types/auth'

export const useAuthStore = defineStore('auth', {
  state: (): AuthState => ({
    user: null,
    token: localStorage.getItem('auth_token'),
    isAuthenticated: false,
    permissions: [],
    accessibleClients: []
  }),

  getters: {
    canAccessManagement: (state) =>
      state.permissions.includes('MANAGE_DEVICES') ||
      state.permissions.includes('MANAGE_USERS') ||
      state.permissions.includes('MANAGE_FASKES'),

    canManageWebhooks: (state) =>
      state.permissions.includes('MANAGE_WEBHOOKS'),

    hasMultiClientAccess: (state) =>
      state.accessibleClients.length > 1,

    userDisplayName: (state) =>
      state.user ? `${state.user.name} (${state.user.role})` : ''
  },

  actions: {
    async login(credentials: LoginCredentials) {
      try {
        // Mock login for demo - replace with actual API call
        if (credentials.email === 'admin@telemedicine.com' && credentials.password === 'admin123') {
          const mockResponse = {
            user: {
              id: '1',
              email: credentials.email,
              name: 'System Administrator',
              role: 'admin' as const,
              facilityId: 'facility-1'
            },
            token: 'mock-jwt-token-123',
            permissions: ['MANAGE_DEVICES', 'MANAGE_USERS', 'MANAGE_FASKES', 'MANAGE_WEBHOOKS'],
            accessibleClients: [
              { id: 'client-1', name: 'City General Hospital', type: 'hospital' },
              { id: 'client-2', name: 'Regional Medical Center', type: 'clinic' }
            ]
          }

          this.user = mockResponse.user
          this.token = mockResponse.token
          this.permissions = mockResponse.permissions
          this.accessibleClients = mockResponse.accessibleClients
          this.isAuthenticated = true

          localStorage.setItem('auth_token', mockResponse.token)
          localStorage.setItem('user_data', JSON.stringify(mockResponse.user))

          return { success: true }
        } else if (credentials.email === 'doctor@telemedicine.com' && credentials.password === 'doctor123') {
          const mockResponse = {
            user: {
              id: '2',
              email: credentials.email,
              name: 'Dr. Sarah Johnson',
              role: 'doctor' as const,
              facilityId: 'facility-1',
              specialization: 'Cardiology',
              licenseNumber: 'MD123456'
            },
            token: 'mock-jwt-token-456',
            permissions: ['VIEW_PATIENTS', 'MANAGE_EMR'],
            accessibleClients: [
              { id: 'client-1', name: 'City General Hospital', type: 'hospital' }
            ]
          }

          this.user = mockResponse.user
          this.token = mockResponse.token
          this.permissions = mockResponse.permissions
          this.accessibleClients = mockResponse.accessibleClients
          this.isAuthenticated = true

          localStorage.setItem('auth_token', mockResponse.token)
          localStorage.setItem('user_data', JSON.stringify(mockResponse.user))

          return { success: true }
        } else {
          return { success: false, error: 'Invalid credentials' }
        }
      } catch (error) {
        console.error('Login error:', error)
        return { success: false, error: 'Login failed. Please try again.' }
      }
    },

    async logout() {
      this.user = null
      this.token = null
      this.isAuthenticated = false
      this.permissions = []
      this.accessibleClients = []

      localStorage.removeItem('auth_token')
      localStorage.removeItem('user_data')
    },

    async initializeAuth() {
      const token = localStorage.getItem('auth_token')
      const userData = localStorage.getItem('user_data')

      if (token && userData) {
        try {
          this.token = token
          this.user = JSON.parse(userData)
          this.isAuthenticated = true

          // In a real app, you'd verify the token with the server
          // For demo, we'll set mock permissions based on user role
          if (this.user?.role === 'admin') {
            this.permissions = ['MANAGE_DEVICES', 'MANAGE_USERS', 'MANAGE_FASKES', 'MANAGE_WEBHOOKS']
            this.accessibleClients = [
              { id: 'client-1', name: 'City General Hospital', type: 'hospital' },
              { id: 'client-2', name: 'Regional Medical Center', type: 'clinic' }
            ]
          } else if (this.user?.role === 'doctor') {
            this.permissions = ['VIEW_PATIENTS', 'MANAGE_EMR']
            this.accessibleClients = [
              { id: 'client-1', name: 'City General Hospital', type: 'hospital' }
            ]
          }
        } catch (error) {
          console.error('Failed to initialize auth:', error)
          this.logout()
        }
      }
    }
  }
})