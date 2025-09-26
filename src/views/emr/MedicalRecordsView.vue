<template>
  <div class="fullscreen-view medical-records-container">
    <NLayout has-sider class="medical-records-layout">
      <NavigationSidebar ref="navigationRef" />

      <NLayout>
        <AppHeader
          :breadcrumbs="breadcrumbs"
          :notification-count="0"
          @client-change="handleClientChange"
        />

        <NLayoutContent content-style="padding: 24px;">
          <div class="medical-records-content">
            <!-- Page Header -->
            <div class="page-header">
              <div class="page-title">
                <h2>Medical Records</h2>
                <NText depth="3">Electronic Medical Records Management System</NText>
              </div>
              <div class="page-actions">
                <NButton type="primary" @click="addNewRecord">
                  <template #icon>
                    <NIcon><Plus /></NIcon>
                  </template>
                  Add New Record
                </NButton>
                <NButton @click="exportRecords">
                  <template #icon>
                    <NIcon><Download /></NIcon>
                  </template>
                  Export Records
                </NButton>
              </div>
            </div>

            <!-- Filters Section -->
            <NCard title="Search & Filters" class="filters-card">
              <div class="filters-grid">
                <!-- Patient Name Search -->
                <div class="filter-item">
                  <NText strong>Patient Name</NText>
                  <NInput
                    v-model:value="filters.patientName"
                    placeholder="Search by patient name..."
                    clearable
                    @input="handleSearch"
                  >
                    <template #prefix>
                      <NIcon><Search /></NIcon>
                    </template>
                  </NInput>
                </div>

                <!-- Device Filter -->
                <div class="filter-item">
                  <NText strong>Device Type</NText>
                  <NSelect
                    v-model:value="filters.deviceType"
                    :options="deviceOptions"
                    placeholder="All Devices"
                    clearable
                    @update:value="handleDeviceFilter"
                  />
                </div>

                <!-- Date Range Filter -->
                <div class="filter-item">
                  <NText strong>Date Range</NText>
                  <NDatePicker
                    v-model:value="filters.dateRange"
                    type="daterange"
                    clearable
                    format="yyyy-MM-dd"
                    placeholder="Select date range"
                    @update:value="handleDateRangeFilter"
                  />
                </div>

                <!-- Record Type Filter -->
                <div class="filter-item">
                  <NText strong>Record Type</NText>
                  <NSelect
                    v-model:value="filters.recordType"
                    :options="recordTypeOptions"
                    placeholder="All Types"
                    clearable
                    @update:value="handleRecordTypeFilter"
                  />
                </div>

                <!-- Status Filter -->
                <div class="filter-item">
                  <NText strong>Status</NText>
                  <NSelect
                    v-model:value="filters.status"
                    :options="statusOptions"
                    placeholder="All Status"
                    clearable
                    @update:value="handleStatusFilter"
                  />
                </div>

                <!-- Quick Actions -->
                <div class="filter-item filter-actions">
                  <NSpace>
                    <NButton @click="clearFilters">Clear Filters</NButton>
                    <NButton type="primary" @click="applyFilters">Apply Filters</NButton>
                  </NSpace>
                </div>
              </div>
            </NCard>

            <!-- Results Summary -->
            <div class="results-summary">
              <NSpace align="center">
                <NText>
                  Showing {{ paginatedData.length }} of {{ filteredData.length }} records
                </NText>
                <NDivider vertical />
                <NTag v-if="filters.patientName" closable @close="() => { filters.patientName = ''; handleSearch() }">
                  Patient: {{ filters.patientName }}
                </NTag>
                <NTag v-if="filters.deviceType" closable @close="() => { filters.deviceType = null; handleDeviceFilter() }">
                  Device: {{ getDeviceLabel(filters.deviceType) }}
                </NTag>
                <NTag v-if="filters.dateRange" closable @close="() => { filters.dateRange = null; handleDateRangeFilter() }">
                  Date: {{ formatDateRange(filters.dateRange) }}
                </NTag>
                <NTag v-if="filters.recordType" closable @close="() => { filters.recordType = null; handleRecordTypeFilter() }">
                  Type: {{ getRecordTypeLabel(filters.recordType) }}
                </NTag>
                <NTag v-if="filters.status" closable @close="() => { filters.status = null; handleStatusFilter() }">
                  Status: {{ filters.status }}
                </NTag>
              </NSpace>
            </div>

            <!-- Data Table -->
            <NCard class="data-table-card">
              <NDataTable
                :columns="columns"
                :data="paginatedData"
                :loading="loading"
                :scroll-x="1200"
                striped
                :row-key="(row) => row.id"
                :pagination="false"
              />

              <!-- Custom Pagination -->
              <div class="pagination-container">
                <NPagination
                  v-model:page="currentPage"
                  v-model:page-size="pageSize"
                  :item-count="filteredData.length"
                  :page-sizes="[10, 20, 50, 100]"
                  show-size-picker
                  show-quick-jumper
                  :prefix="paginationPrefix"
                />
              </div>
            </NCard>
          </div>
        </NLayoutContent>
      </NLayout>
    </NLayout>

    <!-- View Record Modal -->
    <NModal
      v-model:show="viewModalVisible"
      preset="card"
      title="Medical Record Details"
      size="huge"
      :auto-focus="false"
    >
      <div v-if="selectedRecord" class="record-details">
        <NGrid :cols="2" :x-gap="24" :y-gap="16">
          <NGi>
            <NCard title="Patient Information">
              <NDescriptions label-placement="left" :column="1">
                <NDescriptionsItem label="Patient Name">
                  {{ selectedRecord.patientName }}
                </NDescriptionsItem>
                <NDescriptionsItem label="Patient ID">
                  {{ selectedRecord.patientId }}
                </NDescriptionsItem>
                <NDescriptionsItem label="Medical Record Number">
                  {{ selectedRecord.medicalRecordNumber }}
                </NDescriptionsItem>
                <NDescriptionsItem label="Visit ID">
                  {{ selectedRecord.visitId }}
                </NDescriptionsItem>
              </NDescriptions>
            </NCard>
          </NGi>

          <NGi>
            <NCard title="Record Information">
              <NDescriptions label-placement="left" :column="1">
                <NDescriptionsItem label="Record Type">
                  <NTag :type="getRecordTypeTagType(selectedRecord.type)">
                    {{ selectedRecord.type }}
                  </NTag>
                </NDescriptionsItem>
                <NDescriptionsItem label="Device">
                  {{ selectedRecord.device }}
                </NDescriptionsItem>
                <NDescriptionsItem label="Created Date">
                  {{ formatDateTime(selectedRecord.createdAt) }}
                </NDescriptionsItem>
                <NDescriptionsItem label="Status">
                  <NTag :type="getStatusTagType(selectedRecord.status)">
                    {{ selectedRecord.status }}
                  </NTag>
                </NDescriptionsItem>
              </NDescriptions>
            </NCard>
          </NGi>

          <NGi :span="2">
            <NCard title="Medical Data">
              <div class="medical-data">
                <div v-if="selectedRecord.vitalSigns">
                  <NText strong>Vital Signs:</NText>
                  <NSpace style="margin-top: 8px;">
                    <NTag>HR: {{ selectedRecord.vitalSigns.heartRate }} BPM</NTag>
                    <NTag>BP: {{ selectedRecord.vitalSigns.bloodPressure }}</NTag>
                    <NTag>Temp: {{ selectedRecord.vitalSigns.temperature }}°C</NTag>
                    <NTag>SpO2: {{ selectedRecord.vitalSigns.oxygenSaturation }}%</NTag>
                  </NSpace>
                </div>

                <div v-if="selectedRecord.diagnosis" style="margin-top: 16px;">
                  <NText strong>Diagnosis:</NText>
                  <NText style="display: block; margin-top: 8px;">
                    {{ selectedRecord.diagnosis }}
                  </NText>
                </div>

                <div v-if="selectedRecord.notes" style="margin-top: 16px;">
                  <NText strong>Notes:</NText>
                  <NText style="display: block; margin-top: 8px;">
                    {{ selectedRecord.notes }}
                  </NText>
                </div>

                <div v-if="selectedRecord.medications?.length" style="margin-top: 16px;">
                  <NText strong>Medications:</NText>
                  <div style="margin-top: 8px;">
                    <NTag v-for="med in selectedRecord.medications" :key="med" style="margin: 2px;">
                      {{ med }}
                    </NTag>
                  </div>
                </div>
              </div>
            </NCard>
          </NGi>
        </NGrid>

        <div class="modal-actions">
          <NSpace>
            <NButton @click="viewModalVisible = false">Close</NButton>
            <NButton type="primary" @click="editRecord(selectedRecord)">Edit Record</NButton>
            <NButton @click="printRecord(selectedRecord)">Print</NButton>
          </NSpace>
        </div>
      </div>
    </NModal>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, h } from 'vue'
