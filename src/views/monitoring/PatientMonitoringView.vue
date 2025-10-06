<template>
  <div class="fullscreen-view monitoring-container">
    <NLayout has-sider class="monitoring-layout">
      <NavigationSidebar ref="navigationRef" />

      <NLayout>
        <AppHeader
          :breadcrumbs="breadcrumbs"
          :notification-count="alertCount"
          @client-change="handleClientChange"
        />

        <NLayoutContent content-style="padding: 24px;">
          <div class="monitoring-content">
            <!-- Device Selection Header -->
            <NCard class="device-selection-card">
              <div class="device-selection-header">
                <div class="device-info">
                  <NIcon size="24" color="#1890ff">
                    <Settings />
                  </NIcon>
                  <div class="device-details">
                    <h4>Medical Device Connection</h4>
                    <div class="device-meta">
                      <NTag v-if="selectedDeviceId" type="info" size="small">
                        Device: {{ selectedDeviceId }}
                      </NTag>
                      <NTag
                        :type="isConnected ? 'success' : 'error'"
                        size="small"
                      >
                        {{ isConnected ? 'Connected' : 'Disconnected' }}
                      </NTag>
                      <NTag v-if="isTcpConnection" type="warning" size="small">
                        TCP Device
                      </NTag>
                    </div>
                  </div>
                </div>
                <div class="device-actions">
                  <NSelect
                    v-model:value="selectedDeviceId"
                    :options="deviceOptions"
                    placeholder="Select Medical Device"
                    style="width: 250px;"
                    @update:value="handleDeviceChange"
                    :loading="deviceOptions.length === 0"
                  />
                  <NButton
                    :type="monitoringStatus === 'active' ? 'error' : 'primary'"
                    @click="startMonitoring"
                    :disabled="!selectedDeviceId"
                    :loading="connectionStatus === 'connecting'"
                  >
                    {{ monitoringStatus === 'active' ? 'Stop Monitoring' : 'Start Monitoring' }}
                  </NButton>
                </div>
              </div>
              <div v-if="error" class="error-message">
                <NText type="error">{{ error }}</NText>
              </div>
            </NCard>

            <!-- Patient Selection Header -->
            <NCard class="patient-header-card">
              <div class="patient-header">
                <div class="patient-info">
                  <NAvatar size="large" :style="{ backgroundColor: '#1890ff' }">
                    {{ getPatientInitials(selectedPatient) }}
                  </NAvatar>
                  <div class="patient-details">
                    <h3>{{ selectedPatient?.name || 'Select Patient' }}</h3>
                    <div class="patient-meta">
                      <NTag v-if="selectedPatient?.id" type="info" size="small">
                        ID: {{ selectedPatient.id }}
                      </NTag>
                      <NTag v-if="selectedPatient?.room" type="default" size="small">
                        Room: {{ selectedPatient.room }}
                      </NTag>
                      <NTag
                        v-if="monitoringStatus"
                        :type="monitoringStatus === 'active' ? 'success' : 'warning'"
                        size="small"
                      >
                        {{ monitoringStatus === 'active' ? 'Monitoring Active' : 'Monitoring Inactive' }}
                      </NTag>
                    </div>
                  </div>
                </div>
                <div class="patient-actions">
                  <NSelect
                    v-model:value="selectedPatientId"
                    :options="patientOptions"
                    placeholder="Select Patient"
                    style="width: 200px;"
                    @update:value="handlePatientChange"
                  />
                  <NButton
                    type="primary"
                    :disabled="!selectedPatient"
                    @click="startMonitoring"
                  >
                    {{ monitoringStatus === 'active' ? 'Stop Monitoring' : 'Start Monitoring' }}
                  </NButton>
                </div>
              </div>
            </NCard>

            <!-- Main Monitoring Grid -->
            <NGrid v-if="selectedPatient" :cols="12" :x-gap="16" :y-gap="16" class="monitoring-grid">
              <!-- Vital Signs Cards -->
              <NGi :span="3">
                <NCard title="Heart Rate" class="vital-card heart-rate">
                  <div class="vital-display">
                    <div class="vital-value">{{ currentVitals.heartRate }}</div>
                    <div class="vital-unit">BPM</div>
                    <div class="vital-status">
                      <NTag :type="getVitalStatus('heartRate').type" size="small">
                        {{ getVitalStatus('heartRate').label }}
                      </NTag>
                    </div>
                  </div>
                  <div class="vital-trend">
                    <NIcon size="16" :color="getVitalTrendColor('heartRate')">
                      <TrendingUp v-if="vitalTrends.heartRate === 'up'" />
                      <TrendingDown v-else-if="vitalTrends.heartRate === 'down'" />
                      <Minus v-else />
                    </NIcon>
                  </div>
                </NCard>
              </NGi>

              <NGi :span="3">
                <NCard title="Blood Pressure" class="vital-card blood-pressure">
                  <div class="vital-display">
                    <div class="vital-value">
                      {{ currentVitals.bloodPressure.systolic }}/{{ currentVitals.bloodPressure.diastolic }}
                    </div>
                    <div class="vital-unit">mmHg</div>
                    <div class="vital-status">
                      <NTag :type="getVitalStatus('bloodPressure').type" size="small">
                        {{ getVitalStatus('bloodPressure').label }}
                      </NTag>
                    </div>
                  </div>
                  <div class="vital-trend">
                    <NIcon size="16" :color="getVitalTrendColor('bloodPressure')">
                      <TrendingUp v-if="vitalTrends.bloodPressure === 'up'" />
                      <TrendingDown v-else-if="vitalTrends.bloodPressure === 'down'" />
                      <Minus v-else />
                    </NIcon>
                  </div>
                </NCard>
              </NGi>

              <NGi :span="3">
                <NCard title="Temperature" class="vital-card temperature">
                  <div class="vital-display">
                    <div class="vital-value">{{ currentVitals.temperature }}</div>
                    <div class="vital-unit">°C</div>
                    <div class="vital-status">
                      <NTag :type="getVitalStatus('temperature').type" size="small">
                        {{ getVitalStatus('temperature').label }}
                      </NTag>
                    </div>
                  </div>
                  <div class="vital-trend">
                    <NIcon size="16" :color="getVitalTrendColor('temperature')">
                      <TrendingUp v-if="vitalTrends.temperature === 'up'" />
                      <TrendingDown v-else-if="vitalTrends.temperature === 'down'" />
                      <Minus v-else />
                    </NIcon>
                  </div>
                </NCard>
              </NGi>

              <NGi :span="3">
                <NCard title="Oxygen Saturation" class="vital-card oxygen">
                  <div class="vital-display">
                    <div class="vital-value">{{ currentVitals.oxygenSaturation }}</div>
                    <div class="vital-unit">%</div>
                    <div class="vital-status">
                      <NTag :type="getVitalStatus('oxygenSaturation').type" size="small">
                        {{ getVitalStatus('oxygenSaturation').label }}
                      </NTag>
                    </div>
                  </div>
                  <div class="vital-trend">
                    <NIcon size="16" :color="getVitalTrendColor('oxygenSaturation')">
                      <TrendingUp v-if="vitalTrends.oxygenSaturation === 'up'" />
                      <TrendingDown v-else-if="vitalTrends.oxygenSaturation === 'down'" />
                      <Minus v-else />
                    </NIcon>
                  </div>
                </NCard>
              </NGi>

              <!-- ECG Monitor -->
              <NGi :span="12">
                <NCard title="ECG Monitor" class="ecg-card">
                  <template #header-extra>
                    <NSpace>
                      <NTag :type="isConnected ? 'success' : 'default'">
                        {{ isConnected ? `${ecgData.length} Leads Active` : 'No Signal' }}
                      </NTag>
                      <NButton
                        v-if="isConnected && isTcpConnection"
                        @click="startNIBP"
                        size="small"
                        type="primary"
                      >
                        Start NIBP
                      </NButton>
                    </NSpace>
                  </template>

                  <div class="ecg-container">
                    <div class="ecg-waveform" ref="ecgChartRef">
                      <!-- ECG Chart will be rendered here in Phase 2 -->
                      <div v-if="!isConnected" class="ecg-placeholder">
                        <NIcon size="48" color="#ccc">
                          <Activity />
                        </NIcon>
                        <p>ECG Waveform Visualization</p>
                        <NText depth="3">
                          {{ selectedDeviceId ? 'Connect to device to view real-time ECG data' : 'Select and connect to a medical device' }}
                        </NText>
                      </div>

                      <div v-else class="ecg-connected">
                        <NIcon size="48" color="#52c41a">
                          <Activity />
                        </NIcon>
                        <p>Device Connected - ECG Data Streaming</p>
                        <NText depth="3">12-Lead ECG waveforms will be displayed here in Phase 2</NText>
                        <div class="ecg-data-info">
                          <NSpace>
                            <NTag type="info">{{ ecgData.length }} Active Leads</NTag>
                            <NTag type="success" v-if="vitalSigns">HR: {{ vitalSigns.heartRate }} BPM</NTag>
                            <NTag type="info" v-if="isTcpConnection">TCP Protocol</NTag>
                          </NSpace>
                        </div>
                      </div>
                    </div>

                    <div class="ecg-controls">
                      <NSpace>
                        <NSelect
                          v-model:value="selectedGain"
                          :options="gainOptions"
                          style="width: 120px;"
                          placeholder="Gain"
                          :disabled="!isConnected"
                        />
                        <NSelect
                          v-model:value="selectedSpeed"
                          :options="speedOptions"
                          style="width: 120px;"
                          placeholder="Speed"
                          :disabled="!isConnected"
                        />

                        <!-- TCP Device Specific Controls -->
                        <template v-if="isTcpConnection && isConnected">
                          <NSelect
                            v-model:value="selectedTcpGain"
                            :options="tcpGainOptions"
                            style="width: 100px;"
                            placeholder="TCP Gain"
                            @update:value="updateECGGain"
                          />
                          <NSelect
                            v-model:value="selectedTcpEcgFilter"
                            :options="tcpEcgFilterOptions"
                            style="width: 120px;"
                            placeholder="Filter"
                            @update:value="updateECGFilter"
                          />
                        </template>
                      </NSpace>
                    </div>
                  </div>
                </NCard>
              </NGi>

              <!-- Device Status -->
              <!-- <NGi :span="4">
                <NCard title="Device Status" class="device-status-card">
                  <NList>
                    <NListItem v-for="device in deviceStatus" :key="device.id">
                      <NThing :title="device.name">
                        <template #description>
                          <NText depth="3">{{ device.type }} - {{ device.company }}</NText>
                        </template>
                        <template #action>
                          <div class="device-status-indicator">
                            <div
                              class="status-dot"
                              :class="`status-${device.status}`"
                            ></div>
                            <NText :type="getDeviceStatusType(device.status)">
                              {{ device.status.toUpperCase() }}
                            </NText>
                          </div>
                        </template>
                      </NThing>
                    </NListItem>
                  </NList>
                </NCard>
              </NGi> -->

              <!-- Recent Alerts -->
              <NGi :span="6">
                <NCard title="Recent Alerts" class="alerts-card">
                  <NList>
                    <NListItem v-for="alert in recentAlerts" :key="alert.id">
                      <NThing>
                        <template #description>
                          <div class="alert-item">
                            <div class="alert-content">
                              <NText :type="getAlertType(alert.type)">{{ alert.message }}</NText>
                              <NText depth="3" style="font-size: 12px;">
                                {{ formatTime(alert.timestamp) }}
                              </NText>
                            </div>
                            <NButton
                              v-if="!alert.acknowledged"
                              text
                              type="primary"
                              size="small"
                              @click="acknowledgeAlert(alert.id)"
                            >
                              Acknowledge
                            </NButton>
                          </div>
                        </template>
                      </NThing>
                    </NListItem>
                  </NList>
                </NCard>
              </NGi>

              <!-- Quick Actions -->
              <NGi :span="6">
                <NCard title="Quick Actions" class="actions-card">
                  <NSpace vertical>
                    <NButton type="primary" block @click="addNote">
                      <template #icon>
                        <NIcon><FileText /></NIcon>
                      </template>
                      Add Clinical Note
                    </NButton>
                    <NButton block @click="captureSnapshot">
                      <template #icon>
                        <NIcon><Camera /></NIcon>
                      </template>
                      Capture Data Snapshot
                    </NButton>
                    <NButton block @click="configureAlerts">
                      <template #icon>
                        <NIcon><Settings /></NIcon>
                      </template>
                      Configure Alerts
                    </NButton>
                    <NButton block @click="exportData">
                      <template #icon>
                        <NIcon><Download /></NIcon>
                      </template>
                      Export Monitoring Data
                    </NButton>
                  </NSpace>
                </NCard>
              </NGi>
            </NGrid>

            <!-- No Patient Selected State -->
            <div v-else class="no-patient-state">
              <NEmpty description="Please select a patient to start monitoring">
                <template #extra>
                  <NButton type="primary" @click="selectFirstPatient">
                    Select First Available Patient
                  </NButton>
                </template>
              </NEmpty>
            </div>
          </div>
        </NLayoutContent>
      </NLayout>
    </NLayout>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import {
  NLayout,
  NLayoutContent,
  NCard,
  NGrid,
  NGi,
  NSelect,
  NButton,
  NAvatar,
  NTag,
  NIcon,
  NList,
  NListItem,
  NThing,
  NSpace,
  NText,
  NEmpty,
  useMessage
} from 'naive-ui'
import {
  Activity,
  TrendingUp,
  TrendingDown,
  Minus,
  FileText,
  Camera,
  Settings,
  Download
} from '@vicons/tabler'
import { useAuthStore } from '@/stores/auth'
import NavigationSidebar from '@/components/layout/NavigationSidebar.vue'
import AppHeader from '@/components/layout/AppHeader.vue'
import { usePatientMonitoring } from '@/composables/usePatientMonitoring'
import type {
  VitalSigns,
  Patient,
  DeviceStatus,
  MonitoringAlert
} from '@/types/medical'

