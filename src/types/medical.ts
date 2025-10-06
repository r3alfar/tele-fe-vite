// Core Medical Types as per CLAUDE.md specifications

export interface Patient {
  id: string
  firstName: string
  lastName: string
  name?: string  // Computed full name
  dateOfBirth: string
  gender: 'male' | 'female' | 'other'
  medicalRecordNumber: string
  room?: string
  contactInfo: ContactInfo
  emergencyContact: EmergencyContact
  allergies: string[]
  medications: Medication[]
}

export interface ContactInfo {
  phone: string
  email?: string
  address: string
  city: string
  state: string
  zipCode: string
}

export interface EmergencyContact {
  name: string
  relationship: string
  phone: string
  email?: string
}

export interface Medication {
  id: string
  name: string
  dosage: string
  frequency: string
  prescribedBy: string
  startDate: string
  endDate?: string
  isActive: boolean
}

export interface VitalSigns {
  heartRate: number
  bloodPressure: {
    systolic: number
    diastolic: number
    map: number
  }
  temperature: number
  oxygenSaturation: number
  respiratoryRate: number
  pulseRate: number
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

export interface DeviceStatus {
  id: string
  name: string
  type: 'ECG' | 'NIBP' | 'SpO2' | 'Temperature' | 'Respirator' | 'Monitor'
  status: 'online' | 'offline' | 'error' | 'limit' | 'handle'
  lastUpdate: string
  company: string
  model?: string
  serialNumber?: string
  facilityId?: string
  settings?: DeviceSettings
}

export interface DeviceSettings {
  ecg?: {
    gain: string
    speed: string
    leads: string[]
  }
  nibp?: {
    interval: number
    alarmLimits: {
      systolicHigh: number
      systolicLow: number
      diastolicHigh: number
      diastolicLow: number
    }
  }
  spo2?: {
    alarmLimits: {
      high: number
      low: number
    }
  }
  temperature?: {
    unit: 'celsius' | 'fahrenheit'
    alarmLimits: {
      high: number
      low: number
    }
  }
}

export interface DeviceCommand {
  id: string
  type: 'start_monitoring' | 'stop_monitoring' | 'calibrate' | 'reset' | 'configure'
  parameters?: Record<string, any>
  timestamp: string
}

export interface MedicalDevice {
  id: string
  serialNumber: string
  type: DeviceType
  model: string
  manufacturer: string
  status: DeviceStatus['status']
  facilityId: string
  lastCalibration: string
  settings: DeviceSettings
  isActive: boolean
}

export type DeviceType = 'ECG' | 'NIBP' | 'SpO2' | 'Temperature' | 'Respirator' | 'Monitor' | 'Ventilator'

export interface MonitoringSession {
  id: string
  patientId: string
  deviceIds: string[]
  startTime: string
  endTime?: string
  status: 'active' | 'paused' | 'completed' | 'error'
  vitalSigns: VitalSigns[]
  alerts: MonitoringAlert[]
  notes: ClinicalNote[]
}

export interface ClinicalNote {
  id: string
  patientId: string
  sessionId?: string
  content: string
  type: 'observation' | 'intervention' | 'assessment' | 'plan'
  createdBy: string
  createdAt: string
  attachments?: string[]
}

export interface ValidationResult {
  isValid: boolean
  errors: string[]
  warnings?: string[]
}

export interface VitalThresholds {
  heartRate: { min: number; max: number }
  bloodPressure: {
    systolic: { min: number; max: number }
    diastolic: { min: number; max: number }
  }
  temperature: { min: number; max: number }
  oxygenSaturation: { min: number; max: number }
  respiratoryRate: { min: number; max: number }
}

export interface HealthcareFacility {
  id: string
  name: string
  type: string
  address: string
  contactInfo: ContactInfo
  status: 'active' | 'inactive'
  devices: MedicalDevice[]
  capacity: number
  currentOccupancy: number
}

export interface MedicalUser {
  id: string
  name: string
  email: string
  role: 'doctor' | 'nurse' | 'admin' | 'technician'
  facilityId: string
  specialization?: string
  licenseNumber?: string
  permissions: string[]
  isActive: boolean
}

// Medical Record Types
export interface MedicalRecord {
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
  lastModified: string
}

export interface PatientVisit {
  id: string
  patientId: string
  facilityId: string
  doctorId: string
  visitType: 'consultation' | 'monitoring' | 'emergency' | 'routine'
  startTime: string
  endTime?: string
  status: 'active' | 'completed' | 'cancelled'
  monitoringData?: MonitoringSession
  diagnosis?: string
  treatmentPlan?: string
  notes: ClinicalNote[]
}

// Real-time Monitoring Interfaces (for PatientMonitoring integration)

export interface ECGData {
  leadName: string
  data: number[]
  sampleRate: number
  timestamp: string
  statistics?: {
    min: number
    max: number
    mean: number
    stdDev: number
    range: number
    variance: number
  }
}

export interface DeviceInfo {
  id: string
  name: string
  type: 'tcp' | 'websocket'
  serialNumber: string
  preferredName: string
  deviceType?: string
  isConnected: boolean
  lastUpdate: string
}

export interface PatientInfo {
  name: string
  age: string
  gender: string
  nationalCode: string
  description: string
  doctorResume: string
}

export interface ECGConfiguration {
  gain: string
  speed: string
  tcpGain?: string
  ecgFilter?: string
  wires: string
  masterLead: string
  notchFilter: string
  ecgPaceEnabled: boolean
}

// WebSocket Message Types (based on existing PatientMonitoring.vue protocol)
export interface WebSocketMessage {
  // Device identification
  AmbulanceCode?: string
  VisitTime?: string

