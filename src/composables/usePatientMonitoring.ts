/**
 * Patient Monitoring Composable
 * Modernized version of PatientMonitoring.vue WebSocket logic
 * Handles real-time device connections and data processing
 */

import { ref, computed, watch, onUnmounted, type Ref } from 'vue'
import type {
  VitalSigns,
  ECGData,
  DeviceInfo,
  PatientInfo,
  ECGConfiguration,
  WebSocketMessage,
  DeviceConnectionConfig,
  MonitoringConnectionStatus,
  RealtimeDeviceCommand,
  GainOption,
  SpeedOption,
  TCPGainOption,
  ECGFilterOption
} from '@/types/medical'

export function usePatientMonitoring(selectedDeviceId: Ref<string | null>) {
  // Reactive state
  const vitalSigns = ref<VitalSigns>()
  const ecgData = ref<ECGData[]>([])
  const patientInfo = ref<PatientInfo>()
  const ecgConfiguration = ref<ECGConfiguration>()

  const isConnected = ref(false)
  const connectionStatus = ref<MonitoringConnectionStatus>('disconnected')
  const deviceOptions = ref<Array<{label: string, value: string}>>([])
  const error = ref<string | null>(null)

  // WebSocket connection
  const websocket = ref<WebSocket | null>(null)
  const reconnectInterval = ref<number | null>(null)
  const aliveHandshakeInterval = ref<number | null>(null)
  const updateWaveformsInterval = ref<number | null>(null)

  // Device type detection
  const isTcpConnection = ref(false)
  const isDestroyed = ref(false)

  // ECG waveform buffers (12 leads)
  const ecgWaveformBuffers = ref<Record<string, number[]>>({
    'Lead I': [],
    'Lead II': [],
    'Lead III': [],
    'aVR': [],
    'aVL': [],
    'aVF': [],
    'V1': [],
    'V2': [],
    'V3': [],
    'V4': [],
    'V5': [],
    'V6': []
  })

  // Device configuration options
  const gainOptions: GainOption[] = [
    { label: '1.25 mm/mV', value: '1.25' },
    { label: '2.5 mm/mV', value: '2.5' },
    { label: '5 mm/mV', value: '5' },
    { label: '10 mm/mV', value: '10' },
    { label: '20 mm/mV', value: '20' }
  ]

  const speedOptions: SpeedOption[] = [
    { label: '25 mm/s', value: '25' },
    { label: '50 mm/s', value: '50' }
  ]

  const tcpGainOptions: TCPGainOption[] = [
    { label: 'x0.25', value: 0 },
    { label: 'x0.5', value: 1 },
    { label: 'x1', value: 2 },
    { label: 'x2', value: 3 }
  ]

  const tcpEcgFilterOptions: ECGFilterOption[] = [
    { label: 'Diagnosis', value: 0 },
    { label: 'Monitoring', value: 1 },
    { label: 'Surgery', value: 2 }
  ]

  // Initialize with default values
  const selectedGain = ref<GainOption>(gainOptions[3]) // 10 mm/mV
  const selectedSpeed = ref<SpeedOption>(speedOptions[0]) // 25 mm/s
  const selectedTcpGain = ref<TCPGainOption>(tcpGainOptions[2]) // x1
  const selectedTcpEcgFilter = ref<ECGFilterOption>(tcpEcgFilterOptions[1]) // Monitoring

  // WebSocket URL - from original PatientMonitoring.vue
  const wsUri = 'ws://teknopro-dev.ddns.net:3009/sadra'

  /**
   * Fetch available devices from API
   */
  const fetchDevices = async () => {
    try {
      const accessToken = localStorage.getItem('accessToken')
      const userData = JSON.parse(localStorage.getItem('userData') || '{}')

      if (!userData.data?.last_selected_customer) {
        deviceOptions.value = []
        return
      }

      const api = import.meta.env.VITE_API_BASE_URL || process.env.VUE_APP_ROOT_API
      const hostname = window.location.origin
      const custId = userData.data.last_selected_customer

      let url = `${api}/items/mt_devices?fields=*,distributor_id.*&filter[customer_id][_in]=${custId}&sort=preferred_name&filter[device_status][_eq]=device_active`

      if (!userData.isViewAll) {
        url += `&filter[distributor_id][url][_eq]=${hostname}`
      }

      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${accessToken}`
        }
      })

      const data = await response.json()

      deviceOptions.value = data.data.map((device: any) => ({
        label: `${device.serial_number} - ${device.preferred_name}`,
        value: device.serial_number,
        deviceType: device.type_device
      }))

    } catch (err) {
      console.error('Error fetching devices:', err)
      error.value = 'Failed to fetch devices'
    }
  }

  /**
   * Initialize WebSocket connection
   */
  const initWebSocket = async () => {
    if (isDestroyed.value) return

    try {
      connectionStatus.value = 'connecting'
      websocket.value = new WebSocket(wsUri)

      websocket.value.onopen = onWebSocketOpen
      websocket.value.onclose = onWebSocketClose
      websocket.value.onmessage = onWebSocketMessage
      websocket.value.onerror = onWebSocketError

      // Start intervals
      updateWaveformsInterval.value = setInterval(updateWaveforms, 40) // 25 FPS
      aliveHandshakeInterval.value = setInterval(aliveHandshake, 10000) // 10s heartbeat

    } catch (err) {
      console.error('WebSocket connection error:', err)
      connectionStatus.value = 'error'
      error.value = 'Failed to connect to monitoring server'
    }
  }

  /**
   * WebSocket event handlers
   */
  const onWebSocketOpen = () => {
    connectionStatus.value = 'connected'
    isConnected.value = true
    error.value = null
    sendWebSocketData()
  }

  const onWebSocketClose = () => {
    if (!isDestroyed.value) {
      connectionStatus.value = 'disconnected'
      isConnected.value = false
      clearAllData()
    }
  }

  const onWebSocketError = (evt: Event) => {
    console.error('WebSocket error:', evt)
    connectionStatus.value = 'error'
    error.value = 'Connection error occurred'
  }

  const onWebSocketMessage = (evt: MessageEvent) => {
    try {
      const message: WebSocketMessage = JSON.parse(evt.data)
      processWebSocketMessage(message)
    } catch (err) {
      console.error('Error processing WebSocket message:', err)
    }
  }

  /**
   * Send subscription data to WebSocket
   */
  const sendWebSocketData = () => {
    if (!selectedDeviceId.value || !websocket.value) return

    const device = deviceOptions.value.find(d => d.value === selectedDeviceId.value)
    const deviceType = device?.deviceType || null

    let payload: DeviceConnectionConfig

    if (deviceType === 'tcp') {
      isTcpConnection.value = true
      payload = {
        type: 'subscribe' as any,
        action: 'subscribe',
        deviceId: selectedDeviceId.value,
        deviceType: 'tcp',
        clientType: 'platform'
      }
    } else {
      isTcpConnection.value = false
      payload = {
        deviceId: selectedDeviceId.value,
        action: 'subscribe',
        random: '54585963',
        patientCode: '',
        clientType: 'platform'
      }
    }

    websocket.value.send(JSON.stringify(payload))
    console.log('Sent WebSocket subscription:', payload)
  }

  /**
   * Process incoming WebSocket messages
   */
  const processWebSocketMessage = (message: WebSocketMessage) => {
    // Update connection status based on message
    isConnected.value = !message.error && !message.message

    // Detect TCP device
    if (message._metadata?.source === 'tcp-bridge') {
      isTcpConnection.value = true
    }

    // Process vital signs data
    if (message.ECG?.Hr || message.SpO2?.PulseRate) {
      const currentTime = new Date().toISOString()

      vitalSigns.value = {
        heartRate: message.ECG?.Hr || message.SpO2?.PulseRate || 0,
        bloodPressure: {
          systolic: message.NIBP?.NibpSys || 0,
          diastolic: message.NIBP?.NibpDia || 0,
          map: message.NIBP?.NibpMap || 0
        },
        temperature: message.Temp?.Temp1 || 0,
        oxygenSaturation: message.SpO2?.Spo2 || 0,
        respiratoryRate: message.CO2?.RR || 0,
        pulseRate: message.SpO2?.PulseRate || 0,
        timestamp: currentTime
      }
    }

    // Process ECG signals
    if (message.ECG?.Signal) {
      processECGSignals(message.ECG.Signal)
    }

    // Process patient information
    if (message.patientInfo) {
      processTcpPatientInfo(message.patientInfo)
    } else if (message.Mission) {
      processWebSocketPatientInfo(message.Mission)
    }

    // Update ECG configuration
    if (message.ECG) {
      ecgConfiguration.value = {
        gain: selectedGain.value.label,
        speed: selectedSpeed.value.label,
        tcpGain: isTcpConnection.value ? selectedTcpGain.value.label : undefined,
        ecgFilter: isTcpConnection.value ? selectedTcpEcgFilter.value.label : undefined,
        wires: message.ECG.Wires || '---',
        masterLead: message.ECG.MasterLead || '---',
        notchFilter: message.ECG.NotchFilter || '---',
        ecgPaceEnabled: false
      }
    }
  }

  /**
   * Process ECG signal data
   */
  const processECGSignals = (signals: number[][]) => {
    if (isTcpConnection.value) {
      handleTcpEcgSignals(signals)
    } else {
      handleWebSocketEcgSignals(signals)
    }
  }

  /**
   * Handle TCP ECG signals with proper scaling
   */
  const handleTcpEcgSignals = (signals: number[][]) => {
    const tcpSignalMapping = [
      { tcpIndex: 0, leadName: 'Lead I', baseline: 128 },
      { tcpIndex: 1, leadName: 'Lead II', baseline: 128 },
      { tcpIndex: 2, leadName: 'Lead III', baseline: 0 },
      { tcpIndex: 3, leadName: 'aVR', baseline: -128 },
      { tcpIndex: 4, leadName: 'aVL', baseline: 64 },
      { tcpIndex: 5, leadName: 'aVF', baseline: 64 },
      { tcpIndex: 6, leadName: 'V1', baseline: 128 },
      { tcpIndex: 7, leadName: 'V2', baseline: 128 }
    ]

    tcpSignalMapping.forEach(mapping => {
      if (signals[mapping.tcpIndex] && Array.isArray(signals[mapping.tcpIndex])) {
        const signalArray = signals[mapping.tcpIndex]

        const scaledValues = signalArray.map(value => {
          const centeredValue = value - mapping.baseline
          const scaledValue = centeredValue * 7 + 950
          return scaledValue
        })

        ecgWaveformBuffers.value[mapping.leadName].push(...scaledValues)

        // Keep buffer size manageable
        if (ecgWaveformBuffers.value[mapping.leadName].length > 5000) {
          ecgWaveformBuffers.value[mapping.leadName] =
            ecgWaveformBuffers.value[mapping.leadName].slice(-2500)
        }
      }
    })

    // Handle SpO2 Pleth data for V3
    if (signals.length > 8 && Array.isArray(signals[8])) {
      const plethValues = signals[8].map(value => value * 3 + 700)
      ecgWaveformBuffers.value['V3'].push(...plethValues)

      if (ecgWaveformBuffers.value['V3'].length > 5000) {
        ecgWaveformBuffers.value['V3'] = ecgWaveformBuffers.value['V3'].slice(-2500)
      }
    }
  }

  /**
   * Handle WebSocket ECG signals
   */
  const handleWebSocketEcgSignals = (signals: number[][]) => {
    const leadNames = ['Lead I', 'Lead II', 'Lead III', 'aVR', 'aVL', 'aVF', 'V1', 'V2', 'V3', 'V4', 'V5', 'V6']

    signals.forEach((signal, index) => {
      if (signal && index < leadNames.length) {
        const leadName = leadNames[index]
        const scaledValues = signal.map(value => value + 950)

        ecgWaveformBuffers.value[leadName].push(...scaledValues)

        // Keep buffer size manageable
        if (ecgWaveformBuffers.value[leadName].length > 5000) {
          ecgWaveformBuffers.value[leadName] =
            ecgWaveformBuffers.value[leadName].slice(-2500)
        }
      }
    })
  }

  /**
   * Process TCP patient information
   */
  const processTcpPatientInfo = (info: any) => {
    const calculateAge = (birthDate: string) => {
      if (!birthDate) return '---'
      const birth = new Date(birthDate)
      const today = new Date()
      let age = today.getFullYear() - birth.getFullYear()
      const monthDiff = today.getMonth() - birth.getMonth()
      if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
        age--
      }
      return age.toString()
    }

    const formatGender = (genderCode: number) => {
      if (genderCode === 0) return 'Male'
      if (genderCode === 1) return 'Female'
      return '---'
    }

    patientInfo.value = {
      name: info.name || '---',
      age: calculateAge(info.birth),
      gender: formatGender(info.gender),
      nationalCode: info.caseNo || '---',
      description: info.dept || '---',
      doctorResume: info.doctor || '---'
    }
  }

  /**
   * Process WebSocket patient information
   */
  const processWebSocketPatientInfo = (mission: any) => {
    patientInfo.value = {
      name: mission.PatientName || '---',
      age: mission.PatientAge || '---',
      gender: mission.PatientGender || '---',
      nationalCode: mission.PatientID || '---',
      description: mission.Description || '---',
      doctorResume: mission.Description || '---'
    }
  }

  /**
   * Update ECG waveform data for components
   */
  const updateWaveforms = () => {
    const leads: ECGData[] = []

    Object.entries(ecgWaveformBuffers.value).forEach(([leadName, buffer]) => {
      if (buffer.length > 0) {
        leads.push({
          leadName,
          data: buffer.slice(-256), // Last 256 samples
          sampleRate: isTcpConnection.value ? 256 : 500,
          timestamp: new Date().toISOString()
        })
      }
    })

    ecgData.value = leads
  }

  /**
   * Send device commands
   */
  const sendDeviceCommand = (command: RealtimeDeviceCommand) => {
    if (websocket.value && websocket.value.readyState === WebSocket.OPEN) {
      websocket.value.send(JSON.stringify(command))
      console.log('Sent device command:', command)
    }
  }

  /**
   * NIBP control commands
   */
  const startNIBP = () => {
    if (isTcpConnection.value && selectedDeviceId.value) {
      sendDeviceCommand({
        action: 'tcpCommand',
        targetDeviceId: selectedDeviceId.value,
        commandType: 'nibp',
        commandData: { command: 13 }
      })
    }
  }

  const stopNIBP = () => {
    if (isTcpConnection.value && selectedDeviceId.value) {
      sendDeviceCommand({
        action: 'tcpCommand',
        targetDeviceId: selectedDeviceId.value,
        commandType: 'nibp',
        commandData: { command: 14 }
      })
    }
  }

  /**
   * ECG gain and filter controls
   */
  const updateECGGain = (gain: TCPGainOption) => {
    if (isTcpConnection.value && selectedDeviceId.value) {
      selectedTcpGain.value = gain
      sendDeviceCommand({
        action: 'tcpCommand',
        targetDeviceId: selectedDeviceId.value,
        commandType: 'ecg_gain',
        commandData: { gainScale: gain.value }
      })
    }
  }

  const updateECGFilter = (filter: ECGFilterOption) => {
    if (isTcpConnection.value && selectedDeviceId.value) {
      selectedTcpEcgFilter.value = filter
      sendDeviceCommand({
        action: 'tcpCommand',
        targetDeviceId: selectedDeviceId.value,
        commandType: 'ecg_filter_mode',
        commandData: { filterMode: filter.value }
      })
    }
  }

  /**
   * Alive handshake to maintain connection
   */
  const aliveHandshake = async () => {
    if (isDestroyed.value) return

    if (!websocket.value || websocket.value.readyState === WebSocket.CLOSED) {
      await initWebSocket()
    }
  }

  /**
   * Clear all monitoring data
   */
  const clearAllData = () => {
    vitalSigns.value = undefined
    patientInfo.value = undefined
    ecgConfiguration.value = undefined

    // Clear ECG buffers
    Object.keys(ecgWaveformBuffers.value).forEach(lead => {
      ecgWaveformBuffers.value[lead] = []
    })

    ecgData.value = []
  }

  /**
   * Connect to selected device
   */
  const connect = async () => {
    if (!selectedDeviceId.value) {
      error.value = 'Please select a device first'
      return
    }

    await fetchDevices()
    await initWebSocket()
  }

  /**
   * Disconnect from current device
   */
  const disconnect = () => {
    isDestroyed.value = true

    // Clear intervals
    if (updateWaveformsInterval.value) {
      clearInterval(updateWaveformsInterval.value)
      updateWaveformsInterval.value = null
    }

    if (aliveHandshakeInterval.value) {
      clearInterval(aliveHandshakeInterval.value)
      aliveHandshakeInterval.value = null
    }

    // Close WebSocket
    if (websocket.value && websocket.value.readyState === WebSocket.OPEN) {
      websocket.value.close()
      websocket.value = null
    }

    connectionStatus.value = 'disconnected'
    isConnected.value = false
    clearAllData()
  }

  /**
   * Auto-connect when device changes
   */
  watch(selectedDeviceId, (newDeviceId) => {
    if (newDeviceId && isConnected.value) {
      disconnect()
      setTimeout(() => connect(), 1000)
    }
  })

  /**
   * Cleanup on unmount
   */
  onUnmounted(() => {
    disconnect()
  })

  // Initialize device list on composable creation
  fetchDevices()

  return {
    // State
    vitalSigns,
    ecgData,
    patientInfo,
    ecgConfiguration,
    isConnected,
    connectionStatus,
    deviceOptions,
    error,
    isTcpConnection,

    // Configuration
    gainOptions,
    speedOptions,
    tcpGainOptions,
    tcpEcgFilterOptions,
    selectedGain,
    selectedSpeed,
    selectedTcpGain,
    selectedTcpEcgFilter,

    // Actions
    connect,
    disconnect,
    fetchDevices,
    sendDeviceCommand,
    startNIBP,
    stopNIBP,
    updateECGGain,
    updateECGFilter,

    // Computed
    deviceType: computed(() => isTcpConnection.value ? 'tcp' : 'websocket'),
    currentDevice: computed(() =>
      deviceOptions.value.find(d => d.value === selectedDeviceId.value)
    )
  }
}