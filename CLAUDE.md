# Telemedicine Frontend - Feature Development Guide

This document outlines the feature extraction and implementation strategy for building a new Vue 3 + Vite + Naive UI telemedicine platform, based on the existing Vue 2 codebase analysis.

## Project Overview

We are building a modern telemedicine platform from scratch with these core capabilities:
- **Real-time patient monitoring** with TCP/WebSocket connections
- **Healthcare facility management** (Faskes management)
- **Medical device management and activation**
- **Electronic Medical Records (EMR) system**
- **User and role management**
- **Administrative management** (device management, user management, multi-client access, webhook configuration)

## Technology Stack

**Frontend:**
- Vue 3 (Composition API)
- Vite (Build tool)
- TypeScript
- Naive UI (Component library)
- Pinia (State management)
- Vue Router 4
- ECharts (Data visualization)
- WebSocket/TCP for real-time monitoring

## Project Structure

```
src/
├── components/
│   ├── common/           # Reusable UI components
│   ├── monitoring/       # Patient monitoring components
│   ├── healthcare/       # Healthcare management components
│   ├── management/       # Administrative management components
│   └── webhooks/         # Webhook configuration components
├── views/
│   ├── auth/            # Login, registration
│   ├── monitoring/      # Patient monitoring pages
│   ├── healthcare/      # Healthcare facility management
│   ├── devices/         # Device management
│   ├── emr/            # Electronic medical records
│   ├── management/      # Administrative management pages
│   └── webhooks/        # Webhook configuration
├── composables/         # Business logic composables
├── stores/             # Pinia stores
├── types/              # TypeScript interfaces
├── utils/              # Utility functions
├── services/           # API services
└── assets/             # Static assets
```

## Feature Development Priorities

### Phase 1: Core Infrastructure (Week 1-2)

#### 1.1 Authentication & Authorization System
```typescript
// Features to extract from Vue 2 codebase:
- JWT token management
- Role-based access control (Admin, Doctor, Nurse, Technician, etc.)
- Multi-client/organization access for admins
- Login/logout functionality
- Password reset
- User session management
- Permission-based menu rendering

// Implementation approach:
// stores/auth.ts
export const useAuthStore = defineStore('auth', {
  state: (): AuthState => ({
    user: null,
    token: null,
    isAuthenticated: false,
    permissions: [],
    accessibleClients: [] // For admin users with multi-client access
  }),

  getters: {
    canAccessManagement: (state) => state.permissions.includes('MANAGE_DEVICES') ||
                                    state.permissions.includes('MANAGE_USERS') ||
                                    state.permissions.includes('MANAGE_FASKES'),
    canManageWebhooks: (state) => state.permissions.includes('MANAGE_WEBHOOKS'),
    hasMultiClientAccess: (state) => state.accessibleClients.length > 1
  },

  actions: {
    async login(credentials: LoginCredentials) {
      const response = await authAPI.login(credentials)
      this.user = response.user
      this.token = response.token
      this.permissions = response.permissions
      this.accessibleClients = response.accessibleClients
      this.isAuthenticated = true
    }
  }
})
```

#### 1.2 Layout & Navigation
```vue
<!-- Permission-based navigation with multi-client support -->
<template>
  <n-layout has-sider>
    <n-layout-sider>
      <navigation-menu
        :permissions="userPermissions"
        :accessible-clients="accessibleClients"
        :current-client="currentClient"
        @client-change="handleClientChange"
      />
    </n-layout-sider>
    <n-layout>
      <n-layout-header>
        <app-header>
          <!-- Client selector for admin users -->
          <client-selector
            v-if="hasMultiClientAccess"
            v-model:value="currentClient"
            :options="accessibleClients"
          />
        </app-header>
      </n-layout-header>
      <n-layout-content>
        <router-view />
      </n-layout-content>
    </n-layout>
  </n-layout>
</template>

<script setup lang="ts">
// Navigation menu items based on permissions
const menuItems = computed(() => [
  {
    key: 'monitoring',
    label: 'Patient Monitoring',
    icon: 'HeartOutlined',
    show: true // Always visible to authenticated users
  },
  {
    key: 'healthcare',
    label: 'Healthcare Management',
    icon: 'HospitalOutlined',
    show: true
  },
  {
    key: 'emr',
    label: 'Medical Records',
    icon: 'FileTextOutlined',
    show: true
  },
  {
    key: 'management',
    label: 'Management',
    icon: 'SettingOutlined',
    show: authStore.canAccessManagement,
    children: [
      {
        key: 'device-management',
        label: 'Device Management',
        show: permissions.includes('MANAGE_DEVICES')
      },
      {
        key: 'user-management',
        label: 'User Management',
        show: permissions.includes('MANAGE_USERS')
      },
      {
        key: 'faskes-management',
        label: 'Faskes Management',
        show: permissions.includes('MANAGE_FASKES')
      },
      {
        key: 'webhook-management',
        label: 'Webhook Management',
        show: permissions.includes('MANAGE_WEBHOOKS')
      }
    ]
  }
])
</script>
```

