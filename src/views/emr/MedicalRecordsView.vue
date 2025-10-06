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
                <h2>Visit History</h2>
                <NText depth="3">Medical Visit Records and Device Data</NText>
              </div>
              <div class="page-actions">
                <NButton @click="showTokenInput = !showTokenInput" type="warning" secondary>
                  <template #icon>
                    <NIcon><Edit /></NIcon>
                  </template>
                  {{ showTokenInput ? 'Hide Token' : 'Set API Token' }}
                </NButton>
              </div>
            </div>

            <!-- Token Input (for testing) -->
            <NCard v-if="showTokenInput" title="API Configuration (Testing Only)" class="token-card">
              <NAlert type="warning" style="margin-bottom: 16px;">
                This is for testing purposes only. In production, use proper authentication flow.
              </NAlert>
              <div class="token-input-section">
                <NInput
                  v-model:value="tokenInput"
                  type="password"
                  placeholder="Enter your API token here..."
                  show-password-on="click"
                  style="margin-bottom: 12px;"
                />
                <NSpace>
                  <NButton type="primary" @click="saveToken" :loading="loading">
                    Save Token
                  </NButton>
                  <NButton @click="clearToken">
                    Clear Token
                  </NButton>
                  <NButton @click="refreshData" :loading="loading" secondary>
                    <template #icon>
                      <NIcon><Download /></NIcon>
                    </template>
                    Refresh Data
                  </NButton>
                  <NText v-if="tokenInput && tokenInput.length > 0" type="success">
                    ✓ Token is set
                  </NText>
                  <NText v-else type="warning">
                    ⚠ No token set
                  </NText>
                </NSpace>
              </div>
            </NCard>

            <!-- Filters Section -->
            <NCard title="Filter" class="filters-card">
              <div class="filters-grid">
                <!-- Device Filter -->
                <div class="filter-item">
                  <NText strong>Device</NText>
                  <NSelect
                    v-model:value="filters.deviceSerial"
                    :options="deviceOptions"
                    placeholder="Select Device"
                    clearable
                    @update:value="onDeviceSelect"
                  />
                </div>

                <!-- Date Range Filter -->
                <div class="filter-item">
                  <NText strong>Entry Date</NText>
                  <NDatePicker
                    v-model:value="filters.dateStart"
                    type="date"
                    clearable
                    format="dd-MM-yyyy"
                    placeholder="DD-MM-YYYY"
                    @update:value="(date) => changeDate(date, 'dateStart')"
                  />
                  <NText>Start</NText>
                </div>

                <div class="filter-item">
                  <NText strong>Until</NText>
                  <NDatePicker
                    v-model:value="filters.dateFinish"
                    type="date"
                    clearable
                    format="dd-MM-yyyy"
                    placeholder="DD-MM-YYYY"
                    @update:value="(date) => changeDate(date, 'dateFinish')"
                  />
                  <NText>Finish</NText>
                </div>

                <!-- Search Actions -->
                <div class="filter-item filter-actions">
                  <NSpace>
                    <NButton type="primary" @click="searchByDate">
                      <template #icon>
                        <NIcon><Search /></NIcon>
                      </template>
                      Search
                    </NButton>
                    <NButton @click="resetSearch">
                      <template #icon>
                        <NIcon><Search /></NIcon>
                      </template>
                      Reset
                    </NButton>
                  </NSpace>
                </div>
              </div>
            </NCard>

            <!-- Patient Name Search -->
            <NCard class="search-card">
              <div class="search-container">
                <NInputGroup>
                  <NInput
                    v-model:value="searchTerm"
                    placeholder="Type Patient Name to Search"
                    clearable
                  />
                  <NButton
                    type="primary"
                    :disabled="!searchTerm"
                    @click="searchByFilter"
                  >
                    Search
                  </NButton>
                  <NButton :disabled="!searchTerm" @click="clearFilter">
                    Clear
                  </NButton>
                </NInputGroup>
              </div>
            </NCard>

            <!-- Data Table -->
            <NCard class="data-table-card">
              <div v-if="loading" class="loading-container">
                <NSpin size="large" />
              </div>
              <NDataTable
                v-else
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
                  :item-count="totalItems"
                  :page-sizes="[10, 20, 50, 100]"
                  show-size-picker
                  show-quick-jumper
                  @update:page="changePage"
                />
                <div class="pagination-info">
                  Showing {{ (currentPage - 1) * pageSize + 1 }} to {{ Math.min(currentPage * pageSize, totalItems) }} of {{ totalItems }} entries
                </div>
              </div>
            </NCard>
          </div>
        </NLayoutContent>
      </NLayout>
    </NLayout>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, h } from 'vue'