// Additional types for component-specific needs
interface VitalStatusResult {
  type: 'default' | 'success' | 'warning' | 'error'
  label: string
}

interface PatientOption {
  label: string
  value: string
}

interface ECGOption {
  label: string
  value: string
}

const message = useMessage()
const authStore = useAuthStore()

// Refs
const navigationRef = ref()
const ecgChartRef = ref()
const selectedPatientId = ref<string | null>(null)
const selectedDeviceId = ref<string | null>(null)
const monitoringStatus = ref<'active' | 'inactive'>('inactive')

// Initialize patient monitoring composable
const {
  vitalSigns,
  ecgData,
  patientInfo,
  isConnected,
  connectionStatus,
  deviceOptions,
  error,
  isTcpConnection,
  gainOptions,
  speedOptions,
  tcpGainOptions,
  tcpEcgFilterOptions,
  selectedGain,
  selectedSpeed,
  selectedTcpGain,
  selectedTcpEcgFilter,
  connect,
  disconnect,
  startNIBP,
  stopNIBP,
  updateECGGain,
  updateECGFilter
} = usePatientMonitoring(selectedDeviceId)

// ECG display options (for UI compatibility)
const ecgLead = ref('Lead II')
const ecgSpeed = computed(() => selectedSpeed.value.label)
const ecgGain = computed(() => selectedGain.value.label)

