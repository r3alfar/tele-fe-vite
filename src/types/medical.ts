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

// Export commonly used type unions
export type AlertType = MonitoringAlert['type']
export type DeviceStatusType = DeviceStatus['status']
export type VitalParameter = keyof Omit<VitalSigns, 'timestamp'>
export type MonitoringStatus = MonitoringSession['status']
export type UserRole = MedicalUser['role']