import {
  NLayout,
  NLayoutContent,
  NCard,
  NGrid,
  NGi,
  NInput,
  NSelect,
  NDatePicker,
  NButton,
  NIcon,
  NText,
  NSpace,
  NDataTable,
  NPagination,
  NTag,
  NDivider,
  NModal,
  NDescriptions,
  NDescriptionsItem,
  useMessage,
  useDialog
} from 'naive-ui'
import {
  Search,
  Plus,
  Download,
  Eye,
  Edit,
  Trash
} from '@vicons/tabler'
import { useAuthStore } from '@/stores/auth'
import NavigationSidebar from '@/components/layout/NavigationSidebar.vue'
import AppHeader from '@/components/layout/AppHeader.vue'
import type { MedicalRecord } from '@/types/medical'

// Types for the medical records table
interface MedicalRecordTableData {
  id: string
  patientName: string
  patientId: string
  medicalRecordNumber: string
  visitId: string
  type: 'Monitoring' | 'Consultation' | 'Emergency' | 'Routine' | 'Diagnostic'
  device: string
  createdAt: string
  status: 'Active' | 'Completed' | 'Pending' | 'Archived'
  vitalSigns?: {
    heartRate: number
    bloodPressure: string
    temperature: number
    oxygenSaturation: number
  }
  diagnosis?: string
  notes?: string
  medications?: string[]
  createdBy: string
}