// Breadcrumbs
const breadcrumbs = ref([
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'monitoring', label: 'Patient Monitoring' }
])

// Mock data - will be replaced with real API calls
const mockPatients: Patient[] = [
  { id: 'PT001', name: 'John Smith', room: 'ICU-101', medicalRecordNumber: 'MRN-001' },
  { id: 'PT002', name: 'Jane Doe', room: 'ICU-102', medicalRecordNumber: 'MRN-002' },
  { id: 'PT003', name: 'Bob Wilson', room: 'ICU-103', medicalRecordNumber: 'MRN-003' }
]

const mockVitals: VitalSigns = {
  heartRate: 75,
  bloodPressure: { systolic: 120, diastolic: 80 },
  temperature: 36.8,
  oxygenSaturation: 98,
  respiratoryRate: 16,
  timestamp: new Date().toISOString()
}

const mockDeviceStatus: DeviceStatus[] = [
  { id: 'DEV001', name: 'Philips ECG Monitor', type: 'ECG', status: 'online', lastUpdate: '2 min ago', company: 'Philips' },
  { id: 'DEV002', name: 'Omron BP Monitor', type: 'NIBP', status: 'online', lastUpdate: '5 min ago', company: 'Omron' },
  { id: 'DEV003', name: 'Masimo Pulse Oximeter', type: 'SpO2', status: 'online', lastUpdate: '1 min ago', company: 'Masimo' },
  { id: 'DEV004', name: 'Braun Thermometer', type: 'Temperature', status: 'offline', lastUpdate: '15 min ago', company: 'Braun' }
]