import {
  NLayout,
  NLayoutContent,
  NCard,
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
  NDropdown,
  NSpin,
  NInputGroup,
  NAlert,
  useMessage,
  useDialog
} from 'naive-ui'
import {
  Search,
  Plus,
  Download,
  Eye,
  Edit,
  Trash,
  Heart,
  Camera,
  Droplet,
  Activity,
  Thermometer,
  Wind
} from '@vicons/tabler'
import { useAuthStore } from '@/stores/auth'
import NavigationSidebar from '@/components/layout/NavigationSidebar.vue'
import AppHeader from '@/components/layout/AppHeader.vue'
import httpClient from '@/services/httpClient'
import { apiConfig, setGlobalToken, getGlobalToken, initializeWindowHelpers } from '@/config/apiConfig'

// Types for the visit history table
interface VisitHistoryData {
  id: string
  visitType: string
  patientName: string
  patientAge?: string
  patientGender?: string
  patientId?: string
  deviceCode: string
  datetime: string
  datetimeUnix?: string | number
  healthData?: {
    ECG?: any
    Image?: any
    Glucose?: any
    PCG?: any
    SpO2?: any
    Lipids?: any
    NIBP?: any
    Temp?: any
    CO2?: any
  }
  emrAction?: string | null
  emrResume?: string | null
  deviceSerialNumber?: string
  customerId?: string
  timeReceived?: number
  isEMR?: boolean | null
  description?: string
  icd10Type?: number | null
  order?: string
  missionCode?: string
  pdfUrl?: string | null
  pdfUrlEmr?: string | null
  emrDoctorId?: string | null
  emrGroupsId?: string | null
  emrDocumentNumber?: string | null
  userCreated?: string
  dateCreated?: string
  userUpdated?: string
  dateUpdated?: string
}

interface DeviceOption {
  label: string
  value: string
}

// API Response Types
interface DeviceData {
  serial_number: string
  preferred_name?: string
  distributor_id?: any
  customer_id: string
  device_status: string
}

interface DevicesApiResponse {
  data: DeviceData[]
}

interface CustomerWebhookData {
  id: string
  wh_visit_url?: string
  wh_visitpdf_url?: string
}

interface CustomerApiResponse {
  data: CustomerWebhookData
}

interface VisitHistoryItem {
  visit_history_id: string
  user_created?: string
  date_created?: string
  user_updated?: string
  date_updated?: string
  device_serial_number?: string
  device_id: string
  patient_name: string
  patient_age?: string
  patient_gender?: string
  patient_id?: string
  datetime_unix?: string | number
  datetime: string
  isEMR?: boolean | null
  description?: string
  icd10_type?: number | null
  EMR_action?: string | null
  health_data?: any
  order?: string
  mission_code?: string
  pdfUrl?: string | null
  serial_number?: string
  pdfUrl_emr?: string | null
  EMR_resume?: string | null
  visit_type?: string
  emr_doctor_id?: string | null
  emr_groups_id?: string | null
  emr_document_number?: string | null
  customer_id?: string
}

interface VisitHistoryApiResponse {
  data: VisitHistoryItem[]
  meta: {
    filter_count: number
    total_count: number
  }
}

const message = useMessage()
const dialog = useDialog()
const authStore = useAuthStore()

// Refs
const navigationRef = ref()
const loading = ref(true)
const currentPage = ref(1)
const pageSize = ref(10)
const totalItems = ref(0)
const searchTerm = ref('')
const dateFilter = ref(false)
const devices = ref<DeviceData[]>([])
const isWebhookResendJson = ref(false)
const isWebhookResendPdf = ref(false)

// Token management
const tokenInput = ref('')
const showTokenInput = ref(false)

// Initialize token input safely
try {
  tokenInput.value = getGlobalToken() || ''
} catch (error) {
  console.warn('Could not initialize token input:', error)
  tokenInput.value = ''
}

// Breadcrumbs
const breadcrumbs = ref([
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'emr', label: 'Visit History' }
])

// Filters
const filters = ref({
  deviceSerial: null as string | null,
  dateStart: null as number | null,
  dateFinish: null as number | null
})

