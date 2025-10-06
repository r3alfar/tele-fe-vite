export interface User {
  id: string
  email: string
  name: string
  role: 'admin' | 'doctor' | 'nurse' | 'technician' | 'user'
  facilityId?: string
  specialization?: string
  licenseNumber?: string
}

export interface LoginCredentials {
  email: string
  password: string
}

export interface AuthState {
  user: User | null
  token: string | null
  isAuthenticated: boolean
  permissions: string[]
  accessibleClients: Client[]
  viewAll: boolean
  color: string
  logo: string
  logoNav: string
  distributorName: string
  distributorId: string
}

export interface Client {
  id: string
  name: string
  type: string
}

export interface UserData {
  id: string
  isViewAll: boolean
  fullName: string
  username: string
  avatar: string
  email: string
  data: any
  roles: any[]
  currentRole: any[]
  currentCustomer: string
  color: string
  logo: string
  logoNav: string
  distributor_name: string
  distributor_id: string
  ability: Array<{
    action: string
    subject: string
  }>
}

export interface LoginResponse {
  success: boolean
  userData?: UserData
  error?: string
}

export interface AuthResponse {
  user: User
  token: string
  permissions: string[]
  accessibleClients: Client[]
}