const mockAlerts: MonitoringAlert[] = [
  {
    id: 'ALT001',
    patientId: 'PT001',
    type: 'warning',
    message: 'Heart rate trending high',
    parameter: 'heartRate',
    value: 85,
    threshold: 80,
    timestamp: new Date(Date.now() - 5 * 60000).toISOString(),
    acknowledged: false
  },
  {
    id: 'ALT002',
    patientId: 'PT001',
    type: 'info',
    message: 'Blood pressure measured',
    parameter: 'bloodPressure',
    value: 120,
    threshold: 140,
    timestamp: new Date(Date.now() - 10 * 60000).toISOString(),
    acknowledged: true
  }
]

// Computed properties
const patientOptions = computed((): PatientOption[] =>
  mockPatients.map(patient => ({
    label: `${patient.name} (${patient.room})`,
    value: patient.id
  }))
)

const selectedPatient = computed((): Patient | undefined =>
  mockPatients.find(patient => patient.id === selectedPatientId.value)
)

// Replace mock data with real reactive data
const currentVitals = computed((): VitalSigns => {
  if (vitalSigns.value) {
    return vitalSigns.value
  }
  // Fallback to default values when no data available
  return {
    heartRate: 0,
    bloodPressure: { systolic: 0, diastolic: 0, map: 0 },
    temperature: 0,
    oxygenSaturation: 0,
    respiratoryRate: 0,
    pulseRate: 0,
    timestamp: new Date().toISOString()
  }
})