// Device options computed from available devices
const deviceOptions = computed(() => {
  return devices.value.map(device => ({
    label: `${device.serial_number} - ${device.preferred_name || device.serial_number}`,
    value: device.serial_number
  }))
})

// Data storage
const allRecords = ref<VisitHistoryData[]>([])

// Computed properties for pagination
const paginatedData = computed(() => allRecords.value)

// User role checks
const isAdmin = computed(() => {
  const userData = JSON.parse(localStorage.getItem('userData') || '{}')
  return userData?.roles?.some((role: any) => role.role === 'Administrator') || false
})

const isDoctor = computed(() => {
  const userData = JSON.parse(localStorage.getItem('userData') || '{}')
  return userData?.currentRole?.some((role: any) => role.role === 'Doctor') || false
})

const isFaskes = computed(() => {
  const userData = JSON.parse(localStorage.getItem('userData') || '{}')
  return userData?.currentRole?.some((role: any) => role.role === 'Faskes') || false
})

const isViewer = computed(() => {
  const userData = JSON.parse(localStorage.getItem('userData') || '{}')
  return userData?.roles?.some((role: any) => role.role === 'Viewer') || false
})

// Table columns
const columns = computed(() => {
  const baseColumns = [
    {
      title: 'Visit Type',
      key: 'visitType',
      width: 100,
      render: (row: VisitHistoryData) => {
        return h('div', { class: 'visit-type-icon' }, [
          renderVisitTypeIcon(row)
        ])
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
      title: 'Device Code',
      key: 'deviceCode',
      width: 120,
      ellipsis: {
        tooltip: true
      }
    },
    {
      title: 'Time',
      key: 'datetime',
      width: 150,
      render: (row: VisitHistoryData) => {
        return formatDateTime(row.datetime)
      }
    }
  ]

  // Add actions column based on user permissions
  if (isDoctor.value ||
      (isFaskes.value && (isWebhookResendJson.value || isWebhookResendPdf.value)) ||
      (isAdmin.value && (isWebhookResendJson.value || isWebhookResendPdf.value))) {
    baseColumns.push({
      title: 'Actions',
      key: 'actions',
      width: 150,
      render: (row: VisitHistoryData) => {
        return h(NDropdown, {
          options: getActionOptions(row),
          onSelect: (key: string) => handleAction(key, row)
        }, {
          default: () => h(NButton, { text: true }, {
            default: () => h(NIcon, {}, { default: () => h(Edit) })
          })
        })
      }
    })
  }

  return baseColumns
})

// Methods
// Token management methods
const saveToken = async () => {
  if (tokenInput.value.trim()) {
    try {
      setGlobalToken(tokenInput.value.trim())
      message.success('API token saved successfully')

      // Reload devices after token is saved
      loading.value = true
      await fetchDevices()

      // Also try to load webhook config
      await getCustomerWebhook()

      loading.value = false
    } catch (error) {
      console.error('Error saving token:', error)
      message.error('Failed to save token')
      loading.value = false
    }
  } else {
    message.error('Please enter a valid token')
  }
}

const clearToken = () => {
  try {
    tokenInput.value = ''
    setGlobalToken('')
    message.info('API token cleared')

    // Clear devices when token is cleared
    devices.value = []
    allRecords.value = []
    totalItems.value = 0
  } catch (error) {
    console.error('Error clearing token:', error)
    message.error('Failed to clear token')
  }
}

const refreshData = async () => {
  if (!tokenInput.value) {
    message.warning('Please set an API token first')
    return
  }

  try {
    loading.value = true
    message.info('Refreshing data...')

    // Set the token first before fetching data
    setGlobalToken(tokenInput.value)

    // Fetch devices and webhooks
    await fetchDevices()

    // Reset pagination and fetch visit history data
    currentPage.value = 1
    await fetchItems(dateFilter.value)

    message.success('Data refreshed successfully')
  } catch (error) {
    console.error('Error refreshing data:', error)
    message.error('Failed to refresh data')
  } finally {
    loading.value = false
  }
}

const handleClientChange = (clientId: string) => {
  console.log('Client changed to:', clientId)
}

const onDeviceSelect = (value: string | null) => {
  filters.value.deviceSerial = value
}

const changeDate = (date: number | null, field: 'dateStart' | 'dateFinish') => {
  if (!date) {
    filters.value[field] = null
    return
  }
  filters.value[field] = date
}

const searchByDate = async () => {
  loading.value = true
  dateFilter.value = true
  currentPage.value = 1
  await fetchItems(true)
}

const resetSearch = async () => {
  loading.value = true
  filters.value = {
    deviceSerial: null,
    dateStart: null,
    dateFinish: null
  }
  searchTerm.value = ''
  dateFilter.value = false
  currentPage.value = 1
  allRecords.value = []
  totalItems.value = 0
  loading.value = false
}

const searchByFilter = async () => {
  loading.value = true
  currentPage.value = 1
  await fetchItems(dateFilter.value)
}

const clearFilter = () => {
  searchTerm.value = ''
  fetchItems(dateFilter.value)
}

const changePage = async (page: number) => {
  currentPage.value = page
  await fetchItems(dateFilter.value)
}

const formatDateTime = (dateTimeString: string) => {
  if (!dateTimeString) return ''
  const date = new Date(dateTimeString)
  return date.toLocaleString('id-ID', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  })
}

