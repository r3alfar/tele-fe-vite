/**
 * ECG Renderer Composable
 * Modernized TypeScript version of ecg-waveform.js
 * Handles canvas-based ECG waveform rendering with performance optimizations
 */

import { ref, onUnmounted } from 'vue'
import type { ECGData } from '@/types/medical'

export interface ECGRendererConfig {
  width: number
  height: number
  backgroundColor: string
  waveformColor: string
  gridColor: string
  gridOpacity: number
}

export interface ECGRenderingState {
  prevPointX: number
  prevPointY: number
  maxValue: number
  step: number
  verticalOffset: number
  isClearing: boolean
}

export function useECGRenderer(config?: Partial<ECGRendererConfig>) {
  // Default configuration
  const defaultConfig: ECGRendererConfig = {
    width: 400,
    height: 120,
    backgroundColor: '#000000',
    waveformColor: '#00ff00',
    gridColor: '#ff0000',
    gridOpacity: 0.3
  }

  const renderConfig = ref<ECGRendererConfig>({ ...defaultConfig, ...config })

  // Canvas references
  let gridCanvas: HTMLCanvasElement | null = null
  let waveformCanvas: HTMLCanvasElement | null = null
  let gridCtx: CanvasRenderingContext2D | null = null
  let waveformCtx: CanvasRenderingContext2D | null = null

  // Rendering state
  const renderState = ref<ECGRenderingState>({
    prevPointX: 0,
    prevPointY: 0,
    maxValue: 1900, // Default for 10mm/mV gain
    step: 0.6, // Default for 25mm/s speed
    verticalOffset: 0,
    isClearing: false
  })

  // Animation frame for smooth rendering
  let animationFrameId: number | null = null
  let dataQueue: number[] = []

  // Gain mapping (from original ecg-waveform.js)
  const gainMap: Record<string, number> = {
    '1.25': 15200,
    '2.5': 7600,
    '5': 3800,
    '10': 1900,
    '20': 950
  }

  // Speed mapping (from original ecg-waveform.js)
  const speedMap: Record<string, number> = {
    '25': 0.6,
    '50': 1.2
  }

  /**
   * Initialize canvas contexts
   */
  const initializeCanvas = (
    gridCanvasElement: HTMLCanvasElement,
    waveformCanvasElement: HTMLCanvasElement
  ) => {
    gridCanvas = gridCanvasElement
    waveformCanvas = waveformCanvasElement

    gridCtx = gridCanvas.getContext('2d')
    waveformCtx = waveformCanvas.getContext('2d')

    if (!gridCtx || !waveformCtx) {
      console.error('Failed to get canvas contexts')
      return false
    }

    // Configure canvas contexts
    setupCanvasContext(gridCtx, waveformCtx)

    // Set canvas size
    setCanvasSize(renderConfig.value.width, renderConfig.value.height)

    // Draw initial grid
    drawECGGrid()

    // Initialize rendering state
    renderState.value.prevPointX = 0
    renderState.value.prevPointY = gridCanvas.height / 2

    return true
  }

  /**
   * Setup canvas context properties
   */
  const setupCanvasContext = (
    gridContext: CanvasRenderingContext2D,
    waveformContext: CanvasRenderingContext2D
  ) => {
    // Grid context settings
    gridContext.imageSmoothingEnabled = true

    // Waveform context settings
    waveformContext.strokeStyle = renderConfig.value.waveformColor
    waveformContext.lineWidth = 1
    waveformContext.lineCap = 'round'
    waveformContext.lineJoin = 'round'
    waveformContext.imageSmoothingEnabled = true
  }

  /**
   * Set canvas dimensions with proper DPI handling
   */
  const setCanvasSize = (width: number, height: number) => {
    if (!gridCanvas || !waveformCanvas) return

    const dpr = window.devicePixelRatio || 1

    // Set actual canvas size
    gridCanvas.width = width * dpr
    gridCanvas.height = height * dpr
    waveformCanvas.width = width * dpr
    waveformCanvas.height = height * dpr

    // Set display size
    gridCanvas.style.width = `${width}px`
    gridCanvas.style.height = `${height}px`
    waveformCanvas.style.width = `${width}px`
    waveformCanvas.style.height = `${height}px`

    // Scale contexts for high DPI
    gridCtx?.scale(dpr, dpr)
    waveformCtx?.scale(dpr, dpr)

    renderConfig.value.width = width
    renderConfig.value.height = height
  }

  /**
   * Draw ECG grid background (from original PatientMonitoring.vue)
   */
  const drawECGGrid = () => {
    if (!gridCtx || !gridCanvas) return

    const width = renderConfig.value.width
    const height = renderConfig.value.height

    gridCtx.clearRect(0, 0, width, height)

    // Small grid squares (5px)
    gridCtx.strokeStyle = `${renderConfig.value.gridColor}20`
    gridCtx.lineWidth = 0.5

    const smallSquareSize = 5
    for (let x = 0; x <= width; x += smallSquareSize) {
      gridCtx.beginPath()
      gridCtx.moveTo(x, 0)
      gridCtx.lineTo(x, height)
      gridCtx.stroke()
    }

    for (let y = 0; y <= height; y += smallSquareSize) {
      gridCtx.beginPath()
      gridCtx.moveTo(0, y)
      gridCtx.lineTo(width, y)
      gridCtx.stroke()
    }

    // Large grid squares (25px)
    gridCtx.strokeStyle = `${renderConfig.value.gridColor}40`
    gridCtx.lineWidth = 1
    const largeSquareSize = smallSquareSize * 5

    for (let x = 0; x <= width; x += largeSquareSize) {
      gridCtx.beginPath()
      gridCtx.moveTo(x, 0)
      gridCtx.lineTo(x, height)
      gridCtx.stroke()
    }

    for (let y = 0; y <= height; y += largeSquareSize) {
      gridCtx.beginPath()
      gridCtx.moveTo(0, y)
      gridCtx.lineTo(width, y)
      gridCtx.stroke()
    }

    // One-second markers (white lines)
    gridCtx.strokeStyle = '#FFFFFF'
    gridCtx.lineWidth = 1.0
    const oneSecondWidth = largeSquareSize * 5

    for (let x = 0; x <= width; x += oneSecondWidth) {
      gridCtx.beginPath()
      gridCtx.moveTo(x, 0)
      gridCtx.lineTo(x, height)
      gridCtx.stroke()
    }
  }

  /**
   * Clear waveform canvas with sweep effect
   */
  const clearWaveform = () => {
    if (!waveformCtx) return

    const width = renderConfig.value.width
    const height = renderConfig.value.height

    renderState.value.prevPointX = 0
    renderState.value.isClearing = true

    // Clear with background color
    waveformCtx.fillStyle = renderConfig.value.backgroundColor
    waveformCtx.fillRect(0, 0, width, height)

    renderState.value.isClearing = false
  }

  /**
   * Add single data point to waveform
   */
  const addDataPoint = (yValue: number) => {
    if (!waveformCtx || renderState.value.isClearing) return

    const width = renderConfig.value.width
    const height = renderConfig.value.height

    let curPointX = renderState.value.prevPointX + renderState.value.step

    // Check if we need to wrap around
    if (curPointX >= (width - 5)) {
      renderState.value.prevPointX = 0
      curPointX = 0

      // Clear a strip ahead of the current position
      waveformCtx.fillStyle = renderConfig.value.backgroundColor
      waveformCtx.fillRect(0, 0, 10, height)
    } else {
      // Calculate Y position with scaling
      let curPointY = height - (yValue * height / renderState.value.maxValue + renderState.value.verticalOffset)
      curPointY = curPointY * 0.98 // Slight compression for better fit

      // Clear area ahead of current point
      waveformCtx.fillStyle = renderConfig.value.backgroundColor
      waveformCtx.fillRect(curPointX, 0, 8, height)

      // Draw line from previous point to current point
      waveformCtx.strokeStyle = renderConfig.value.waveformColor
      waveformCtx.lineWidth = 1
      waveformCtx.beginPath()
      waveformCtx.moveTo(renderState.value.prevPointX, renderState.value.prevPointY)
      waveformCtx.lineTo(curPointX, curPointY)
      waveformCtx.stroke()

      renderState.value.prevPointY = curPointY
    }

    renderState.value.prevPointX = curPointX
  }

  /**
   * Add array of data points with smooth animation
   */
  const addDataArray = (dataArray: number[]) => {
    if (!dataArray.length) return

    // Add to queue for smooth rendering
    dataQueue.push(...dataArray)

    // Start animation if not already running
    if (!animationFrameId) {
      renderDataQueue()
    }
  }

  /**
   * Render data queue with requestAnimationFrame for smooth performance
   */
  const renderDataQueue = () => {
    if (dataQueue.length === 0) {
      animationFrameId = null
      return
    }

    // Render a batch of points per frame
    const batchSize = Math.min(12, dataQueue.length)
    const batch = dataQueue.splice(0, batchSize)

    batch.forEach(point => addDataPoint(point))

    // Continue with next frame
    animationFrameId = requestAnimationFrame(renderDataQueue)
  }

  /**
   * Update gain setting
   */
  const setGain = (gainValue: string) => {
    const newMaxValue = gainMap[gainValue]
    if (newMaxValue) {
      renderState.value.maxValue = newMaxValue
    }
  }

  /**
   * Update speed setting
   */
  const setSpeed = (speedValue: string) => {
    const newStep = speedMap[speedValue]
    if (newStep) {
      renderState.value.step = newStep
    }
  }

  /**
   * Update vertical offset for baseline adjustment
   */
  const setVerticalOffset = (offset: number) => {
    renderState.value.verticalOffset = offset
  }

  /**
   * Process ECG data for rendering
   */
  const renderECGData = (ecgData: ECGData) => {
    if (!ecgData.data.length) return

    // Process data in chunks to avoid blocking
    const chunkSize = 32
    const chunks = []

    for (let i = 0; i < ecgData.data.length; i += chunkSize) {
      chunks.push(ecgData.data.slice(i, i + chunkSize))
    }

    // Render chunks with slight delay for smoothness
    chunks.forEach((chunk, index) => {
      setTimeout(() => addDataArray(chunk), index * 16) // ~60fps
    })
  }

  /**
   * Update canvas configuration
   */
  const updateConfig = (newConfig: Partial<ECGRendererConfig>) => {
    renderConfig.value = { ...renderConfig.value, ...newConfig }

    if (waveformCtx) {
      waveformCtx.strokeStyle = renderConfig.value.waveformColor
    }

    drawECGGrid()
  }

  /**
   * Get current canvas as image data
   */
  const getCanvasImageData = (): string | null => {
    if (!waveformCanvas) return null

    try {
      return waveformCanvas.toDataURL('image/png')
    } catch (error) {
      console.error('Failed to get canvas image data:', error)
      return null
    }
  }

  /**
   * Cleanup function
   */
  const cleanup = () => {
    if (animationFrameId) {
      cancelAnimationFrame(animationFrameId)
      animationFrameId = null
    }

    dataQueue = []
    gridCanvas = null
    waveformCanvas = null
    gridCtx = null
    waveformCtx = null
  }

  /**
   * Auto-cleanup on unmount
   */
  onUnmounted(cleanup)

  return {
    // Configuration
    renderConfig,
    renderState,

    // Core functions
    initializeCanvas,
    drawECGGrid,
    clearWaveform,
    addDataPoint,
    addDataArray,
    renderECGData,

    // Settings
    setGain,
    setSpeed,
    setVerticalOffset,
    setCanvasSize,
    updateConfig,

    // Utilities
    getCanvasImageData,
    cleanup,

    // Constants
    gainOptions: Object.keys(gainMap),
    speedOptions: Object.keys(speedMap)
  }
}