const deviceStatus = ref(mockDeviceStatus)
const recentAlerts = ref(mockAlerts)
const alertCount = computed(() => recentAlerts.value.filter(alert => !alert.acknowledged).length)

const vitalTrends = ref({
  heartRate: 'up',
  bloodPressure: 'stable',
  temperature: 'stable',
  oxygenSaturation: 'stable'
})

// ECG options (currently unused but kept for future phases)
const ecgLeadOptions: ECGOption[] = [
  { label: 'Lead I', value: 'Lead I' },
  { label: 'Lead II', value: 'Lead II' },
  { label: 'Lead III', value: 'Lead III' },
  { label: 'V1', value: 'V1' },
  { label: 'V2', value: 'V2' }
]

const ecgSpeedOptions: ECGOption[] = [
  { label: '12.5mm/s', value: '12.5mm/s' },
  { label: '25mm/s', value: '25mm/s' },
  { label: '50mm/s', value: '50mm/s' }
]

const ecgGainOptions: ECGOption[] = [
  { label: '0.5x', value: '0.5x' },
  { label: '1x', value: '1x' },
  { label: '2x', value: '2x' }
]

// Methods
const getPatientInitials = (patient?: Patient): string => {
  if (!patient) return '?'
  return patient.name.split(' ').map(n => n[0]).join('').toUpperCase()
}

const handlePatientChange = (patientId: string): void => {
  selectedPatientId.value = patientId
  monitoringStatus.value = 'inactive'
  message.info(`Selected patient: ${selectedPatient.value?.name}`)
}

const handleClientChange = (clientId: string): void => {
  console.log('Client changed to:', clientId)
}

const startMonitoring = async (): Promise<void> => {
  if (monitoringStatus.value === 'active') {
    // Stop monitoring
    disconnect()
    monitoringStatus.value = 'inactive'
    message.warning('Monitoring stopped')
  } else {
    // Start monitoring
    if (!selectedDeviceId.value) {
      message.error('Please select a medical device first')
      return
    }

    try {
      await connect()
      monitoringStatus.value = 'active'
      message.success('Monitoring started')
    } catch (err) {
      message.error('Failed to start monitoring')
      console.error('Monitoring error:', err)
    }
  }
}

// Handle device selection change
const handleDeviceChange = (deviceId: string): void => {
  selectedDeviceId.value = deviceId

  if (monitoringStatus.value === 'active') {
    // Auto-reconnect if currently monitoring
    setTimeout(() => startMonitoring(), 500)
  }
}

