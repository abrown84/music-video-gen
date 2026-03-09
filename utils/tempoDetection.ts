// Real-time tempo detection using Web Audio API and autocorrelation
export class TempoDetector {
  private audioContext: AudioContext | null = null
  private analyser: AnalyserNode | null = null
  private dataArray: Float32Array | null = null

  constructor() {
    // Initialize Web Audio API
    if (typeof window !== 'undefined' && window.AudioContext) {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)()
    }
  }

  // Detect tempo from audio file
  async detectTempo(audioFile: File): Promise<{ bpm: number; confidence: number }> {
    if (!this.audioContext) {
      throw new Error('Web Audio API not supported')
    }

    try {
      // Add timeout protection
      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error('Tempo detection timed out')), 8000)
      })

      // Race between tempo detection and timeout
      const result = await Promise.race([
        this.performTempoDetection(audioFile),
        timeoutPromise
      ])
      
      return result
    } catch (error) {
      console.error('Error detecting tempo:', error)
      // Fallback to basic analysis
      return this.fallbackTempoDetection(audioFile)
    }
  }

  // Separate method for actual tempo detection
  private async performTempoDetection(audioFile: File): Promise<{ bpm: number; confidence: number }> {
    // Convert file to ArrayBuffer
    const arrayBuffer = await audioFile.arrayBuffer()
    
    // Decode audio data
    const audioBuffer = await this.audioContext!.decodeAudioData(arrayBuffer)
    
    // Get audio data
    const channelData = audioBuffer.getChannelData(0) // Use first channel
    const sampleRate = audioBuffer.sampleRate
    
    // For very long files, use only a sample to speed up processing
    const maxSamples = 44100 * 30 // 30 seconds max
    const sampleData = channelData.length > maxSamples 
      ? channelData.slice(0, maxSamples) 
      : channelData
    
    // Detect tempo using autocorrelation
    const { bpm, confidence } = this.autocorrelationTempoDetection(sampleData, sampleRate)
    
    return { bpm, confidence }
  }

  // Autocorrelation-based tempo detection
  private autocorrelationTempoDetection(audioData: Float32Array, sampleRate: number): { bpm: number; confidence: number } {
    // Downsample to reduce computation
    const downsampleFactor = 4
    const downsampledData = new Float32Array(Math.floor(audioData.length / downsampleFactor))
    
    for (let i = 0; i < downsampledData.length; i++) {
      downsampledData[i] = audioData[i * downsampleFactor]
    }
    
    const newSampleRate = sampleRate / downsampleFactor
    
    // Apply high-pass filter to focus on percussive elements
    const filteredData = this.highPassFilter(downsampledData, newSampleRate, 100)
    
    // Calculate onset detection (energy changes)
    const onsetData = this.detectOnsets(filteredData)
    
    // Autocorrelation to find repeating patterns
    const autocorr = this.autocorrelation(onsetData)
    
    // Find peaks in autocorrelation (corresponding to beat intervals)
    const peaks = this.findPeaks(autocorr)
    
    // Convert intervals to BPM
    const bpmCandidates = peaks.map(peak => {
      const interval = peak / newSampleRate
      return 60 / interval
    }).filter(bpm => bpm >= 60 && bpm <= 200) // Reasonable BPM range
    
    // If no candidates found, try a different approach
    if (bpmCandidates.length === 0) {
      return this.spectralTempoDetection(audioData, sampleRate)
    }
    
    // Find the most common BPM (histogram approach)
    const bpmHistogram = new Map<number, number>()
    bpmCandidates.forEach(bpm => {
      const roundedBpm = Math.round(bpm)
      bpmHistogram.set(roundedBpm, (bpmHistogram.get(roundedBpm) || 0) + 1)
    })
    
    // Find BPM with highest count
    let bestBpm = 120 // Default
    let maxCount = 0
    
    bpmHistogram.forEach((count, bpm) => {
      if (count > maxCount) {
        maxCount = count
        bestBpm = bpm
      }
    })
    
    // Calculate confidence based on peak strength and consistency
    const confidence = Math.min(maxCount / bpmCandidates.length, 1.0)
    
    return { bpm: bestBpm, confidence }
  }

  // Spectral tempo detection as fallback
  private spectralTempoDetection(audioData: Float32Array, sampleRate: number): { bpm: number; confidence: number } {
    // Simple spectral analysis for tempo
    const fftSize = 2048
    const hopSize = fftSize / 4
    const frames = Math.floor((audioData.length - fftSize) / hopSize)
    
    const energies: number[] = []
    
    for (let frame = 0; frame < frames; frame++) {
      let energy = 0
      const start = frame * hopSize
      
      for (let i = 0; i < fftSize; i++) {
        energy += audioData[start + i] ** 2
      }
      
      energies.push(energy / fftSize)
    }
    
    // Find peaks in energy (potential beats)
    const peaks = this.findPeaksInArray(energies)
    
    if (peaks.length < 2) {
      return { bpm: 120, confidence: 0.2 }
    }
    
    // Calculate intervals between peaks
    const intervals: number[] = []
    for (let i = 1; i < peaks.length; i++) {
      const interval = (peaks[i] - peaks[i - 1]) * hopSize / sampleRate
      intervals.push(interval)
    }
    
    // Convert intervals to BPM
    const bpmCandidates = intervals
      .map(interval => 60 / interval)
      .filter(bpm => bpm >= 60 && bpm <= 200)
    
    if (bpmCandidates.length === 0) {
      return { bpm: 120, confidence: 0.2 }
    }
    
    // Find median BPM
    const sortedBpm = bpmCandidates.sort((a, b) => a - b)
    const medianBpm = sortedBpm[Math.floor(sortedBpm.length / 2)]
    
    return { bpm: Math.round(medianBpm), confidence: 0.4 }
  }

  // High-pass filter to focus on percussive elements
  private highPassFilter(data: Float32Array, sampleRate: number, cutoffFreq: number): Float32Array {
    const filtered = new Float32Array(data.length)
    const RC = 1.0 / (cutoffFreq * 2 * Math.PI)
    const dt = 1.0 / sampleRate
    const alpha = RC / (RC + dt)
    
    filtered[0] = data[0]
    for (let i = 1; i < data.length; i++) {
      filtered[i] = alpha * (filtered[i - 1] + data[i] - data[i - 1])
    }
    
    return filtered
  }

  // Detect onsets (sudden increases in energy)
  private detectOnsets(audioData: Float32Array): Float32Array {
    const onsetData = new Float32Array(audioData.length)
    const windowSize = 512
    const hopSize = 256
    
    for (let i = hopSize; i < audioData.length - windowSize; i += hopSize) {
      // Calculate energy in current window
      let currentEnergy = 0
      for (let j = 0; j < windowSize; j++) {
        currentEnergy += audioData[i + j] ** 2
      }
      currentEnergy /= windowSize
      
      // Calculate energy in previous window
      let previousEnergy = 0
      for (let j = 0; j < windowSize; j++) {
        previousEnergy += audioData[i - hopSize + j] ** 2
      }
      previousEnergy /= windowSize
      
      // Onset strength is the positive difference
      onsetData[i] = Math.max(0, currentEnergy - previousEnergy)
    }
    
    return onsetData
  }

  // Calculate autocorrelation
  private autocorrelation(data: Float32Array): Float32Array {
    const length = data.length
    const result = new Float32Array(length)
    
    for (let lag = 0; lag < length; lag++) {
      let sum = 0
      for (let i = 0; i < length - lag; i++) {
        sum += data[i] * data[i + lag]
      }
      result[lag] = sum / (length - lag)
    }
    
    return result
  }

  // Find peaks in autocorrelation
  private findPeaks(data: Float32Array): number[] {
    const peaks: number[] = []
    const maxValue = Math.max(...Array.from(data))
    const threshold = 0.1 * maxValue
    
    for (let i = 1; i < data.length - 1; i++) {
      if (data[i] > threshold && data[i] > data[i - 1] && data[i] > data[i + 1]) {
        peaks.push(i)
      }
    }
    
    return peaks
  }

  // Find peaks in array
  private findPeaksInArray(data: number[]): number[] {
    const peaks: number[] = []
    const threshold = 0.1 * Math.max(...data)
    
    for (let i = 1; i < data.length - 1; i++) {
      if (data[i] > threshold && data[i] > data[i - 1] && data[i] > data[i + 1]) {
        peaks.push(i)
      }
    }
    
    return peaks
  }

  // Fallback tempo detection for when main method fails
  private async fallbackTempoDetection(audioFile: File): Promise<{ bpm: number; confidence: number }> {
    // Simple fallback: analyze file duration and make educated guess
    const duration = await this.getAudioDuration(audioFile)
    
    // Very rough estimation based on common patterns
    // This is just a fallback when the main algorithm fails
    let estimatedBpm = 120
    let confidence = 0.3
    
    if (duration < 60) { // Short track
      estimatedBpm = 140
      confidence = 0.2
    } else if (duration > 300) { // Long track
      estimatedBpm = 100
      confidence = 0.2
    }
    
    return { bpm: estimatedBpm, confidence }
  }

  // Get audio duration
  private getAudioDuration(file: File): Promise<number> {
    return new Promise((resolve) => {
      const audio = new Audio()
      audio.preload = 'metadata'
      
      audio.onloadedmetadata = () => {
        resolve(audio.duration)
      }
      
      audio.src = URL.createObjectURL(file)
    })
  }

  // Clean up resources
  destroy() {
    if (this.audioContext) {
      this.audioContext.close()
      this.audioContext = null
    }
    this.analyser = null
    this.dataArray = null
  }
}

// Utility function to get tempo description
export function getTempoDescription(bpm: number): { label: string; musicalTerm: string } {
  if (bpm < 60) {
    return { label: 'Very Slow', musicalTerm: 'Larghissimo' }
  } else if (bpm < 76) {
    return { label: 'Slow', musicalTerm: 'Adagio' }
  } else if (bpm < 108) {
    return { label: 'Medium', musicalTerm: 'Andante' }
  } else if (bpm < 168) {
    return { label: 'Fast', musicalTerm: 'Allegro' }
  } else if (bpm < 200) {
    return { label: 'Very Fast', musicalTerm: 'Presto' }
  } else {
    return { label: 'Extremely Fast', musicalTerm: 'Prestissimo' }
  }
}

// Utility function to calculate tempo confidence color
export function getTempoConfidenceColor(confidence: number): string {
  if (confidence >= 0.8) return 'text-green-600'
  if (confidence >= 0.6) return 'text-yellow-600'
  if (confidence >= 0.4) return 'text-orange-600'
  return 'text-red-600'
}