### Phase 2: Patient Monitoring (Week 3-4) - HIGHEST PRIORITY

#### 2.1 Real-time Monitoring Dashboard
```typescript
// Extract monitoring features from:
// - src/views/craft/healthcare/PatientMonitoring.vue
// - src/views/craft/healthcare/TCPPatientMonitoring.vue

// Key features to implement:
- Real-time vital signs display
- ECG waveform visualization
- Device status indicators
- Alert management
- TCP/WebSocket connections

// composables/usePatientMonitoring.ts
export function usePatientMonitoring(patientId: string) {
  const vitalSigns = ref<VitalSigns>()
  const ecgData = ref<ECGPoint[]>([])
  const deviceStatus = ref<DeviceStatus[]>([])

  // TCP connection for device data
  const connectTCP = () => {
    // Implementation for TCP monitoring connection
  }

  return { vitalSigns, ecgData, deviceStatus, connectTCP }
}
```

#### 2.2 ECG Visualization Component
```vue
<!-- Based on existing chart components -->
<template>
  <n-card title="ECG Monitor">
    <div ref="chartRef" style="height: 300px;"></div>
  </n-card>
</template>

<script setup lang="ts">
import { useECGChart } from '@/composables/useECGChart'

const props = defineProps<{
  data: ECGPoint[]
  isRealTime: boolean
}>()

const { chartRef, updateChart } = useECGChart(props.data)
</script>
```

#### 2.3 Device Status Grid
```typescript
// Extract device status logic from:
// - src/views/craft/Monitor/Monitoradmin.vue

interface DeviceStatus {
  id: string
  name: string
  type: 'ECG' | 'NIBP' | 'SpO2' | 'Temperature'
  status: 'online' | 'offline' | 'error' | 'limit' | 'handle'
  lastUpdate: string
  company: string
}
```

### Phase 3: Healthcare Management (Week 5-6)

#### 3.1 Healthcare Facility (Faskes) Management
```typescript
// Extract features from:
// - src/views/craft/healthcare/FaskesManagement.vue
// - src/views/craft/healthcare/AddFaskesManagement.vue
// - src/views/craft/healthcare/EditFaskesManagement.vue

interface HealthcareFacility {
  id: string
  name: string
  type: string
  address: string
  contactInfo: ContactInfo
  status: 'active' | 'inactive'
  devices: Device[]
}
```

#### 3.2 User Management
```typescript
// Extract from:
// - src/views/craft/healthcare/UserManagement.vue
// - src/views/craft/healthcare/AddUserManagement.vue

interface MedicalUser {
  id: string
  name: string
  email: string
  role: 'doctor' | 'nurse' | 'admin' | 'technician'
  facilityId: string
  specialization?: string
  licenseNumber?: string
}
```

### Phase 4: Device Management (Week 7-8)

#### 4.1 Device Activation & Configuration
```typescript
// Extract from:
// - src/views/craft/healthcare/activationDevice.vue
// - src/views/craft/healthcare/createDevice.vue

interface MedicalDevice {
  id: string
  serialNumber: string
  type: DeviceType
  model: string
  manufacturer: string
  status: DeviceStatus
  facilityId: string
  lastCalibration: string
  settings: DeviceSettings
}
```

#### 4.2 Device Settings Management
```vue
<template>
  <n-form :model="deviceSettings">
    <n-form-item label="NIBP Settings">
      <n-input-number v-model:value="deviceSettings.nibp.interval" />
    </n-form-item>
    <n-form-item label="ECG Gain">
      <n-select v-model:value="deviceSettings.ecg.gain" :options="gainOptions" />
    </n-form-item>
  </n-form>
</template>
```

### Phase 5: EMR System (Week 9-10)

#### 5.1 Electronic Medical Records
```typescript
// Extract from:
// - src/views/craft/healthcare/Emr.vue
// - src/views/craft/healthcare/ViewEmr.vue

interface MedicalRecord {
  id: string
  patientId: string
  visitId: string
  diagnosis: string
  symptoms: string[]
  vitalSigns: VitalSigns[]
  medications: Medication[]
  notes: string
  attachments: File[]
  createdBy: string
  createdAt: string
}
```