const message = useMessage()
const dialog = useDialog()
const authStore = useAuthStore()

// Refs
const navigationRef = ref()
const loading = ref(false)
const viewModalVisible = ref(false)
const selectedRecord = ref<MedicalRecordTableData | null>(null)
const currentPage = ref(1)
const pageSize = ref(20)

// Breadcrumbs
const breadcrumbs = ref([
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'emr', label: 'Medical Records' }
])

// Filters
const filters = ref({
  patientName: '',
  deviceType: null as string | null,
  recordType: null as string | null,
  status: null as string | null,
  dateRange: null as [number, number] | null
})

// Filter options
const deviceOptions = [
  { label: 'ECG Monitor', value: 'ECG' },
  { label: 'Blood Pressure Monitor', value: 'NIBP' },
  { label: 'Pulse Oximeter', value: 'SpO2' },
  { label: 'Thermometer', value: 'Temperature' },
  { label: 'Multi-Parameter Monitor', value: 'Multi' },
  { label: 'Ventilator', value: 'Ventilator' }
]

const recordTypeOptions = [
  { label: 'Patient Monitoring', value: 'Monitoring' },
  { label: 'Medical Consultation', value: 'Consultation' },
  { label: 'Emergency Visit', value: 'Emergency' },
  { label: 'Routine Checkup', value: 'Routine' },
  { label: 'Diagnostic Test', value: 'Diagnostic' }
]

const statusOptions = [
  { label: 'Active', value: 'Active' },
  { label: 'Completed', value: 'Completed' },
  { label: 'Pending Review', value: 'Pending' },
  { label: 'Archived', value: 'Archived' }
]

