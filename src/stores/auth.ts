import { defineStore } from 'pinia'
import axios from 'axios'
import type { AuthState, LoginCredentials, User, LoginResponse } from '@/types/auth'
import { apiConfig } from '@/config/apiConfig'

export const useAuthStore = defineStore('auth', {
  state: (): AuthState => ({
    user: null,
    token: localStorage.getItem('accessToken'),
    isAuthenticated: false,
    permissions: [],
    accessibleClients: [],
    viewAll: false,
    color: '',
    logo: '',
    logoNav: '',
    distributorName: '',
    distributorId: ''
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
    async fetchDistributorConfig() {
      try {
        const hostnames = window.location.origin
        const response = await axios.get(`${apiConfig.backendAPI}/api/internal/items/distributor`, {
          headers: {
            'Authorization': `Bearer ${import.meta.env.VITE_SECRET_KEY || ''}`
          },
          params: {
            url: hostnames
          }
        })

        const distributorData = response.data.data.rows.data
        this.viewAll = distributorData.Is_view_all
        this.logo = distributorData.url_logo
        this.color = distributorData.color_code
        this.logoNav = distributorData.url_navbar
        this.distributorName = distributorData.distributor_name
        this.distributorId = distributorData.mt_device_distributor_id

        return {
          success: true,
          data: {
            viewAll: this.viewAll,
            logo: this.logo,
            color: this.color,
            logoNav: this.logoNav,
            distributorName: this.distributorName,
            distributorId: this.distributorId
          }
        }
      } catch (error) {
        console.error('Error fetching distributor config:', error)
        // Set default logo on error
        this.logo = 'https://ik.imagekit.io/ftti7xeyu/MDS/download%20(2).png?updatedAt=1717342302263'
        return { success: false, error: 'Failed to fetch distributor config' }
      }
    },

    async fetchCustomers() {
      try {
        const userData = JSON.parse(localStorage.getItem('userData') || '{}')
        const accessToken = localStorage.getItem('accessToken')

        if (!accessToken) {
          return { success: false, error: 'No access token' }
        }

        // Check if user is admin
        const isAdmin = userData.roles?.some((role: any) => role.role === "Administrator")

        let params = ''
        if (isAdmin) {
          // Admin can see all customers
          params = '/items/mt_customers'
        } else {
          // Regular user sees only their assigned customers
          const customerIds = userData.roles?.map((role: any) => role.mt_customers_id).join(',')
          params = `/items/mt_customers?filter[id][_in]=${customerIds}`
        }

        const response = await axios.get(`${apiConfig.rootAPI}${params}`, {
          headers: {
            'Authorization': `Bearer ${accessToken}`
          }
        })

        this.accessibleClients = response.data.data.map((item: any) => ({
          id: item.id,
          name: item.name,
          type: 'customer'
        }))

        return { success: true, customers: this.accessibleClients }
      } catch (error) {
        console.error('Error fetching customers:', error)
        return { success: false, error: 'Failed to fetch customers' }
      }
    },

    async changeCustomer(customerId: string) {
      try {
        const accessToken = localStorage.getItem('accessToken')
        const userData = JSON.parse(localStorage.getItem('userData') || '{}')

        if (!accessToken || !userData.id) {
          return { success: false, error: 'No auth data' }
        }

        // Update last_selected_customer on backend
        const response = await axios.patch(
          `${apiConfig.rootAPI}/users/${userData.id}`,
          { last_selected_customer: customerId },
          {
            headers: {
              'Authorization': `Bearer ${accessToken}`
            }
          }
        )

        // Update local userData
        const filterRole = userData.roles.filter((role: any) => role.mt_customers_id === customerId)
        userData.currentRole = filterRole
        userData.currentCustomer = customerId
        userData.data.last_selected_customer = customerId

        localStorage.setItem('userData', JSON.stringify(userData))

        // Update store state
        this.user = {
          ...this.user!,
          facilityId: customerId
        }

        return { success: true, data: response.data.data }
      } catch (error) {
        console.error('Error changing customer:', error)
        return { success: false, error: 'Failed to change customer' }
      }
    },

    async login(credentials: LoginCredentials): Promise<LoginResponse> {
      try {
        const response = await axios.post(`${apiConfig.backendAPI}/api/internal/login`, {
          email: credentials.email,
          password: credentials.password
        })

        const userDetails = response.data.data.rows.data

        // Store tokens
        localStorage.setItem('accessToken', userDetails.access_token)
        localStorage.setItem('refreshToken', userDetails.refresh_token)

        // Get current customer and role
        const curCust = userDetails.last_selected_customer
        const curRole = userDetails.roles.filter((role: any) => role.mt_customers_id === curCust)

        // Build user data object
        const userData = {
          id: userDetails.id,
          isViewAll: this.viewAll,
          fullName: userDetails.last_name,
          username: userDetails.first_name,
          avatar: userDetails.avatar,
          email: userDetails.email,
          data: userDetails,
          roles: userDetails.roles,
          currentRole: curRole,
          currentCustomer: curCust,
          color: this.color,
          logo: this.logo,
          logoNav: this.logoNav,
          distributor_name: this.distributorName,
          distributor_id: this.distributorId,
          ability: [
            {
              action: 'manage',
              subject: 'all'
            }
          ]
        }

        // Update store state
        this.user = {
          id: userDetails.id,
          email: userDetails.email,
          name: `${userDetails.first_name} ${userDetails.last_name}`,
          role: curRole[0]?.role_name || 'user',
          facilityId: curCust
        }
        this.token = userDetails.access_token
        this.isAuthenticated = true
        this.permissions = ['MANAGE_DEVICES', 'MANAGE_USERS', 'MANAGE_FASKES', 'MANAGE_WEBHOOKS']

        // Store user data
        localStorage.setItem('sesnotify', 'on')
        localStorage.setItem('userData', JSON.stringify(userData))

        return { success: true, userData }
      } catch (error: any) {
        console.error('Login error:', error)
        return {
          success: false,
          error: error.response?.data?.message || 'Username or Password is Incorrect'
        }
      }
    },

    async logout() {
      this.user = null
      this.token = null
      this.isAuthenticated = false
      this.permissions = []
      this.accessibleClients = []

      localStorage.removeItem('accessToken')
      localStorage.removeItem('refreshToken')
      localStorage.removeItem('userData')
      localStorage.setItem('sesnotify', 'on')
    },

    async initializeAuth() {
      const token = localStorage.getItem('accessToken')
      const userData = localStorage.getItem('userData')

      if (token && userData) {
        try {
          this.token = token
          const parsedUserData = JSON.parse(userData)
          this.user = {
            id: parsedUserData.id,
            email: parsedUserData.email,
            name: parsedUserData.fullName || parsedUserData.username,
            role: parsedUserData.currentRole?.[0]?.role_name || 'user',
            facilityId: parsedUserData.currentCustomer
          }
          this.isAuthenticated = true
          this.permissions = ['MANAGE_DEVICES', 'MANAGE_USERS', 'MANAGE_FASKES', 'MANAGE_WEBHOOKS']
          this.viewAll = parsedUserData.isViewAll
          this.color = parsedUserData.color
          this.logo = parsedUserData.logo
          this.logoNav = parsedUserData.logoNav
          this.distributorName = parsedUserData.distributor_name
          this.distributorId = parsedUserData.distributor_id

          // Fetch customers list
          await this.fetchCustomers()
        } catch (error) {
          console.error('Failed to initialize auth:', error)
          this.logout()
        }
      }
    }
  }
})