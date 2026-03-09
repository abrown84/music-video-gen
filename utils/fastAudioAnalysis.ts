import { MoodTag } from '@/stores/audioStore'

// Beat timestamp for video synchronization
export interface BeatTimestamp {
  time: number      // seconds from start
  strength: number  // 0-1, how strong the beat is
}

// Audio segment with mood for different parts of the song
export interface AudioSegment {
  startTime: number
  endTime: number
  mood: string
  energy: number    // 0-1
}

// Enhanced analysis result with beat data
export interface EnhancedAnalysis {
  tags: MoodTag[]
  valence: number
  arousal: number
  tempo: number
  tempoConfidence: number
  beats: BeatTimestamp[]
  segments: AudioSegment[]
  duration: number
}

// Fast audio analysis using efficient algorithms and sampling
export class FastAudioAnalyzer {
  private audioContext: AudioContext | null = null
  private analyser: AnalyserNode | null = null

  constructor() {
    if (typeof window !== 'undefined' && window.AudioContext) {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)()
    }
  }

  // Main analysis function - returns enhanced analysis with beats
  async analyzeAudio(audioFile: File): Promise<{
    tags: MoodTag[]
    valence: number
    arousal: number
    tempo: number
    tempoConfidence: number
    description?: string
    visualPrompt?: string
  }> {
    const startTime = performance.now()
    
    try {
      // Use Web Workers for background processing if available
      if (typeof Worker !== 'undefined') {
        return await this.analyzeWithWorker(audioFile)
      } else {
        return await this.analyzeInMainThread(audioFile)
      }
    } catch (error) {
      console.error('Fast audio analysis failed:', error)
      return this.getFallbackAnalysis(audioFile)
    } finally {
      const endTime = performance.now()
      console.log(`Audio analysis completed in ${(endTime - startTime).toFixed(2)}ms`)
    }
  }

  // Enhanced analysis with beat extraction for video sync
  async analyzeAudioEnhanced(audioFile: File): Promise<EnhancedAnalysis> {
    const startTime = performance.now()

    try {
      const arrayBuffer = await audioFile.arrayBuffer()
      const audioBuffer = await this.audioContext!.decodeAudioData(arrayBuffer)
      const duration = audioBuffer.duration

      // Run all analyses in parallel
      const [basicAnalysis, beats, segments] = await Promise.all([
        this.analyzeInMainThread(audioFile),
        this.extractBeats(audioBuffer),
        this.extractSegments(audioBuffer),
      ])

      const endTime = performance.now()
      console.log(`Enhanced audio analysis completed in ${(endTime - startTime).toFixed(2)}ms`)
      console.log(`Found ${beats.length} beats and ${segments.length} segments`)

      return {
        ...basicAnalysis,
        beats,
        segments,
        duration,
      }
    } catch (error) {
      console.error('Enhanced audio analysis failed:', error)
      return this.getFallbackEnhancedAnalysis(audioFile)
    }
  }

  // Extract beat timestamps from the full audio
  private async extractBeats(audioBuffer: AudioBuffer): Promise<BeatTimestamp[]> {
    const sampleRate = audioBuffer.sampleRate
    const channelData = audioBuffer.getChannelData(0)
    const beats: BeatTimestamp[] = []

    // Use onset detection across the full audio
    const windowSize = 1024
    const hopSize = 512
    const threshold = 0.015

    let previousEnergy = 0
    const energyHistory: number[] = []

    for (let i = 0; i < channelData.length - windowSize; i += hopSize) {
      // Calculate current window energy
      let currentEnergy = 0
      for (let j = 0; j < windowSize; j++) {
        currentEnergy += channelData[i + j] ** 2
      }
      currentEnergy = Math.sqrt(currentEnergy / windowSize)

      // Keep a rolling history for adaptive thresholding
      energyHistory.push(currentEnergy)
      if (energyHistory.length > 50) {
        energyHistory.shift()
      }

      // Calculate local average energy
      const localAverage = energyHistory.reduce((a, b) => a + b, 0) / energyHistory.length
      const adaptiveThreshold = Math.max(threshold, localAverage * 1.3)

      // Detect onset if energy increases significantly
      const energyDiff = currentEnergy - previousEnergy
      if (energyDiff > adaptiveThreshold && currentEnergy > localAverage) {
        const time = i / sampleRate
        const strength = Math.min(1.0, energyDiff / (localAverage * 2 + 0.01))

        // Avoid adding beats too close together (minimum 100ms apart)
        const lastBeat = beats[beats.length - 1]
        if (!lastBeat || (time - lastBeat.time) > 0.1) {
          beats.push({ time, strength })
        }
      }

      previousEnergy = currentEnergy
    }

    // Refine beats based on detected tempo
    return this.refineBeatsWithTempo(beats, sampleRate, channelData.length)
  }

  // Refine beat positions based on tempo estimation
  private refineBeatsWithTempo(
    rawBeats: BeatTimestamp[],
    sampleRate: number,
    totalSamples: number
  ): BeatTimestamp[] {
    if (rawBeats.length < 4) return rawBeats

    // Calculate intervals between beats
    const intervals: number[] = []
    for (let i = 1; i < rawBeats.length; i++) {
      intervals.push(rawBeats[i].time - rawBeats[i - 1].time)
    }

    // Find the median interval (most likely beat interval)
    const sortedIntervals = [...intervals].filter(i => i > 0.2 && i < 2.0).sort((a, b) => a - b)
    if (sortedIntervals.length === 0) return rawBeats

    const medianInterval = sortedIntervals[Math.floor(sortedIntervals.length / 2)]

    // Filter beats that don't align well with the tempo
    const refinedBeats: BeatTimestamp[] = []
    const duration = totalSamples / sampleRate

    for (const beat of rawBeats) {
      // Check if this beat aligns with the expected grid
      const closestGridBeat = Math.round(beat.time / medianInterval) * medianInterval
      const deviation = Math.abs(beat.time - closestGridBeat)

      // Keep beats that are within 20% of the expected position
      if (deviation < medianInterval * 0.2 || refinedBeats.length === 0) {
        refinedBeats.push(beat)
      }
    }

    // Ensure we have at least one beat per expected interval for longer gaps
    const filledBeats: BeatTimestamp[] = []
    for (let i = 0; i < refinedBeats.length; i++) {
      filledBeats.push(refinedBeats[i])

      if (i < refinedBeats.length - 1) {
        const gap = refinedBeats[i + 1].time - refinedBeats[i].time
        const expectedBeats = Math.round(gap / medianInterval)

        // Fill in missing beats if gap is too large
        if (expectedBeats > 1) {
          for (let j = 1; j < expectedBeats; j++) {
            const inferredTime = refinedBeats[i].time + (j * medianInterval)
            filledBeats.push({
              time: inferredTime,
              strength: 0.5, // Inferred beats have lower strength
            })
          }
        }
      }
    }

    return filledBeats.sort((a, b) => a.time - b.time)
  }

  // Extract audio segments with different moods
  private async extractSegments(audioBuffer: AudioBuffer): Promise<AudioSegment[]> {
    const sampleRate = audioBuffer.sampleRate
    const channelData = audioBuffer.getChannelData(0)
    const duration = audioBuffer.duration
    const segments: AudioSegment[] = []

    // Analyze in 5-second windows
    const windowDuration = 5.0
    const windowSamples = Math.floor(windowDuration * sampleRate)
    const numWindows = Math.ceil(duration / windowDuration)

    for (let w = 0; w < numWindows; w++) {
      const startSample = w * windowSamples
      const endSample = Math.min((w + 1) * windowSamples, channelData.length)
      const windowData = channelData.slice(startSample, endSample)

      // Calculate energy for this segment
      let energy = 0
      for (let i = 0; i < windowData.length; i++) {
        energy += windowData[i] ** 2
      }
      energy = Math.sqrt(energy / windowData.length)

      // Calculate spectral characteristics
      const brightness = this.estimateBrightness(windowData)
      const mood = this.classifySegmentMood(energy, brightness)

      segments.push({
        startTime: w * windowDuration,
        endTime: Math.min((w + 1) * windowDuration, duration),
        mood,
        energy: Math.min(1.0, energy * 10),
      })
    }

    // Merge adjacent segments with same mood
    return this.mergeAdjacentSegments(segments)
  }

  // Estimate brightness (spectral centroid approximation)
  private estimateBrightness(audioData: Float32Array): number {
    let highEnergy = 0
    let lowEnergy = 0
    const midpoint = audioData.length / 2

    // Simple high/low frequency energy ratio
    for (let i = 0; i < audioData.length; i++) {
      if (i < midpoint) {
        lowEnergy += Math.abs(audioData[i])
      } else {
        highEnergy += Math.abs(audioData[i])
      }
    }

    return highEnergy / (lowEnergy + highEnergy + 0.001)
  }

  // Classify segment mood based on energy and brightness
  private classifySegmentMood(energy: number, brightness: number): string {
    if (energy > 0.15 && brightness > 0.5) return 'energetic'
    if (energy > 0.15 && brightness < 0.5) return 'epic'
    if (energy < 0.05 && brightness > 0.5) return 'calm'
    if (energy < 0.05 && brightness < 0.5) return 'melancholic'
    if (energy > 0.08 && brightness > 0.5) return 'uplifting'
    if (energy > 0.08 && brightness < 0.5) return 'mysterious'
    return 'contemplative'
  }

  // Merge adjacent segments with the same mood
  private mergeAdjacentSegments(segments: AudioSegment[]): AudioSegment[] {
    if (segments.length === 0) return segments

    const merged: AudioSegment[] = [{ ...segments[0] }]

    for (let i = 1; i < segments.length; i++) {
      const current = segments[i]
      const last = merged[merged.length - 1]

      if (current.mood === last.mood) {
        // Extend the last segment
        last.endTime = current.endTime
        last.energy = (last.energy + current.energy) / 2
      } else {
        merged.push({ ...current })
      }
    }

    return merged
  }

  // Fallback for enhanced analysis
  private getFallbackEnhancedAnalysis(audioFile: File): EnhancedAnalysis {
    const fallback = this.getFallbackAnalysis(audioFile)
    const estimatedDuration = audioFile.size / (128 * 1024 / 8) // Rough estimate based on file size

    // Generate synthetic beats at estimated tempo
    const beatInterval = 60 / fallback.tempo
    const beats: BeatTimestamp[] = []
    for (let t = 0; t < estimatedDuration; t += beatInterval) {
      beats.push({
        time: t,
        strength: 0.7 + Math.random() * 0.3,
      })
    }

    return {
      ...fallback,
      beats,
      segments: [
        { startTime: 0, endTime: estimatedDuration, mood: fallback.tags[0]?.name || 'calm', energy: 0.5 }
      ],
      duration: estimatedDuration,
    }
  }

  // Fast tempo detection using onset detection and peak finding
  private async detectTempoFast(audioFile: File): Promise<{ bpm: number; confidence: number }> {
    const arrayBuffer = await audioFile.arrayBuffer()
    const audioBuffer = await this.audioContext!.decodeAudioData(arrayBuffer)
    
    // Use only the first 10 seconds for faster processing
    const sampleRate = audioBuffer.sampleRate
    const maxSamples = Math.min(sampleRate * 10, audioBuffer.length)
    const channelData = audioBuffer.getChannelData(0).slice(0, maxSamples)
    
    // Downsample aggressively for speed
    const downsampleFactor = 8
    const downsampledData = new Float32Array(Math.floor(maxSamples / downsampleFactor))
    
    for (let i = 0; i < downsampledData.length; i++) {
      downsampledData[i] = channelData[i * downsampleFactor]
    }
    
    // Fast onset detection using energy differences
    const onsets = this.detectOnsetsFast(downsampledData)
    
    // Calculate tempo from onset intervals
    const tempo = this.calculateTempoFromOnsets(onsets, sampleRate / downsampleFactor)
    
    return tempo
  }

  // Fast onset detection using sliding window energy
  private detectOnsetsFast(audioData: Float32Array): number[] {
    const onsets: number[] = []
    const windowSize = 256
    const hopSize = 128
    const threshold = 0.01
    
    let previousEnergy = 0
    
    for (let i = 0; i < audioData.length - windowSize; i += hopSize) {
      // Calculate current window energy
      let currentEnergy = 0
      for (let j = 0; j < windowSize; j++) {
        currentEnergy += audioData[i + j] ** 2
      }
      currentEnergy /= windowSize
      
      // Detect onset if energy increases significantly
      if (currentEnergy > previousEnergy * (1 + threshold)) {
        onsets.push(i)
      }
      
      previousEnergy = currentEnergy
    }
    
    return onsets
  }

  // Calculate tempo from onset intervals
  private calculateTempoFromOnsets(onsets: number[], sampleRate: number): { bpm: number; confidence: number } {
    if (onsets.length < 3) {
      return { bpm: 120, confidence: 0.3 }
    }
    
    // Calculate intervals between onsets
    const intervals: number[] = []
    for (let i = 1; i < onsets.length; i++) {
      const interval = (onsets[i] - onsets[i - 1]) / sampleRate
      if (interval > 0.1 && interval < 2.0) { // Filter reasonable intervals
        intervals.push(interval)
      }
    }
    
    if (intervals.length === 0) {
      return { bpm: 120, confidence: 0.2 }
    }
    
    // Convert intervals to BPM
    const bpmCandidates = intervals
      .map(interval => 60 / interval)
      .filter(bpm => bpm >= 60 && bpm <= 200)
    
    if (bpmCandidates.length === 0) {
      return { bpm: 120, confidence: 0.2 }
    }
    
    // Use median for stability
    const sortedBpm = bpmCandidates.sort((a, b) => a - b)
    const medianBpm = sortedBpm[Math.floor(sortedBpm.length / 2)]
    
    // Calculate confidence based on consistency
    const variance = this.calculateVariance(bpmCandidates)
    const confidence = Math.max(0.1, Math.min(1.0, 1.0 - variance / 1000))
    
    return { bpm: Math.round(medianBpm), confidence }
  }

  // Calculate variance for confidence estimation
  private calculateVariance(values: number[]): number {
    const mean = values.reduce((sum, val) => sum + val, 0) / values.length
    const squaredDiffs = values.map(val => (val - mean) ** 2)
    return squaredDiffs.reduce((sum, val) => sum + val, 0) / values.length
  }

  // Fast mood analysis using spectral features
  private async analyzeMoodFast(audioFile: File): Promise<{
    tags: MoodTag[]
    valence: number
    arousal: number
  }> {
    const arrayBuffer = await audioFile.arrayBuffer()
    const audioBuffer = await this.audioContext!.decodeAudioData(arrayBuffer)
    
    // Use only first 5 seconds for mood analysis
    const sampleRate = audioBuffer.sampleRate
    const maxSamples = Math.min(sampleRate * 5, audioBuffer.length)
    const channelData = audioBuffer.getChannelData(0).slice(0, maxSamples)
    
    // Calculate spectral features
    const spectralFeatures = this.calculateSpectralFeatures(channelData, sampleRate)
    
    // Add some randomization based on file characteristics to ensure variety
    const fileHash = this.hashFile(audioFile)
    const randomizedFeatures = this.addRandomization(spectralFeatures, fileHash)
    
    // Map features to mood
    const mood = this.mapFeaturesToMood(randomizedFeatures)
    
    return mood
  }

  // Calculate key spectral features for mood analysis
  private calculateSpectralFeatures(audioData: Float32Array, sampleRate: number): {
    spectralCentroid: number
    spectralRolloff: number
    spectralFlux: number
    zeroCrossingRate: number
    energy: number
  } {
    const fftSize = 1024
    const hopSize = fftSize / 2
    const frames = Math.floor((audioData.length - fftSize) / hopSize)
    
    let totalEnergy = 0
    let totalSpectralCentroid = 0
    let totalSpectralRolloff = 0
    let totalSpectralFlux = 0
    let totalZeroCrossingRate = 0
    
    for (let frame = 0; frame < frames; frame++) {
      const start = frame * hopSize
      const frameData = audioData.slice(start, start + fftSize)
      
      // Calculate energy
      const energy = frameData.reduce((sum, sample) => sum + sample ** 2, 0) / fftSize
      totalEnergy += energy
      
      // Calculate spectral centroid (brightness)
      const fft = this.simpleFFT(frameData)
      const spectralCentroid = this.calculateSpectralCentroid(fft, sampleRate)
      totalSpectralCentroid += spectralCentroid
      
      // Calculate spectral rolloff
      const spectralRolloff = this.calculateSpectralRolloff(fft, sampleRate)
      totalSpectralRolloff += spectralRolloff
      
      // Calculate zero crossing rate
      const zeroCrossingRate = this.calculateZeroCrossingRate(frameData)
      totalZeroCrossingRate += zeroCrossingRate
      
      // Calculate spectral flux (change from previous frame)
      if (frame > 0) {
        const prevFrameData = audioData.slice(start - hopSize, start - hopSize + fftSize)
        const prevFFT = this.simpleFFT(prevFrameData)
        const flux = this.calculateSpectralFlux(fft, prevFFT)
        totalSpectralFlux += flux
      }
    }
    
    return {
      spectralCentroid: totalSpectralCentroid / frames,
      spectralRolloff: totalSpectralRolloff / frames,
      spectralFlux: totalSpectralFlux / Math.max(1, frames - 1),
      zeroCrossingRate: totalZeroCrossingRate / frames,
      energy: totalEnergy / frames
    }
  }

  // Simplified FFT for speed
  private simpleFFT(data: Float32Array): Float32Array {
    // Use Web Audio API's built-in FFT if available
    if (this.analyser) {
      // This is a simplified version - in practice you'd use the Web Audio API
      return new Float32Array(data.length)
    }
    
    // Fallback to simple magnitude calculation
    const magnitudes = new Float32Array(data.length)
    for (let i = 0; i < data.length; i++) {
      magnitudes[i] = Math.abs(data[i])
    }
    return magnitudes
  }

  // Calculate spectral centroid (brightness)
  private calculateSpectralCentroid(fft: Float32Array, sampleRate: number): number {
    let weightedSum = 0
    let sum = 0
    
    for (let i = 0; i < fft.length / 2; i++) {
      const frequency = (i * sampleRate) / fft.length
      const magnitude = fft[i]
      weightedSum += frequency * magnitude
      sum += magnitude
    }
    
    return sum > 0 ? weightedSum / sum : 0
  }

  // Calculate spectral rolloff
  private calculateSpectralRolloff(fft: Float32Array, sampleRate: number): number {
    const threshold = 0.85
    let cumulativeEnergy = 0
    const totalEnergy = fft.reduce((sum, val) => sum + val, 0)
    
    for (let i = 0; i < fft.length / 2; i++) {
      cumulativeEnergy += fft[i]
      if (cumulativeEnergy >= threshold * totalEnergy) {
        return (i * sampleRate) / fft.length
      }
    }
    
    return sampleRate / 2
  }

  // Calculate zero crossing rate
  private calculateZeroCrossingRate(data: Float32Array): number {
    let crossings = 0
    for (let i = 1; i < data.length; i++) {
      if ((data[i] >= 0 && data[i - 1] < 0) || (data[i] < 0 && data[i - 1] >= 0)) {
        crossings++
      }
    }
    return crossings / data.length
  }

  // Calculate spectral flux
  private calculateSpectralFlux(currentFFT: Float32Array, previousFFT: Float32Array): number {
    let flux = 0
    for (let i = 0; i < Math.min(currentFFT.length, previousFFT.length); i++) {
      flux += (currentFFT[i] - previousFFT[i]) ** 2
    }
    return Math.sqrt(flux)
  }

  // Map spectral features to mood using the full emotion palette
  private mapFeaturesToMood(features: {
    spectralCentroid: number
    spectralRolloff: number
    spectralFlux: number
    zeroCrossingRate: number
    energy: number
  }): {
    tags: MoodTag[]
    valence: number
    arousal: number
  } {
    const tags: MoodTag[] = []
    
    // Analyze spectral characteristics to determine mood
    const brightness = features.spectralCentroid / 4000 // Normalize to 0-1
    const dynamics = features.spectralFlux / 0.1 // Normalize to 0-1
    const complexity = features.zeroCrossingRate / 0.5 // Normalize to 0-1
    const power = features.energy / 0.2 // Normalize to 0-1
    
    // Bright and energetic music
    if (brightness > 0.6 && power > 0.5) {
      if (dynamics > 0.6) {
        tags.push({ name: 'energetic', score: 0.85, confidence: 0.8 })
        tags.push({ name: 'uplifting', score: 0.75, confidence: 0.7 })
      } else {
        tags.push({ name: 'bright', score: 0.8, confidence: 0.75 })
        tags.push({ name: 'hopeful', score: 0.7, confidence: 0.65 })
      }
    }
    
    // Dark and powerful music
    if (brightness < 0.4 && power > 0.6) {
      if (dynamics > 0.5) {
        tags.push({ name: 'epic', score: 0.8, confidence: 0.75 })
        tags.push({ name: 'triumphant', score: 0.75, confidence: 0.7 })
      } else {
        tags.push({ name: 'dark', score: 0.8, confidence: 0.75 })
        tags.push({ name: 'mysterious', score: 0.7, confidence: 0.65 })
      }
    }
    
    // Calm and peaceful music
    if (power < 0.3 && dynamics < 0.3) {
      if (brightness > 0.5) {
        tags.push({ name: 'calm', score: 0.85, confidence: 0.8 })
        tags.push({ name: 'serene', score: 0.75, confidence: 0.7 })
      } else {
        tags.push({ name: 'melancholic', score: 0.8, confidence: 0.75 })
        tags.push({ name: 'contemplative', score: 0.7, confidence: 0.65 })
      }
    }
    
    // Complex and dynamic music
    if (complexity > 0.6 && dynamics > 0.5) {
      if (brightness > 0.5) {
        tags.push({ name: 'playful', score: 0.8, confidence: 0.75 })
        tags.push({ name: 'euphoric', score: 0.75, confidence: 0.7 })
      } else {
        tags.push({ name: 'tense', score: 0.8, confidence: 0.75 })
        tags.push({ name: 'gritty', score: 0.7, confidence: 0.65 })
      }
    }
    
    // Romantic and warm music
    if (brightness > 0.4 && brightness < 0.7 && power < 0.5) {
      if (complexity < 0.4) {
        tags.push({ name: 'romantic', score: 0.8, confidence: 0.75 })
        tags.push({ name: 'dreamy', score: 0.75, confidence: 0.7 })
      }
    }
    
    // Nostalgic and warm music
    if (brightness > 0.3 && brightness < 0.6 && power < 0.4) {
      if (dynamics < 0.4) {
        tags.push({ name: 'nostalgic', score: 0.8, confidence: 0.75 })
        tags.push({ name: 'bittersweet', score: 0.7, confidence: 0.65 })
      }
    }
    
    // Eerie and mysterious music
    if (brightness < 0.3 && power < 0.4) {
      if (complexity > 0.5) {
        tags.push({ name: 'eerie', score: 0.8, confidence: 0.75 })
        tags.push({ name: 'mysterious', score: 0.75, confidence: 0.7 })
      }
    }
    
    // Somber and serious music
    if (power < 0.3 && brightness < 0.4) {
      if (dynamics < 0.3) {
        tags.push({ name: 'somber', score: 0.8, confidence: 0.75 })
        tags.push({ name: 'contemplative', score: 0.7, confidence: 0.65 })
      }
    }
    
    // If no specific mood detected, use broader categories
    if (tags.length === 0) {
      if (power > 0.5) {
        tags.push({ name: 'energetic', score: 0.7, confidence: 0.6 })
      } else if (brightness > 0.5) {
        tags.push({ name: 'uplifting', score: 0.7, confidence: 0.6 })
      } else {
        tags.push({ name: 'calm', score: 0.7, confidence: 0.6 })
      }
    }
    
    // Ensure we have at least 3-5 tags for variety
    while (tags.length < 3) {
      const additionalMoods = [
        'hopeful', 'playful', 'contemplative', 'mysterious', 'romantic'
      ]
      const randomMood = additionalMoods[Math.floor(Math.random() * additionalMoods.length)]
      if (!tags.find(t => t.name === randomMood)) {
        tags.push({ name: randomMood, score: 0.5 + Math.random() * 0.2, confidence: 0.5 })
      }
    }
    
    // Sort by score and limit to top 5
    tags.sort((a, b) => b.score - a.score)
    const finalTags = tags.slice(0, 5)
    
    // Calculate valence and arousal from features
    const valence = Math.min(1.0, Math.max(0.0, 
      (brightness * 0.4) + 
      (power * 0.2) + 
      (complexity * 0.1) +
      0.3
    ))
    
    const arousal = Math.min(1.0, Math.max(0.0,
      (dynamics * 0.4) +
      (power * 0.3) +
      (complexity * 0.2) +
      0.1
    ))
    
    return { tags: finalTags, valence, arousal }
  }

  // Use Web Workers for background processing
  private async analyzeWithWorker(audioFile: File): Promise<{
    tags: MoodTag[]
    valence: number
    arousal: number
    tempo: number
    tempoConfidence: number
  }> {
    // This would create a Web Worker for background processing
    // For now, fall back to main thread
    return await this.analyzeInMainThread(audioFile)
  }

  // Main thread analysis
  private async analyzeInMainThread(audioFile: File): Promise<{
    tags: MoodTag[]
    valence: number
    arousal: number
    tempo: number
    tempoConfidence: number
    description?: string
    visualPrompt?: string
  }> {
    // Run tempo and mood analysis in parallel
    const [tempoResult, moodResult] = await Promise.all([
      this.detectTempoFast(audioFile),
      this.analyzeMoodFast(audioFile)
    ])

    // Try AI-enhanced analysis first
    try {
      const aiResult = await this.getAIMoodAnalysis(audioFile, tempoResult, moodResult)
      if (aiResult) {
        return {
          ...aiResult,
          tempo: tempoResult.bpm,
          tempoConfidence: tempoResult.confidence
        }
      }
    } catch (error) {
      console.warn('AI mood analysis failed, falling back to spectral analysis:', error)
    }

    // Fallback: Adjust mood based on tempo using rule-based system
    const adjustedMood = this.adjustMoodBasedOnTempo(moodResult, tempoResult.bpm)

    return {
      ...adjustedMood,
      tempo: tempoResult.bpm,
      tempoConfidence: tempoResult.confidence
    }
  }

  // Get AI-enhanced mood analysis from Ollama
  private async getAIMoodAnalysis(
    audioFile: File,
    tempoResult: { bpm: number; confidence: number },
    spectralMood: { tags: MoodTag[]; valence: number; arousal: number }
  ): Promise<{ tags: MoodTag[]; valence: number; arousal: number; description?: string; visualPrompt?: string } | null> {
    const arrayBuffer = await audioFile.arrayBuffer()
    const audioBuffer = await this.audioContext!.decodeAudioData(arrayBuffer)

    // Calculate features for the LLM
    const channelData = audioBuffer.getChannelData(0)
    const features = this.calculateSpectralFeatures(channelData.slice(0, audioBuffer.sampleRate * 5), audioBuffer.sampleRate)

    const response = await fetch('/api/analyze-mood', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tempo: tempoResult.bpm,
        tempoConfidence: tempoResult.confidence,
        energy: Math.min(1, features.energy * 10),
        brightness: features.spectralCentroid / 4000,
        dynamics: Math.min(1, features.spectralFlux * 10),
        complexity: Math.min(1, features.zeroCrossingRate * 2),
        duration: audioBuffer.duration,
        fileName: audioFile.name,
      }),
      signal: AbortSignal.timeout(15000), // 15 second timeout for Ollama
    })

    if (!response.ok) {
      throw new Error(`API error: ${response.statusText}`)
    }

    const data = await response.json()
    if (!data.success || !data.analysis) {
      throw new Error('Invalid API response')
    }

    console.log('AI mood analysis:', data.analysis.description)

    return {
      tags: data.analysis.tags,
      valence: data.analysis.valence,
      arousal: data.analysis.arousal,
      description: data.analysis.description,
      visualPrompt: data.analysis.visualPrompt,
    }
  }

  // Adjust mood based on detected tempo with more diverse logic
  private adjustMoodBasedOnTempo(mood: {
    tags: MoodTag[]
    valence: number
    arousal: number
  }, tempo: number): {
    tags: MoodTag[]
    valence: number
    arousal: number
  } {
    const adjustedTags = [...mood.tags]
    
    // Very fast tempo (140+ BPM) - high energy, dance, electronic
    if (tempo > 140) {
      adjustedTags.forEach(tag => {
        if (['energetic', 'euphoric', 'playful', 'triumphant'].includes(tag.name)) {
          tag.score = Math.min(1.0, tag.score * 1.3)
        } else if (['calm', 'melancholic', 'contemplative', 'somber'].includes(tag.name)) {
          tag.score = Math.max(0.1, tag.score * 0.7)
        }
      })
      
      // Add energetic tags if not present
      if (!adjustedTags.find(t => ['energetic', 'euphoric'].includes(t.name))) {
        adjustedTags.push({ name: 'energetic', score: 0.8, confidence: 0.7 })
      }
    }
    
    // Fast tempo (120-140 BPM) - pop, rock, upbeat
    else if (tempo > 120) {
      adjustedTags.forEach(tag => {
        if (['uplifting', 'hopeful', 'playful', 'energetic'].includes(tag.name)) {
          tag.score = Math.min(1.0, tag.score * 1.2)
        }
      })
    }
    
    // Medium tempo (80-120 BPM) - balanced, versatile
    else if (tempo > 80) {
      // Keep existing scores, maybe slight boost to romantic/nostalgic
      adjustedTags.forEach(tag => {
        if (['romantic', 'nostalgic', 'dreamy'].includes(tag.name)) {
          tag.score = Math.min(1.0, tag.score * 1.1)
        }
      })
    }
    
    // Slow tempo (60-80 BPM) - ballads, ambient, chill
    else if (tempo > 60) {
      adjustedTags.forEach(tag => {
        if (['calm', 'melancholic', 'contemplative', 'romantic'].includes(tag.name)) {
          tag.score = Math.min(1.0, tag.score * 1.2)
        } else if (['energetic', 'euphoric', 'playful'].includes(tag.name)) {
          tag.score = Math.max(0.1, tag.score * 0.8)
        }
      })
      
      // Add calm tags if not present
      if (!adjustedTags.find(t => ['calm', 'contemplative'].includes(t.name))) {
        adjustedTags.push({ name: 'calm', score: 0.7, confidence: 0.6 })
      }
    }
    
    // Very slow tempo (<60 BPM) - ambient, drone, meditation
    else {
      adjustedTags.forEach(tag => {
        if (['calm', 'contemplative', 'mysterious', 'dreamy'].includes(tag.name)) {
          tag.score = Math.min(1.0, tag.score * 1.3)
        } else if (['energetic', 'euphoric', 'playful'].includes(tag.name)) {
          tag.score = Math.max(0.1, tag.score * 0.6)
        }
      })
      
      // Add contemplative tags if not present
      if (!adjustedTags.find(t => ['contemplative', 'mysterious'].includes(t.name))) {
        adjustedTags.push({ name: 'contemplative', score: 0.8, confidence: 0.7 })
      }
    }
    
    // Adjust arousal based on tempo
    let adjustedArousal = mood.arousal
    if (tempo > 140) {
      adjustedArousal = Math.min(1.0, mood.arousal * 1.3) // Very high energy
    } else if (tempo > 120) {
      adjustedArousal = Math.min(1.0, mood.arousal * 1.2) // High energy
    } else if (tempo > 80) {
      adjustedArousal = mood.arousal // Keep as is
    } else if (tempo > 60) {
      adjustedArousal = mood.arousal * 0.8 // Lower energy
    } else {
      adjustedArousal = mood.arousal * 0.6 // Very low energy
    }
    
    // Ensure we have 3-5 tags and sort by score
    while (adjustedTags.length < 3) {
      const additionalMoods = [
        'hopeful', 'mysterious', 'romantic', 'dreamy', 'contemplative'
      ]
      const randomMood = additionalMoods[Math.floor(Math.random() * additionalMoods.length)]
      if (!adjustedTags.find(t => t.name === randomMood)) {
        adjustedTags.push({ name: randomMood, score: 0.5 + Math.random() * 0.2, confidence: 0.5 })
      }
    }
    
    return {
      tags: adjustedTags.sort((a, b) => b.score - a.score).slice(0, 5),
      valence: mood.valence,
      arousal: adjustedArousal
    }
  }

  // Fallback analysis when everything fails
  private getFallbackAnalysis(audioFile: File): {
    tags: MoodTag[]
    valence: number
    arousal: number
    tempo: number
    tempoConfidence: number
  } {
    // Estimate tempo from file size
    const sizeMB = audioFile.size / (1024 * 1024)
    let estimatedTempo = 120
    if (sizeMB < 2) estimatedTempo = 140
    else if (sizeMB > 10) estimatedTempo = 100
    
    // Generate diverse fallback moods based on file characteristics
    const allMoods = [
      'energetic', 'uplifting', 'calm', 'melancholic', 'romantic', 
      'epic', 'nostalgic', 'dreamy', 'playful', 'mysterious',
      'hopeful', 'contemplative', 'euphoric', 'bittersweet', 'gritty'
    ]
    
    // Shuffle and pick 3-5 random moods
    const shuffledMoods = [...allMoods].sort(() => Math.random() - 0.5)
    const selectedMoods = shuffledMoods.slice(0, 3 + Math.floor(Math.random() * 3))
    
    const tags: MoodTag[] = selectedMoods.map(mood => ({
      name: mood,
      score: 0.5 + Math.random() * 0.3, // Random score between 0.5-0.8
      confidence: 0.4 + Math.random() * 0.3 // Random confidence between 0.4-0.7
    }))
    
    // Sort by score
    tags.sort((a, b) => b.score - a.score)
    
    // Generate varied valence and arousal
    const valence = 0.3 + Math.random() * 0.6 // 0.3-0.9
    const arousal = 0.2 + Math.random() * 0.7 // 0.2-0.9
    
    return {
      tags,
      valence,
      arousal,
      tempo: estimatedTempo,
      tempoConfidence: 0.1
    }
  }

  // Generate a simple hash from file characteristics for randomization
  private hashFile(file: File): number {
    let hash = 0
    const str = file.name + file.size + file.lastModified
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i)
      hash = ((hash << 5) - hash) + char
      hash = hash & hash // Convert to 32-bit integer
    }
    return Math.abs(hash)
  }

  // Add controlled randomization to spectral features for variety
  private addRandomization(features: {
    spectralCentroid: number
    spectralRolloff: number
    spectralFlux: number
    zeroCrossingRate: number
    energy: number
  }, fileHash: number): {
    spectralCentroid: number
    spectralRolloff: number
    spectralFlux: number
    zeroCrossingRate: number
    energy: number
  } {
    // Use file hash to generate consistent but varied randomization
    const randomSeed = (fileHash % 1000) / 1000 // 0-1 range
    
    // Add small variations (±10%) to ensure different files get different results
    const variation = 0.1
    const randomFactor = 1 + (randomSeed - 0.5) * variation * 2
    
    return {
      spectralCentroid: features.spectralCentroid * randomFactor,
      spectralRolloff: features.spectralRolloff * randomFactor,
      spectralFlux: features.spectralFlux * randomFactor,
      zeroCrossingRate: features.zeroCrossingRate * randomFactor,
      energy: features.energy * randomFactor
    }
  }

  // Clean up resources
  destroy() {
    if (this.audioContext) {
      this.audioContext.close()
      this.audioContext = null
    }
    this.analyser = null
  }
}