// Mock data - would be replaced with real API calls
const mockRecords: MedicalRecordTableData[] = [
  {
    id: 'EMR001',
    patientName: 'John Smith',
    patientId: 'PT001',
    medicalRecordNumber: 'MRN-001',
    visitId: 'VIS-001',
    type: 'Monitoring',
    device: 'ECG Monitor',
    createdAt: '2024-01-15T10:30:00Z',
    status: 'Completed',
    vitalSigns: {
      heartRate: 75,
      bloodPressure: '120/80',
      temperature: 36.8,
      oxygenSaturation: 98
    },
    diagnosis: 'Normal cardiac monitoring',
    notes: 'Patient stable, no abnormal readings detected during 2-hour monitoring session.',
    medications: ['Aspirin 81mg', 'Metformin 500mg'],
    createdBy: 'Dr. Sarah Johnson'
  },
  {
    id: 'EMR002',
    patientName: 'Jane Doe',
    patientId: 'PT002',
    medicalRecordNumber: 'MRN-002',
    visitId: 'VIS-002',
    type: 'Emergency',
    device: 'Multi-Parameter Monitor',
    createdAt: '2024-01-14T15:45:00Z',
    status: 'Active',
    vitalSigns: {
      heartRate: 95,
      bloodPressure: '140/90',
      temperature: 37.2,
      oxygenSaturation: 96
    },
    diagnosis: 'Hypertensive crisis',
    notes: 'Patient presented with severe hypertension. BP management initiated.',
    medications: ['Lisinopril 10mg', 'Hydrochlorothiazide 25mg'],
    createdBy: 'Dr. Michael Chen'
  },
  {
    id: 'EMR003',
    patientName: 'Bob Wilson',
    patientId: 'PT003',
    medicalRecordNumber: 'MRN-003',
    visitId: 'VIS-003',
    type: 'Routine',
    device: 'Blood Pressure Monitor',
    createdAt: '2024-01-13T09:15:00Z',
    status: 'Completed',
    vitalSigns: {
      heartRate: 68,
      bloodPressure: '118/76',
      temperature: 36.5,
      oxygenSaturation: 99
    },
    diagnosis: 'Routine health checkup',
    notes: 'Annual physical exam completed. All vitals within normal range.',
    medications: ['Multivitamin'],
    createdBy: 'Dr. Emily Davis'
  },
  {
    id: 'EMR004',
    patientName: 'Alice Brown',
    patientId: 'PT004',
    medicalRecordNumber: 'MRN-004',
    visitId: 'VIS-004',
    type: 'Diagnostic',
    device: 'ECG Monitor',
    createdAt: '2024-01-12T14:20:00Z',
    status: 'Pending',
    vitalSigns: {
      heartRate: 82,
      bloodPressure: '125/82',
      temperature: 36.9,
      oxygenSaturation: 97
    },
    diagnosis: 'Cardiac arrhythmia investigation',
    notes: 'ECG shows irregular rhythm. Further cardiology consultation recommended.',
    medications: ['Beta-blocker 50mg'],
    createdBy: 'Dr. Robert Kim'
  },
  {
    id: 'EMR005',
    patientName: 'Charlie Green',
    patientId: 'PT005',
    medicalRecordNumber: 'MRN-005',
    visitId: 'VIS-005',
    type: 'Consultation',
    device: 'Thermometer',
    createdAt: '2024-01-11T11:00:00Z',
    status: 'Completed',
    vitalSigns: {
      heartRate: 70,
      bloodPressure: '115/75',
      temperature: 38.1,
      oxygenSaturation: 98
    },
    diagnosis: 'Fever of unknown origin',
    notes: 'Patient presents with persistent fever. Blood work ordered for further evaluation.',
    medications: ['Acetaminophen 500mg', 'Ibuprofen 400mg'],
    createdBy: 'Dr. Lisa Wang'
  }
]

// Add more mock data for demonstration
for (let i = 6; i <= 50; i++) {
  const types = ['Monitoring', 'Consultation', 'Emergency', 'Routine', 'Diagnostic'] as const
  const devices = ['ECG Monitor', 'Blood Pressure Monitor', 'Pulse Oximeter', 'Thermometer', 'Multi-Parameter Monitor']
  const statuses = ['Active', 'Completed', 'Pending', 'Archived'] as const

  mockRecords.push({
    id: `EMR${String(i).padStart(3, '0')}`,
    patientName: `Patient ${i}`,
    patientId: `PT${String(i).padStart(3, '0')}`,
    medicalRecordNumber: `MRN-${String(i).padStart(3, '0')}`,
    visitId: `VIS-${String(i).padStart(3, '0')}`,
    type: types[i % types.length],
    device: devices[i % devices.length],
    createdAt: new Date(Date.now() - (i * 24 * 60 * 60 * 1000)).toISOString(),
    status: statuses[i % statuses.length],
    vitalSigns: {
      heartRate: 60 + Math.floor(Math.random() * 40),
      bloodPressure: `${110 + Math.floor(Math.random() * 40)}/${70 + Math.floor(Math.random() * 20)}`,
      temperature: 36 + Math.random() * 2,
      oxygenSaturation: 95 + Math.floor(Math.random() * 5)
    },
    diagnosis: `Sample diagnosis for patient ${i}`,
    notes: `Clinical notes for patient ${i}`,
    medications: [`Medication A`, `Medication B`],
    createdBy: `Dr. ${i % 2 === 0 ? 'Smith' : 'Johnson'}`
  })
}