const renderVisitTypeIcon = (row: VisitHistoryData) => {
  const healthData = row.healthData
  if (!healthData) return h(Activity)

  if (healthData.Image) {
    return h(NIcon, { color: '#7c3aed' }, { default: () => h(Camera) })
  } else if (healthData.Lipids) {
    return h(NIcon, { color: '#7c3aed' }, { default: () => h(Droplet) })
  } else if (healthData.SpO2 && !healthData.ECG) {
    return h(NIcon, { color: '#7c3aed' }, { default: () => h(Activity) })
  } else if (healthData.NIBP) {
    return h(NIcon, { color: '#7c3aed' }, { default: () => h(Activity) })
  } else if (healthData.CO2) {
    return h(NIcon, { color: '#7c3aed' }, { default: () => h(Wind) })
  } else if (healthData.Temp) {
    return h(NIcon, { color: '#7c3aed' }, { default: () => h(Thermometer) })
  } else if (healthData.Glucose) {
    return h(NIcon, { color: '#7c3aed' }, { default: () => h(Activity) })
  } else if (healthData.ECG) {
    return h(NIcon, {
      color: '#7c3aed',
      style: row.emrResume && row.emrAction ? 'fill: currentColor' : 'fill: none'
    }, { default: () => h(Heart) })
  }

  return h(NIcon, { color: '#7c3aed' }, { default: () => h(Activity) })
}

const getActionOptions = (row: VisitHistoryData) => {
  const options = []

  if (isDoctor.value || isFaskes.value) {
    options.push({
      key: 'download-pdf',
      label: 'Download PDF',
      icon: () => h(Download)
    })
  }

  if ((isAdmin.value || isFaskes.value) && isWebhookResendJson.value) {
    options.push({
      key: 'resend-visit',
      label: 'Resend Visit',
      icon: () => h(Plus)
    })
  }

  if ((isAdmin.value || isFaskes.value) && isWebhookResendPdf.value) {
    options.push({
      key: 'resend-pdf',
      label: 'Resend PDF',
      icon: () => h(Plus)
    })
  }

  return options
}

const handleAction = (key: string, row: VisitHistoryData) => {
  switch (key) {
    case 'download-pdf':
      downloadPdf(row)
      break
    case 'resend-visit':
      handleResendVisit(row.id)
      break
    case 'resend-pdf':
      handleResendVisitPdf(row.id)
      break
  }
}

const downloadPdf = async (item: VisitHistoryData) => {
  try {
    const token = localStorage.getItem('accessToken')
    if (!token) {
      message.error('Failed to get JWT token')
      return
    }

    const userData = JSON.parse(localStorage.getItem('userData') || '{}')
    const api = apiConfig.backendAPI

    const reqBody = {
      data: {},
      visitId: item.id,
      customGain: null,
      customSpeed: null,
      userId: userData.id,
      distributor_name: userData.distributor_name,
      distributor_id: userData.distributor_id
    }

    const response = await httpClient.post<Blob>(
      `${api}/api/internal/generate-pdf/download`,
      reqBody,
      { responseType: 'blob' }
    )

    if (response.data) {
      const url = window.URL.createObjectURL(response.data as Blob)
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', `visit_${item.id}.pdf`)
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
    } else {
      message.error('Failed to download PDF')
    }
  } catch (error) {
    console.error('Error getting PDF:', error)
    message.error('Failed to download PDF')
  }
}

const handleResendVisit = async (itemId: string) => {
  try {
    const api = apiConfig.backendAPI

    await httpClient.post(
      `${api}/api/webhook-sender/visit`,
      { visitId: itemId }
    )
    message.success('Resend Visit Successfully')
  } catch (error) {
    console.error('Error Resend Visit:', error)
    message.error('Failed to Resend Visit')
  }
}

