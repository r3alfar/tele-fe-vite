export interface User {
  id: string
  email: string
  name: string
  role: 'admin' | 'doctor' | 'nurse' | 'technician'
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
}

export interface Client {
  id: string
  name: string
  type: string
}

export interface AuthResponse {
  user: User
  token: string
  permissions: string[]
  accessibleClients: Client[]
}