const allRecords = ref(mockRecords)

// Computed properties for filtering and pagination
const filteredData = computed(() => {
  let filtered = allRecords.value

  // Filter by patient name
  if (filters.value.patientName) {
    const searchTerm = filters.value.patientName.toLowerCase()
    filtered = filtered.filter(record =>
      record.patientName.toLowerCase().includes(searchTerm) ||
      record.patientId.toLowerCase().includes(searchTerm) ||
      record.medicalRecordNumber.toLowerCase().includes(searchTerm)
    )
  }

  // Filter by device type
  if (filters.value.deviceType) {
    filtered = filtered.filter(record =>
      record.device.includes(filters.value.deviceType!)
    )
  }

  // Filter by record type
  if (filters.value.recordType) {
    filtered = filtered.filter(record => record.type === filters.value.recordType)
  }

  // Filter by status
  if (filters.value.status) {
    filtered = filtered.filter(record => record.status === filters.value.status)
  }

  // Filter by date range
  if (filters.value.dateRange) {
    const [startDate, endDate] = filters.value.dateRange
    filtered = filtered.filter(record => {
      const recordDate = new Date(record.createdAt).getTime()
      return recordDate >= startDate && recordDate <= endDate
    })
  }

  return filtered
})

const paginatedData = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  const end = start + pageSize.value
  return filteredData.value.slice(start, end)
})

const paginationPrefix = ({ itemCount }: { itemCount: number }) => {
  return `Total ${itemCount} records`
}

// Table columns
const columns = [
  {
    title: 'Record ID',
    key: 'id',
    width: 100,
    ellipsis: {
      tooltip: true
    }
  },
  {
    title: 'Patient Name',
    key: 'patientName',
    width: 150,
    ellipsis: {
      tooltip: true
    }
  },
  {
    title: 'Patient ID',
    key: 'patientId',
    width: 100
  },
  {
    title: 'Record Type',
    key: 'type',
    width: 120,
    render: (row: MedicalRecordTableData) => {
      return h(NTag, {
        type: getRecordTypeTagType(row.type)
      }, { default: () => row.type })
    }
  },
  {
    title: 'Device',
    key: 'device',
    width: 150,
    ellipsis: {
      tooltip: true
    }
  },
  {
    title: 'Created Date',
    key: 'createdAt',
    width: 120,
    render: (row: MedicalRecordTableData) => {
      return formatDate(row.createdAt)
    }
  },
  {
    title: 'Status',
    key: 'status',
    width: 100,
    render: (row: MedicalRecordTableData) => {
      return h(NTag, {
        type: getStatusTagType(row.status)
      }, { default: () => row.status })
    }
  },
  {
    title: 'Created By',
    key: 'createdBy',
    width: 120,
    ellipsis: {
      tooltip: true
    }
  },
  {
    title: 'Actions',
    key: 'actions',
    width: 150,
    render: (row: MedicalRecordTableData) => {
      return h(NSpace, {}, {
        default: () => [
          h(NButton, {
            size: 'small',
            onClick: () => viewRecord(row)
          }, { default: () => h(NIcon, {}, { default: () => h(Eye) }) }),
          h(NButton, {
            size: 'small',
            type: 'primary',
            onClick: () => editRecord(row)
          }, { default: () => h(NIcon, {}, { default: () => h(Edit) }) }),
          h(NButton, {
            size: 'small',
            type: 'error',
            onClick: () => deleteRecord(row)
          }, { default: () => h(NIcon, {}, { default: () => h(Trash) }) })
        ]
      })
    }
  }
]

// Methods
const handleClientChange = (clientId: string) => {
  console.log('Client changed to:', clientId)
}

const handleSearch = () => {
  currentPage.value = 1
}

const handleDeviceFilter = () => {
  currentPage.value = 1
}

const handleDateRangeFilter = () => {
  currentPage.value = 1
}

const handleRecordTypeFilter = () => {
  currentPage.value = 1
}

const handleStatusFilter = () => {
  currentPage.value = 1
}

const clearFilters = () => {
  filters.value = {
    patientName: '',
    deviceType: null,
    recordType: null,
    status: null,
    dateRange: null
  }
  currentPage.value = 1
}

const applyFilters = () => {
  currentPage.value = 1
  message.success('Filters applied')
}