#### 5.2 Visit Management
```typescript
// Extract from:
// - src/views/craft/healthcare/Visit.vue
// - src/views/craft/healthcare/ViewEkg.vue

interface PatientVisit {
  id: string
  patientId: string
  facilityId: string
  doctorId: string
  visitType: 'consultation' | 'monitoring' | 'emergency'
  startTime: string
  endTime?: string
  status: 'active' | 'completed' | 'cancelled'
  monitoringData?: MonitoringSession
}
```

### Phase 6: Administrative Management (Week 11-12)

#### 6.1 Device Management (Admin Only)
```vue
<template>
  <n-card title="Device Management">
    <!-- Multi-client device overview -->
    <n-data-table
      :columns="deviceColumns"
      :data="devices"
      :loading="loading"
    />

    <template #header-extra>
      <n-space>
        <n-button type="primary" @click="addDevice">
          Add Device
        </n-button>
        <n-button @click="bulkActivate">
          Bulk Activate
        </n-button>
      </n-space>
    </template>
  </n-card>
</template>

<script setup lang="ts">
const deviceColumns = [
  { title: 'Device ID', key: 'id' },
  { title: 'Client/Faskes', key: 'clientName' },
  { title: 'Type', key: 'type' },
  { title: 'Status', key: 'status' },
  { title: 'Last Update', key: 'lastUpdate' },
  {
    title: 'Actions',
    key: 'actions',
    render: (row) => [
      h(NButton, { onClick: () => editDevice(row) }, 'Edit'),
      h(NButton, { onClick: () => activateDevice(row) }, 'Activate')
    ]
  }
]
</script>
```

#### 6.2 User Management (Admin Only)
```typescript
// Multi-client user management
interface AdminUser {
  id: string
  name: string
  email: string
  role: UserRole
  clientId: string
  clientName: string
  permissions: Permission[]
  isActive: boolean
}

// composables/useUserManagement.ts
export function useUserManagement() {
  const users = ref<AdminUser[]>([])

  const getUsersByClient = (clientId: string) => {
    return users.value.filter(user => user.clientId === clientId)
  }

  const assignUserToClient = async (userId: string, clientId: string) => {
    await userAPI.assignToClient(userId, clientId)
  }

  return { users, getUsersByClient, assignUserToClient }
}
```

#### 6.3 Faskes Management (Multi-Client)
```vue
<template>
  <n-card title="Healthcare Facilities Management">
    <n-tabs v-model:value="activeTab">
      <n-tab-pane
        v-for="client in accessibleClients"
        :key="client.id"
        :name="client.id"
        :tab="client.name"
      >
        <faskes-list :client-id="client.id" />
      </n-tab-pane>
    </n-tabs>
  </n-card>
</template>
```

#### 6.4 Webhook Management
```typescript
// types/webhook.ts
interface WebhookConfig {
  id: string
  clientId: string
  name: string
  url: string
  events: WebhookEvent[]
  isActive: boolean
  headers: Record<string, string>
  retryConfig: {
    maxRetries: number
    retryDelay: number
  }
}

interface WebhookEvent {
  type: 'vital_signs' | 'device_alert' | 'patient_status' | 'emr_update'
  filters?: Record<string, any>
}
```

```vue
<template>
  <n-card title="Webhook Configuration">
    <n-form :model="webhookForm" ref="formRef">
      <n-form-item label="Webhook Name" path="name">
        <n-input v-model:value="webhookForm.name" />
      </n-form-item>

      <n-form-item label="Endpoint URL" path="url">
        <n-input v-model:value="webhookForm.url" placeholder="https://your-server.com/webhook" />
      </n-form-item>

      <n-form-item label="Events to Send">
        <n-checkbox-group v-model:value="webhookForm.events">
          <n-checkbox value="vital_signs">Vital Signs Updates</n-checkbox>
          <n-checkbox value="device_alert">Device Alerts</n-checkbox>
          <n-checkbox value="patient_status">Patient Status Changes</n-checkbox>
          <n-checkbox value="emr_update">EMR Updates</n-checkbox>
        </n-checkbox-group>
      </n-form-item>

      <n-form-item label="Custom Headers">
        <n-dynamic-input
          v-model:value="webhookForm.headers"
          :on-create="() => ({ key: '', value: '' })"
        >
          <template #default="{ value }">
            <n-input-group>
              <n-input v-model:value="value.key" placeholder="Header name" />
              <n-input v-model:value="value.value" placeholder="Header value" />
            </n-input-group>
          </template>
        </n-dynamic-input>
      </n-form-item>

      <n-form-item>
        <n-space>
          <n-button type="primary" @click="saveWebhook">
            Save Webhook
          </n-button>
          <n-button @click="testWebhook">
            Test Connection
          </n-button>
        </n-space>
      </n-form-item>
    </n-form>
  </n-card>
</template>
```