// Watch connection status for UI updates
watch(isConnected, (connected) => {
  if (!connected && monitoringStatus.value === 'active') {
    monitoringStatus.value = 'inactive'
  }
})

// Update monitoring status based on connection
watch(connectionStatus, (status) => {
  if (status === 'connected') {
    monitoringStatus.value = 'active'
  } else if (status === 'disconnected' || status === 'error') {
    monitoringStatus.value = 'inactive'
  }
})

const getVitalStatus = (vitalType: string): VitalStatusResult => {
  const vitals = currentVitals.value

  // Return disconnected status if no data
  if (!isConnected.value || !vitalSigns.value) {
    return { type: 'default', label: 'No Data' }
  }

  switch (vitalType) {
    case 'heartRate':
      if (vitals.heartRate === 0) return { type: 'default', label: 'No Data' }
      if (vitals.heartRate < 60) return { type: 'warning', label: 'Bradycardia' }
      if (vitals.heartRate > 100) return { type: 'warning', label: 'Tachycardia' }
      if (vitals.heartRate > 150) return { type: 'error', label: 'Critical High' }
      return { type: 'success', label: 'Normal' }

    case 'bloodPressure':
      if (vitals.bloodPressure.systolic === 0) return { type: 'default', label: 'No Data' }
      if (vitals.bloodPressure.systolic > 180 || vitals.bloodPressure.diastolic > 110)
        return { type: 'error', label: 'Hypertensive Crisis' }
      if (vitals.bloodPressure.systolic > 140 || vitals.bloodPressure.diastolic > 90)
        return { type: 'warning', label: 'High' }
      if (vitals.bloodPressure.systolic < 90 || vitals.bloodPressure.diastolic < 60)
        return { type: 'warning', label: 'Low' }
      return { type: 'success', label: 'Normal' }

    case 'temperature':
      if (vitals.temperature === 0) return { type: 'default', label: 'No Data' }
      if (vitals.temperature > 38.5) return { type: 'error', label: 'High Fever' }
      if (vitals.temperature > 37.5) return { type: 'warning', label: 'Fever' }
      if (vitals.temperature < 35) return { type: 'error', label: 'Hypothermia' }
      if (vitals.temperature < 36) return { type: 'warning', label: 'Low' }
      return { type: 'success', label: 'Normal' }

    case 'oxygenSaturation':
      if (vitals.oxygenSaturation === 0) return { type: 'default', label: 'No Data' }
      if (vitals.oxygenSaturation < 90) return { type: 'error', label: 'Critical Low' }
      if (vitals.oxygenSaturation < 95) return { type: 'warning', label: 'Low' }
      return { type: 'success', label: 'Normal' }

    default:
      return { type: 'default', label: 'Unknown' }
  }
}

const getVitalTrendColor = (vitalType: string): string => {
  const trend = vitalTrends.value[vitalType as keyof typeof vitalTrends.value]
  switch (trend) {
    case 'up': return '#f5222d'
    case 'down': return '#52c41a'
    default: return '#d9d9d9'
  }
}

const getDeviceStatusType = (status: string): 'success' | 'error' | 'warning' | 'default' => {
  switch (status) {
    case 'online': return 'success'
    case 'offline': return 'error'
    case 'error': return 'error'
    case 'limit': return 'warning'
    case 'handle': return 'warning'
    default: return 'default'
  }
}

const getAlertType = (alertType: string): 'error' | 'warning' | 'info' | 'default' => {
  switch (alertType) {
    case 'critical': return 'error'
    case 'warning': return 'warning'
    case 'info': return 'info'
    default: return 'default'
  }
}

const formatTime = (timestamp: string): string => {
  const date = new Date(timestamp)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / 60000)

  if (diffMins < 1) return 'Just now'
  if (diffMins < 60) return `${diffMins} min ago`
  const diffHours = Math.floor(diffMins / 60)
  return `${diffHours}h ${diffMins % 60}m ago`
}

const selectFirstPatient = (): void => {
  if (mockPatients.length > 0) {
    selectedPatientId.value = mockPatients[0].id
  }
}

const acknowledgeAlert = (alertId: string): void => {
  const alert = recentAlerts.value.find(a => a.id === alertId)
  if (alert) {
    alert.acknowledged = true
    message.success('Alert acknowledged')
  }
}