  // ECG Data
  ECG?: {
    Signal: number[][]
    Hr: number
    Wires: string
    MasterLead: string
    EcgFilter: string
    NotchFilter: string
    Paces?: {
      data: number[]
    }
    Resp: number
  }

  // SpO2 Data
  SpO2?: {
    Spo2: number
    PulseRate: number
    Pleth?: number[]
  }

  // Blood Pressure Data
  NIBP?: {
    NibpSys: number
    NibpDia: number
    NibpMap: number
  }

  // Temperature Data
  Temp?: {
    Temp1: number
    Temp2: number
  }

  // CO2/Respiratory Data
  CO2?: {
    RR: number
    EtCO2: number
    FiCO2: number
  }

  // Patient Information
  Mission?: {
    PatientName: string
    PatientAge: string
    PatientGender: string
    PatientID: string
    Description: string
  }

  // TCP Device Patient Info
  patientInfo?: {
    name: string
    birth: string
    gender: number
    caseNo: string
    dept: string
    doctor: string
  }

  // Metadata for TCP devices
  _metadata?: {
    source: string
  }

  // Error handling
  error?: boolean
  message?: string
}

export interface DataSnapshot {
  id: string
  timestamp: string
  rawTimestamp: string
  deviceCode: string
  connectionType: 'tcp' | 'websocket'
  patientInfo: PatientInfo
  vitalSigns: VitalSigns
  ecgConfiguration: ECGConfiguration
  waveformData: Record<string, {
    data: number[]
    sampleCount: number
    timestamp: string
    leadType: string
    bufferSize: number
    samplingRate: number
    durationSeconds: number
    totalBufferDurationSeconds: number
    statistics: {
      min: number
      max: number
      mean: number
      stdDev: number
      range: number
      variance: number
    } | null
  }>
  systemInfo: {
    connectionState: boolean
    tcpConnection: boolean
    lastDataTimestamp: number
    bufferSizes: Record<string, number>
  }
  metadata: {
    captureMethod: string
    softwareVersion: string
    dataQuality: string
  }
}

// Device configuration options
export interface GainOption {
  label: string
  value: string
}

export interface SpeedOption {
  label: string
  value: string
}

export interface TCPGainOption {
  label: string
  value: number
}

export interface ECGFilterOption {
  label: string
  value: number
}

// Lead names mapping
export const ECG_LEADS = [
  'Lead I', 'Lead II', 'Lead III',
  'aVR', 'aVL', 'aVF',
  'V1', 'V2', 'V3', 'V4', 'V5', 'V6'
] as const

export type ECGLeadName = typeof ECG_LEADS[number]

// Device connection configuration
export interface DeviceConnectionConfig {
  deviceId: string
  action: 'subscribe'
  random?: string
  patientCode?: string
  clientType: 'platform'
  deviceType?: 'tcp'
}

// Real-time monitoring states
export type MonitoringConnectionStatus = 'connecting' | 'connected' | 'disconnected' | 'error' | 'reconnecting'

export interface MonitoringState {
  status: MonitoringConnectionStatus
  lastUpdate: string
  reconnectAttempts: number
  error?: string
}

// Enhanced Device Command for real-time monitoring
export interface RealtimeDeviceCommand {
  action: string
  targetDeviceId: string
  commandType: 'nibp' | 'ecg_pacing_switch' | 'ecg_gain' | 'ecg_filter_mode'
  commandData: Record<string, any>
}

// Export commonly used type unions
export type AlertType = MonitoringAlert['type']
export type DeviceStatusType = DeviceStatus['status']
export type VitalParameter = keyof Omit<VitalSigns, 'timestamp'>
export type MonitoringStatus = MonitoringSession['status']
export type UserRole = MedicalUser['role']