## Key Composables to Develop

### 1. Real-time Data Management
```typescript
// composables/useRealTimeData.ts
export function useRealTimeData<T>(endpoint: string) {
  const data = ref<T[]>([])
  const isConnected = ref(false)
  const error = ref<string | null>(null)

  let socket: WebSocket | null = null

  const connect = () => {
    socket = new WebSocket(`ws://localhost:8080/${endpoint}`)

    socket.onopen = () => {
      isConnected.value = true
    }

    socket.onmessage = (event) => {
      const newData = JSON.parse(event.data)
      data.value.push(newData)
    }

    socket.onerror = (err) => {
      error.value = 'Connection error'
    }
  }

  return { data, isConnected, error, connect }
}
```

### 2. Device Communication & Webhook Integration
```typescript
// composables/useDeviceConnection.ts
export function useDeviceConnection(deviceId: string) {
  const status = ref<'connecting' | 'connected' | 'disconnected' | 'error'>('disconnected')
  const data = ref<any>(null)

  const connectTCP = async (host: string, port: number) => {
    // TCP connection logic for medical devices
  }

  const sendCommand = async (command: DeviceCommand) => {
    // Send commands to medical devices
  }

  return { status, data, connectTCP, sendCommand }
}

// composables/useWebhookService.ts
export function useWebhookService() {
  const sendWebhookData = async (event: WebhookEvent, data: any, clientId: string) => {
    const webhooks = await webhookAPI.getActiveWebhooks(clientId, event.type)

    for (const webhook of webhooks) {
      try {
        await fetch(webhook.url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...webhook.headers
          },
          body: JSON.stringify({
            event: event.type,
            timestamp: new Date().toISOString(),
            clientId,
            data
          })
        })
      } catch (error) {
        console.error(`Webhook delivery failed for ${webhook.name}:`, error)
      }
    }
  }

  return { sendWebhookData }
}
```

### 3. Medical Data Validation
```typescript
// composables/usemedicalValidation.ts
export function useMedicalValidation() {
  const validateVitalSigns = (vitals: VitalSigns): ValidationResult => {
    const errors: string[] = []

    if (vitals.heartRate < 30 || vitals.heartRate > 200) {
      errors.push('Heart rate out of normal range')
    }

    if (vitals.bloodPressure.systolic > 200) {
      errors.push('Blood pressure critically high')
    }

    return { isValid: errors.length === 0, errors }
  }

  return { validateVitalSigns }
}
```

## TypeScript Interfaces

### Core Medical Types
```typescript
// types/medical.ts
export interface Patient {
  id: string
  firstName: string
  lastName: string
  dateOfBirth: string
  gender: 'male' | 'female' | 'other'
  medicalRecordNumber: string
  contactInfo: ContactInfo
  emergencyContact: EmergencyContact
  allergies: string[]
  medications: Medication[]
}

export interface VitalSigns {
  heartRate: number
  bloodPressure: {
    systolic: number
    diastolic: number
  }
  temperature: number
  oxygenSaturation: number
  respiratoryRate: number
  timestamp: string
}

export interface ECGPoint {
  timestamp: number
  voltage: number
  lead: string
}

export interface MonitoringAlert {
  id: string
  patientId: string
  type: 'critical' | 'warning' | 'info'
  message: string
  parameter: string
  value: number
  threshold: number
  timestamp: string
  acknowledged: boolean
}
```

## API Service Layer

### Medical Device & Management API
```typescript
// services/deviceAPI.ts
export class DeviceAPI {
  static async getDevices(facilityId?: string): Promise<MedicalDevice[]> {
    const params = facilityId ? `?facilityId=${facilityId}` : ''
    return await apiClient.get(`/api/devices${params}`)
  }

  static async getDevicesByClient(clientId: string): Promise<MedicalDevice[]> {
    return await apiClient.get(`/api/clients/${clientId}/devices`)
  }

  static async activateDevice(deviceId: string, settings: DeviceSettings): Promise<void> {
    return await apiClient.post(`/api/devices/${deviceId}/activate`, settings)
  }

  static async sendDeviceCommand(deviceId: string, command: DeviceCommand): Promise<void> {
    return await apiClient.post(`/api/devices/${deviceId}/command`, command)
  }
}