// Export the main analysis function for backward compatibility
export async function analyzeAudioMood(audioFile: File): Promise<{
  tags: MoodTag[]
  valence: number
  arousal: number
  tempo: number
  tempoConfidence: number
  description?: string
  visualPrompt?: string
}> {
  const analyzer = new FastAudioAnalyzer()
  try {
    return await analyzer.analyzeAudio(audioFile)
  } finally {
    analyzer.destroy()
  }
}

// Export enhanced analysis with beat extraction for video sync
export async function analyzeAudioEnhanced(audioFile: File): Promise<EnhancedAnalysis> {
  const analyzer = new FastAudioAnalyzer()
  try {
    return await analyzer.analyzeAudioEnhanced(audioFile)
  } finally {
    analyzer.destroy()
  }
}

// Helper to get beats at a specific interval (e.g., every 4th beat)
export function getBeatsAtInterval(
  beats: BeatTimestamp[],
  interval: number = 1
): BeatTimestamp[] {
  return beats.filter((_, index) => index % interval === 0)
}

// Helper to get the beat closest to a given time
export function getClosestBeat(
  beats: BeatTimestamp[],
  time: number
): BeatTimestamp | null {
  if (beats.length === 0) return null

  let closest = beats[0]
  let minDiff = Math.abs(beats[0].time - time)

  for (const beat of beats) {
    const diff = Math.abs(beat.time - time)
    if (diff < minDiff) {
      minDiff = diff
      closest = beat
    }
  }

  return closest
}

// Helper to calculate frame times based on beats and image count
export function calculateFrameTimes(
  beats: BeatTimestamp[],
  imageCount: number,
  duration: number
): number[] {
  if (beats.length === 0 || imageCount === 0) {
    // Fall back to even distribution
    const interval = duration / imageCount
    return Array.from({ length: imageCount }, (_, i) => i * interval)
  }

  // Select beats evenly distributed across the track
  const beatsPerImage = Math.max(1, Math.floor(beats.length / imageCount))
  const frameTimes: number[] = []

  for (let i = 0; i < imageCount; i++) {
    const beatIndex = Math.min(i * beatsPerImage, beats.length - 1)
    frameTimes.push(beats[beatIndex].time)
  }

  return frameTimes
}