const handleResendVisitPdf = async (itemId: string) => {
  try {
    const api = apiConfig.backendAPI

    await httpClient.post(
      `${api}/api/webhook-sender/visit-pdf`,
      { visitId: itemId }
    )
    message.success('Resend Visit PDF Successfully')
  } catch (error) {
    console.error('Error Resend Visit PDF:', error)
    message.error('Failed to Resend Visit PDF')
  }
}

const fetchDevices = async () => {
  try {
    const userData = JSON.parse(localStorage.getItem('userData') || '{}')
    const custId = userData.data?.last_selected_customer || 1

    console.log('🔍 Fetching devices with:', { userData, custId })

    if (!custId) {
      console.warn('⚠️ No customer ID found in userData, using default for testing')
      // For testing purposes, use a default customer ID or try without filter
      const api = apiConfig.rootAPI

      // Try to fetch all devices without customer filter for testing
      const url = `${api}/items/mt_devices?fields=*,distributor_id.*&sort=preferred_name&filter[device_status][_eq]=device_active&limit=50`

      console.log('🌐 API call URL:', url)
      const response = await httpClient.get<DevicesApiResponse>(url)
      console.log('📥 Devices response:', response)

      devices.value = (response.data as DevicesApiResponse).data || []
      console.log('🔧 Devices loaded:', devices.value)
      return
    }

    const api = apiConfig.rootAPI
    const hostname = window.location.origin

    let url = ''

    if (isAdmin.value) {
      url = `${api}/items/mt_devices?fields=*,distributor_id.*&filter[customer_id][_in]=${custId}&sort=preferred_name&filter[device_status][_eq]=device_active`
    } else {
      if (userData.isViewAll === true) {
        url = `${api}/items/mt_devices?fields=*,distributor_id.*&filter[customer_id][_in]=${custId}&sort=preferred_name&filter[device_status][_eq]=device_active`
      } else {
        url = `${api}/items/mt_devices?fields=*,distributor_id.*&filter[customer_id][_in]=${custId}&sort=preferred_name&filter[device_status][_eq]=device_active&filter[distributor_id][url][_eq]=${hostname}`
      }
    }

    console.log('🌐 API call URL (with customer):', url)
    const response = await httpClient.get<DeviceData[]>(url)
    console.log('📥 Devices response (with customer):', response)

    devices.value = response.data || []
    console.log('🔧 Devices loaded (with customer):', devices.value.length, 'devices')
    await getCustomerWebhook()
  } catch (error) {
    console.error('❌ Error fetching devices:', error)

    // Show more detailed error information
    if (error instanceof Error) {
      message.error(`Failed to fetch devices: ${error.message}`)
    } else {
      message.error('Failed to fetch devices: Unknown error')
    }

    // Set empty array to clear any old data
    devices.value = []
  }
}

const getCustomerWebhook = async () => {
  try {
    const userData = JSON.parse(localStorage.getItem('userData') || '{}')
    const custId = userData.data?.last_selected_customer
    const api = apiConfig.rootAPI

    const response = await httpClient.get<CustomerApiResponse>(`${api}/items/mt_customers/${custId}`, {
      fields: 'id,wh_visit_url,wh_visitpdf_url'
    })

    const { wh_visit_url, wh_visitpdf_url } = (response.data as CustomerApiResponse).data

    isWebhookResendJson.value = !!wh_visit_url
    isWebhookResendPdf.value = !!wh_visitpdf_url
  } catch (error) {
    console.error('Error fetching webhook config:', error)
  }
}