// services/managementAPI.ts
export class ManagementAPI {
  static async getClientUsers(clientId: string): Promise<AdminUser[]> {
    return await apiClient.get(`/api/clients/${clientId}/users`)
  }

  static async getAllClients(): Promise<Client[]> {
    return await apiClient.get(`/api/clients`)
  }

  static async createFaskes(clientId: string, faskes: CreateFaskesData): Promise<HealthcareFacility> {
    return await apiClient.post(`/api/clients/${clientId}/faskes`, faskes)
  }
}

// services/webhookAPI.ts
export class WebhookAPI {
  static async getWebhooks(clientId: string): Promise<WebhookConfig[]> {
    return await apiClient.get(`/api/clients/${clientId}/webhooks`)
  }

  static async createWebhook(clientId: string, webhook: CreateWebhookData): Promise<WebhookConfig> {
    return await apiClient.post(`/api/clients/${clientId}/webhooks`, webhook)
  }

  static async testWebhook(webhookId: string): Promise<{ success: boolean, message: string }> {
    return await apiClient.post(`/api/webhooks/${webhookId}/test`)
  }
}
```

## Development Guidelines

### 1. Component Design Patterns
- Use Naive UI components consistently
- Implement proper loading and error states
- Ensure responsive design for medical interfaces
- Follow accessibility standards for healthcare applications

### 2. Real-time Data Handling
- Implement proper connection management
- Handle reconnection logic
- Buffer data during connection issues
- Implement data validation before display

### 3. Medical Data Security & Multi-Client Architecture
- Never log sensitive medical data
- Implement proper encryption for data transmission
- Follow HIPAA compliance guidelines
- Implement audit trails for data access
- Ensure data isolation between clients
- Validate user permissions for multi-client access
- Secure webhook data transmission

### 4. Testing Strategy
```typescript
// tests/components/PatientMonitor.test.ts
import { mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import PatientMonitor from '@/components/monitoring/PatientMonitor.vue'

describe('PatientMonitor', () => {
  it('displays vital signs correctly', async () => {
    const wrapper = mount(PatientMonitor, {
      global: {
        plugins: [createPinia()]
      },
      props: {
        patientId: 'test-patient-123'
      }
    })

    // Test real-time data display
    // Test alert handling
    // Test device status indicators
  })
})
```

## Environment Configuration

```typescript
// env.d.ts
interface ImportMetaEnv {
  readonly VITE_API_BASE_URL: string
  readonly VITE_WEBSOCKET_URL: string
  readonly VITE_TCP_MONITORING_HOST: string
  readonly VITE_TCP_MONITORING_PORT: string
  readonly VITE_ENVIRONMENT: 'development' | 'staging' | 'production'
}
```

## Deployment Considerations

### 1. Build Configuration
```typescript
// vite.config.ts
export default defineConfig({
  plugins: [vue()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'monitoring': ['echarts', 'ws'],
          'ui': ['naive-ui'],
          'vendor': ['vue', 'vue-router', 'pinia']
        }
      }
    }
  }
})
```

### 2. Performance Optimization
- Lazy load monitoring components
- Implement virtual scrolling for large datasets
- Optimize chart rendering for real-time data
- Use Web Workers for data processing

## Next Steps

1. **Set up the basic project structure** with proper TypeScript configuration and multi-client support
2. **Implement authentication & authorization system** with role-based permissions and multi-client access
3. **Build the patient monitoring features** as they are the core functionality with real-time data
4. **Add healthcare management features** progressively with client-specific data isolation
5. **Implement device management** with TCP communication and cross-client device oversight
6. **Build the EMR system** with proper data validation and client separation
7. **Add administrative management features** with:
   - Multi-client device management
   - Cross-client user management
   - Faskes management per client
   - Webhook configuration and testing
8. **Implement webhook integration** for real-time data delivery to client systems

## Key Architectural Considerations

### Multi-Client Architecture
- **Data Isolation**: Ensure complete separation of data between different healthcare organizations
- **Permission System**: Implement granular permissions for different user roles and multi-client access
- **Client Context**: Always maintain awareness of which client/organization data belongs to
- **Webhook Security**: Secure delivery of sensitive medical data via webhooks with proper authentication

### Administrative Access Pattern
- **No Separate Admin Panel**: Admin users access the same interface as regular users
- **Permission-Based UI**: Show/hide management features based on user permissions
- **Client Switching**: Allow admin users to switch between different client contexts
- **Unified Experience**: Maintain consistent UX between regular and administrative functions

This approach allows for incremental development while maintaining focus on the core telemedicine functionality and administrative oversight capabilities.