const getDeviceLabel = (value: string | null) => {
  if (!value) return ''
  const option = deviceOptions.find(opt => opt.value === value)
  return option?.label || value
}

const getRecordTypeLabel = (value: string | null) => {
  if (!value) return ''
  const option = recordTypeOptions.find(opt => opt.value === value)
  return option?.label || value
}

const formatDateRange = (dateRange: [number, number] | null) => {
  if (!dateRange) return ''
  const [start, end] = dateRange
  const startDate = new Date(start).toLocaleDateString()
  const endDate = new Date(end).toLocaleDateString()
  return `${startDate} - ${endDate}`
}

const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleDateString()
}

const formatDateTime = (dateString: string) => {
  return new Date(dateString).toLocaleString()
}

const getRecordTypeTagType = (type: string) => {
  switch (type) {
    case 'Emergency': return 'error'
    case 'Monitoring': return 'info'
    case 'Consultation': return 'success'
    case 'Diagnostic': return 'warning'
    default: return 'default'
  }
}

const getStatusTagType = (status: string) => {
  switch (status) {
    case 'Active': return 'success'
    case 'Completed': return 'info'
    case 'Pending': return 'warning'
    case 'Archived': return 'default'
    default: return 'default'
  }
}

const viewRecord = (record: MedicalRecordTableData) => {
  selectedRecord.value = record
  viewModalVisible.value = true
}

const editRecord = (record: MedicalRecordTableData) => {
  message.info(`Edit record functionality for ${record.id} coming soon`)
}

const deleteRecord = (record: MedicalRecordTableData) => {
  dialog.warning({
    title: 'Delete Record',
    content: `Are you sure you want to delete medical record ${record.id}? This action cannot be undone.`,
    positiveText: 'Delete',
    negativeText: 'Cancel',
    onPositiveClick: () => {
      const index = allRecords.value.findIndex(r => r.id === record.id)
      if (index !== -1) {
        allRecords.value.splice(index, 1)
        message.success(`Record ${record.id} deleted successfully`)
      }
    }
  })
}

const addNewRecord = () => {
  message.info('Add new record functionality coming soon')
}

const exportRecords = () => {
  message.info('Export records functionality coming soon')
}

const printRecord = (record: MedicalRecordTableData) => {
  message.info(`Print record functionality for ${record.id} coming soon`)
}

onMounted(() => {
  // Auto-load records would happen here in real implementation
})
</script>

<style scoped>
.medical-records-container {
  flex-direction: column;
}

.medical-records-layout {
  height: 100vh !important;
  width: 100vw !important;
}

.medical-records-container :deep(.n-layout) {
  height: 100% !important;
  margin: 0 !important;
  padding: 0 !important;
}

.medical-records-content {
  display: flex;
  flex-direction: column;
  gap: 24px;
  height: 100%;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 24px;
}

.page-title h2 {
  margin: 0 0 8px 0;
  font-size: 28px;
  font-weight: 600;
  color: #1a1a1a;
}

.page-actions {
  display: flex;
  gap: 12px;
}

.filters-card {
  margin-bottom: 24px;
}

.filters-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 20px;
  align-items: end;
}

.filter-item {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.filter-actions {
  justify-content: flex-end;
}

.results-summary {
  margin: 16px 0;
  padding: 12px;
  background: #f8f9fa;
  border-radius: 6px;
}

.data-table-card {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.data-table-card :deep(.n-card__content) {
  padding: 0;
  display: flex;
  flex-direction: column;
  flex: 1;
}

.pagination-container {
  padding: 16px;
  border-top: 1px solid #f0f0f0;
  display: flex;
  justify-content: center;
}

.record-details {
  max-height: 70vh;
  overflow-y: auto;
}

.medical-data {
  line-height: 1.6;
}

.modal-actions {
  margin-top: 24px;
  padding-top: 16px;
  border-top: 1px solid #f0f0f0;
  display: flex;
  justify-content: flex-end;
}

@media (max-width: 1200px) {
  .filters-grid {
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  }
}

@media (max-width: 768px) {
  .page-header {
    flex-direction: column;
    gap: 16px;
    align-items: stretch;
  }

  .page-actions {
    width: 100%;
    justify-content: stretch;
  }

  .filters-grid {
    grid-template-columns: 1fr;
  }

  .results-summary :deep(.n-space) {
    flex-wrap: wrap;
  }
}
</style>