const fetchItems = async (dateFilterEnabled = false) => {
  loading.value = true
  try {
    const api = apiConfig.rootAPI

    const params: any = {
      sort: '-date_created',
      limit: pageSize.value,
      page: currentPage.value,
      meta: 'filter_count,total_count',
      filter: {
        _and: [
          { _or: [{ isEMR: { _null: true } }, { isEMR: { _eq: false } }] },
          { visit_type: { _in: ['ECG', 'Image', 'Glucose', 'PCG', 'SpO2', 'Lipids', 'NIBP', 'Temp', 'CO2'] } }
        ]
      }
    }

    // Apply device filter
    if (filters.value.deviceSerial) {
      params.filter._and.push({ serial_number: { _in: filters.value.deviceSerial } })
    } else if (devices.value.length > 0) {
      const serialNumbers = devices.value.map(device => device.serial_number).join(',')
      params.filter._and.push({ serial_number: { _in: serialNumbers } })
    }

    // Apply date filter
    if (dateFilterEnabled && filters.value.dateStart && filters.value.dateFinish) {
      const endDate = new Date(filters.value.dateFinish + 24 * 60 * 60 * 1000) // Add 1 day
      params.filter._and.push({
        datetime: {
          _between: [
            new Date(filters.value.dateStart).toISOString().split('T')[0],
            endDate.toISOString().split('T')[0]
          ]
        }
      })
    }

    // Apply patient name filter
    if (searchTerm.value) {
      params.filter.patient_name = { _contains: searchTerm.value }
    }

    const response = await httpClient.get<VisitHistoryItem[]>(`${api}/items/visit_history`, params)

    console.log('📥 Visit history response:', response)

    // Access response.data directly since httpClient already unwraps the data
    const items = response.data || []
    allRecords.value = items.map((item: VisitHistoryItem) => ({
      id: item.visit_history_id,
      visitType: item.visit_type || '',
      patientName: item.patient_name,
      patientAge: item.patient_age,
      patientGender: item.patient_gender,
      patientId: item.patient_id,
      deviceCode: item.device_id,
      datetime: item.datetime,
      datetimeUnix: item.datetime_unix,
      healthData: item.health_data,
      emrAction: item.EMR_action,
      emrResume: item.EMR_resume,
      deviceSerialNumber: item.device_serial_number || item.serial_number,
      customerId: item.customer_id,
      timeReceived: typeof item.datetime_unix === 'string' ? parseInt(item.datetime_unix) : item.datetime_unix,
      isEMR: item.isEMR,
      description: item.description,
      icd10Type: item.icd10_type,
      order: item.order,
      missionCode: item.mission_code,
      pdfUrl: item.pdfUrl,
      pdfUrlEmr: item.pdfUrl_emr,
      emrDoctorId: item.emr_doctor_id,
      emrGroupsId: item.emr_groups_id,
      emrDocumentNumber: item.emr_document_number,
      userCreated: item.user_created,
      dateCreated: item.date_created,
      userUpdated: item.user_updated,
      dateUpdated: item.date_updated
    }))

    // Get meta from response
    const meta = (response as any).meta
    totalItems.value = meta?.filter_count || meta?.total_count || 0
    console.log('📊 Total items:', totalItems.value, 'Records loaded:', allRecords.value.length)
  } catch (error) {
    console.error('Error fetching items:', error)
    message.error('Failed to fetch visit history')
    allRecords.value = []
    totalItems.value = 0
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  // Initialize window helpers for token management
  initializeWindowHelpers()

  // Set up mock user data for testing if none exists
  const existingUserData = localStorage.getItem('userData')
  if (!existingUserData) {
    const mockUserData = {
      id: 'test-user-123',
      name: 'Test User',
      email: 'test@example.com',
      roles: [{ role: 'Administrator' }],
      currentRole: [{ role: 'Doctor' }],
      data: {
        // last_selected_customer: 'test-customer-123'
        last_selected_customer: 1
        
      },
      isViewAll: true,
      distributor_name: 'Test Distributor',
      distributor_id: 'test-dist-123'
    }
    localStorage.setItem('userData', JSON.stringify(mockUserData))
    console.log('🧪 Mock user data created for testing')
  }

  if (isAdmin.value || isDoctor.value || isFaskes.value || isViewer.value) {
    await fetchDevices()
    allRecords.value = []
    totalItems.value = 0
    loading.value = false
  } else {
    await fetchDevices()
  }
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

.page-actions {
  display: flex;
  gap: 12px;
}

.token-card {
  margin-bottom: 24px;
  border: 2px solid #f0ad4e;
}

.token-input-section {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.page-title h2 {
  margin: 0 0 8px 0;
  font-size: 28px;
  font-weight: 600;
  color: #1a1a1a;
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
  flex-direction: column;
  align-items: center;
}

.loading-container {
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 48px;
}

.search-container {
  display: flex;
  justify-content: flex-end;
  margin-bottom: 16px;
}

.visit-type-icon {
  display: flex;
  justify-content: center;
  align-items: center;
}

.search-card {
  margin-bottom: 16px;
}

.pagination-info {
  margin-top: 16px;
  text-align: center;
  color: #666;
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

  .filters-grid {
    grid-template-columns: 1fr;
  }
}
</style>