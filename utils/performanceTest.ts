// Performance testing utility for audio analysis methods
import { analyzeAudioMood } from './audioAnalysis'
import { FastAudioAnalyzer } from './fastAudioAnalysis'

export class AudioAnalysisPerformanceTester {
  private results: Map<string, number[]> = new Map()

  // Test the old vs new analysis methods
  async compareMethods(audioFile: File, iterations: number = 3): Promise<{
    oldMethod: PerformanceResult
    newMethod: PerformanceResult
    improvement: number
  }> {
    console.log(`Testing audio analysis performance with ${iterations} iterations...`)
    
    // Test old method (if still available)
    const oldMethodTimes: number[] = []
    try {
      for (let i = 0; i < iterations; i++) {
        const startTime = performance.now()
        await analyzeAudioMood(audioFile)
        const endTime = performance.now()
        oldMethodTimes.push(endTime - startTime)
        console.log(`Old method iteration ${i + 1}: ${(endTime - startTime).toFixed(2)}ms`)
      }
    } catch (error) {
      console.warn('Old method not available for testing:', error)
    }
    
    // Test new method
    const newMethodTimes: number[] = []
    for (let i = 0; i < iterations; i++) {
      const startTime = performance.now()
      const analyzer = new FastAudioAnalyzer()
      try {
        await analyzer.analyzeAudio(audioFile)
      } finally {
        analyzer.destroy()
      }
      const endTime = performance.now()
      newMethodTimes.push(endTime - startTime)
      console.log(`New method iteration ${i + 1}: ${(endTime - startTime).toFixed(2)}ms`)
    }
    
    // Calculate statistics
    const oldMethod = this.calculateStats(oldMethodTimes)
    const newMethod = this.calculateStats(newMethodTimes)
    
    // Calculate improvement percentage
    const improvement = oldMethodTimes.length > 0 
      ? ((oldMethod.average - newMethod.average) / oldMethod.average) * 100
      : 0
    
    const result = {
      oldMethod,
      newMethod,
      improvement
    }
    
    // Log results
    this.logResults(result)
    
    return result
  }

  // Calculate statistical measures
  private calculateStats(times: number[]): PerformanceResult {
    if (times.length === 0) {
      return { average: 0, min: 0, max: 0, median: 0, standardDeviation: 0 }
    }
    
    const sorted = [...times].sort((a, b) => a - b)
    const average = times.reduce((sum, time) => sum + time, 0) / times.length
    const min = sorted[0]
    const max = sorted[sorted.length - 1]
    const median = sorted[Math.floor(sorted.length / 2)]
    
    // Calculate standard deviation
    const variance = times.reduce((sum, time) => sum + Math.pow(time - average, 2), 0) / times.length
    const standardDeviation = Math.sqrt(variance)
    
    return {
      average,
      min,
      max,
      median,
      standardDeviation
    }
  }

  // Log performance results
  private logResults(result: {
    oldMethod: PerformanceResult
    newMethod: PerformanceResult
    improvement: number
  }) {
    console.log('\n=== Audio Analysis Performance Results ===')
    
    if (result.oldMethod.average > 0) {
      console.log(`Old Method:`)
      console.log(`  Average: ${result.oldMethod.average.toFixed(2)}ms`)
      console.log(`  Min: ${result.oldMethod.min.toFixed(2)}ms`)
      console.log(`  Max: ${result.oldMethod.max.toFixed(2)}ms`)
      console.log(`  Median: ${result.oldMethod.median.toFixed(2)}ms`)
      console.log(`  Std Dev: ${result.oldMethod.standardDeviation.toFixed(2)}ms`)
    }
    
    console.log(`\nNew Method:`)
    console.log(`  Average: ${result.newMethod.average.toFixed(2)}ms`)
    console.log(`  Min: ${result.newMethod.min.toFixed(2)}ms`)
    console.log(`  Max: ${result.newMethod.max.toFixed(2)}ms`)
    console.log(`  Median: ${result.newMethod.median.toFixed(2)}ms`)
    console.log(`  Std Dev: ${result.newMethod.standardDeviation.toFixed(2)}ms`)
    
    if (result.improvement > 0) {
      console.log(`\n🚀 Performance Improvement: ${result.improvement.toFixed(1)}% faster!`)
    } else if (result.improvement < 0) {
      console.log(`\n⚠️  Performance Regression: ${Math.abs(result.improvement).toFixed(1)}% slower`)
    } else {
      console.log(`\n➡️  No performance change`)
    }
    
    console.log('==========================================\n')
  }

  // Test with different file sizes
  async testWithDifferentSizes(audioFiles: File[]): Promise<void> {
    console.log('Testing performance with different file sizes...')
    
    for (const file of audioFiles) {
      const sizeMB = (file.size / (1024 * 1024)).toFixed(2)
      console.log(`\nTesting file: ${file.name} (${sizeMB}MB)`)
      
      try {
        await this.compareMethods(file, 2) // Fewer iterations for multiple files
      } catch (error) {
        console.error(`Error testing file ${file.name}:`, error)
      }
    }
  }

  // Generate performance report
  generateReport(): string {
    let report = '# Audio Analysis Performance Report\n\n'
    
    this.results.forEach((times, method) => {
      const stats = this.calculateStats(times)
      report += `## ${method}\n`
      report += `- Average: ${stats.average.toFixed(2)}ms\n`
      report += `- Min: ${stats.min.toFixed(2)}ms\n`
      report += `- Max: ${stats.max.toFixed(2)}ms\n`
      report += `- Median: ${stats.median.toFixed(2)}ms\n`
      report += `- Standard Deviation: ${stats.standardDeviation.toFixed(2)}ms\n\n`
    })
    
    return report
  }
}

// Performance result interface
interface PerformanceResult {
  average: number
  min: number
  max: number
  median: number
  standardDeviation: number
}

// Export the tester class
export default AudioAnalysisPerformanceTester