const addNote = (): void => {
  message.info('Clinical notes feature coming soon')
}

const captureSnapshot = (): void => {
  message.info('Data snapshot captured')
}

const configureAlerts = (): void => {
  message.info('Alert configuration coming soon')
}

const exportData = (): void => {
  message.info('Data export feature coming soon')
}

onMounted(() => {
  // Auto-select first patient for demo
  if (mockPatients.length > 0) {
    selectedPatientId.value = mockPatients[0].id
  }
})
</script>

<style scoped>
.monitoring-container {
  flex-direction: column;
}

.monitoring-layout {
  height: 100vh !important;
  width: 100vw !important;
}

.monitoring-container :deep(.n-layout) {
  height: 100% !important;
  margin: 0 !important;
  padding: 0 !important;
}

.monitoring-content {
  display: flex;
  flex-direction: column;
  gap: 24px;
  height: 100%;
}

.device-selection-card {
  margin-bottom: 24px;
}

.device-selection-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.device-info {
  display: flex;
  align-items: center;
  gap: 16px;
}

.device-details h4 {
  margin: 0 0 8px 0;
  font-size: 18px;
  font-weight: 600;
}

.device-meta {
  display: flex;
  gap: 8px;
}

.device-actions {
  display: flex;
  gap: 16px;
  align-items: center;
}

.error-message {
  margin-top: 16px;
  padding: 12px;
  background-color: #fff2f0;
  border: 1px solid #ffccc7;
  border-radius: 6px;
}

.patient-header-card {
  margin-bottom: 24px;
}

.patient-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.patient-info {
  display: flex;
  align-items: center;
  gap: 16px;
}

.patient-details h3 {
  margin: 0 0 8px 0;
  font-size: 20px;
  font-weight: 600;
}

.patient-meta {
  display: flex;
  gap: 8px;
}

.patient-actions {
  display: flex;
  gap: 16px;
  align-items: center;
}

.monitoring-grid {
  flex: 1;
}

.vital-card {
  position: relative;
}

.vital-display {
  text-align: center;
  padding: 16px 0;
}

.vital-value {
  font-size: 32px;
  font-weight: 700;
  line-height: 1;
  margin-bottom: 4px;
}

.vital-unit {
  font-size: 14px;
  color: #666;
  margin-bottom: 8px;
}

.vital-status {
  display: flex;
  justify-content: center;
}

.vital-trend {
  position: absolute;
  top: 16px;
  right: 16px;
}

.ecg-container {
  height: 400px;
  display: flex;
  flex-direction: column;
}

.ecg-waveform {
  flex: 1;
  background: #000;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 16px;
}

.ecg-placeholder,
.ecg-connected {
  text-align: center;
  color: white;
}

.ecg-placeholder p,
.ecg-connected p {
  margin: 16px 0 8px 0;
  font-size: 18px;
  font-weight: 600;
}

.ecg-data-info {
  margin-top: 16px;
}

.ecg-controls {
  padding-top: 16px;
  border-top: 1px solid #f0f0f0;
}

.device-status-indicator {
  display: flex;
  align-items: center;
  gap: 8px;
}

.status-dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  flex-shrink: 0;
}

.status-dot.status-online {
  background-color: #52c41a;
}

.status-dot.status-offline {
  background-color: #ff4d4f;
}

.status-dot.status-error {
  background-color: #ff4d4f;
}

.status-dot.status-limit {
  background-color: #faad14;
}

.status-dot.status-handle {
  background-color: #faad14;
}

.alert-item {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  width: 100%;
  gap: 16px;
}

.alert-content {
  flex: 1;
}

.no-patient-state {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 400px;
}

.actions-card {
  height: fit-content;
}

@media (max-width: 1200px) {
  .monitoring-grid :deep(.n-gi) {
    grid-column: span 6 !important;
  }

  .monitoring-grid :deep(.n-gi:nth-child(5)) {
    grid-column: span 12 !important;
  }
}

@media (max-width: 768px) {
  .patient-header {
    flex-direction: column;
    gap: 16px;
    align-items: flex-start;
  }

  .patient-actions {
    width: 100%;
    justify-content: stretch;
  }

  .monitoring-grid :deep(.n-gi) {
    grid-column: span 12 !important;
  }
}
</style>