'use client'

import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Play, Pause, Square, Download, Settings, RefreshCw, Image as ImageIcon } from 'lucide-react'
import { useAudioStore } from '@/stores/audioStore'
import { generateSlideshowFrame, downloadImage, cleanupImageUrl } from '@/utils/imageGeneration'
import { generatePromptFromMood } from '@/utils/audioAnalysis'
import toast from 'react-hot-toast'

interface SlideshowFrame {
  id: string
  image: any
  prompt: string
  timestamp: number
  moodTags: any[]
}

export default function SlideshowGenerator() {
  const { 
    moodTags, 
    generationSettings,
    audioFile,
    isAnalyzing 
  } = useAudioStore()
  
  const [isRunning, setIsRunning] = useState(false)
  const [frames, setFrames] = useState<SlideshowFrame[]>([])
  const [currentFrameIndex, setCurrentFrameIndex] = useState(0)
  const [isGenerating, setIsGenerating] = useState(false)
  const [generationInterval, setGenerationInterval] = useState(4000) // 4 seconds default
  const [moodChangeThreshold, setMoodChangeThreshold] = useState(0.3) // 30% mood change threshold
  const [lastMoodSignature, setLastMoodSignature] = useState<string>('')
  
  const intervalRef = useRef<NodeJS.Timeout | null>(null)
  const lastMoodRef = useRef<any[]>([])

  // Calculate mood signature for change detection
  const calculateMoodSignature = (tags: any[]): string => {
    return tags
      .slice(0, 3) // Top 3 moods
      .map(tag => `${tag.name}:${Math.round(tag.score * 100)}`)
      .join('|')
  }

  // Check if mood has changed significantly
  const hasMoodChanged = (currentTags: any[]): boolean => {
    if (lastMoodRef.current.length === 0) return true
    
    const currentSignature = calculateMoodSignature(currentTags)
    const lastSignature = calculateMoodSignature(lastMoodRef.current)
    
    // Calculate mood change percentage
    let totalChange = 0
    currentTags.forEach((currentTag, index) => {
      const lastTag = lastMoodRef.current[index]
      if (lastTag) {
        totalChange += Math.abs(currentTag.score - lastTag.score)
      } else {
        totalChange += currentTag.score
      }
    })
    
    const averageChange = totalChange / Math.max(currentTags.length, lastMoodRef.current.length)
    return averageChange > moodChangeThreshold || currentSignature !== lastSignature
  }

  // Generate a new frame
  const generateFrame = async () => {
    if (moodTags.length === 0 || isGenerating) return
    
    setIsGenerating(true)
    
    try {
      const prompt = generatePromptFromMood(
        moodTags, 
        generationSettings.intensity, 
        generationSettings.aspectRatio
      )
      
      const image = await generateSlideshowFrame(
        prompt,
        generationSettings.aspectRatio,
        frames.length > 0 ? frames[frames.length - 1].image?.seed : null,
        generationSettings.stylePack,
        generationSettings.intensity,
        generationSettings.coherence
      )
      
      const newFrame: SlideshowFrame = {
        id: `frame_${Date.now()}`,
        image,
        prompt,
        timestamp: Date.now(),
        moodTags: [...moodTags]
      }
      
      setFrames(prev => [...prev, newFrame])
      setCurrentFrameIndex(prev => prev + 1)
      
      // Update last mood reference
      lastMoodRef.current = [...moodTags]
      setLastMoodSignature(calculateMoodSignature(moodTags))
      
      toast.success('New frame generated!')
      
    } catch (error) {
      console.error('Failed to generate frame:', error)
      toast.error('Failed to generate frame. Please try again.')
    } finally {
      setIsGenerating(false)
    }
  }

  // Start slideshow
  const startSlideshow = () => {
    if (moodTags.length === 0) {
      toast.error('Please wait for mood analysis to complete')
      return
    }
    
    setIsRunning(true)
    
    // Generate first frame immediately
    generateFrame()
    
    // Set up interval for continuous generation
    intervalRef.current = setInterval(() => {
      if (hasMoodChanged(moodTags)) {
        generateFrame()
      }
    }, generationInterval)
  }

  // Stop slideshow
  const stopSlideshow = () => {
    setIsRunning(false)
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }
  }

  // Clear all frames
  const clearFrames = () => {
    // Clean up image URLs to prevent memory leaks
    frames.forEach(frame => {
      if (frame.image?.url) {
        cleanupImageUrl(frame.image.url)
      }
    })
    
    setFrames([])
    setCurrentFrameIndex(0)
    setLastMoodSignature('')
    lastMoodRef.current = []
  }

  // Download all frames
  const downloadAllFrames = () => {
    frames.forEach(frame => {
      if (frame.image) {
        downloadImage(frame.image)
      }
    })
    toast.success(`Downloaded ${frames.length} frames`)
  }

  // Auto-start when mood changes significantly
  useEffect(() => {
    if (isRunning && moodTags.length > 0 && hasMoodChanged(moodTags)) {
      // Debounce rapid mood changes
      const timeoutId = setTimeout(() => {
        generateFrame()
      }, 1000)
      
      return () => clearTimeout(timeoutId)
    }
  }, [moodTags, isRunning])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
      // Clean up image URLs
      frames.forEach(frame => {
        if (frame.image?.url) {
          cleanupImageUrl(frame.image.url)
        }
      })
    }
  }, [])

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Live Slideshow Generator</h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Generates images in real-time based on mood changes
          </p>
        </div>
        
        <div className="flex items-center space-x-2">
          <button
            onClick={isRunning ? stopSlideshow : startSlideshow}
            disabled={isAnalyzing || moodTags.length === 0}
            className={`px-4 py-2 rounded-lg font-medium transition-colors flex items-center space-x-2 ${
              isRunning
                ? 'bg-red-600 hover:bg-red-700 text-white'
                : 'bg-green-600 hover:bg-green-700 text-white'
            } disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            {isRunning ? (
              <>
                <Square className="w-4 h-4" />
                <span>Stop</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4" />
                <span>Start</span>
              </>
            )}
          </button>
          
          <button
            onClick={clearFrames}
            disabled={frames.length === 0}
            className="px-3 py-2 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-lg transition-colors disabled:opacity-50"
          >
            Clear
          </button>
        </div>
      </div>

      {/* Settings Panel */}
      <div className="bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Generation Interval */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Generation Interval: {generationInterval / 1000}s
            </label>
            <input
              type="range"
              min="2000"
              max="10000"
              step="1000"
              value={generationInterval}
              onChange={(e) => setGenerationInterval(parseInt(e.target.value))}
              className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-lg appearance-none cursor-pointer slider"
            />
            <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400 mt-1">
              <span>2s</span>
              <span>10s</span>
            </div>
          </div>

          {/* Mood Change Threshold */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Mood Change Threshold: {Math.round(moodChangeThreshold * 100)}%
            </label>
            <input
              type="range"
              min="0.1"
              max="0.8"
              step="0.1"
              value={moodChangeThreshold}
              onChange={(e) => setMoodChangeThreshold(parseFloat(e.target.value))}
              className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-lg appearance-none cursor-pointer slider"
            />
            <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400 mt-1">
              <span>10%</span>
              <span>80%</span>
            </div>
          </div>

          {/* Status */}
          <div className="flex items-center space-x-3">
            <div className={`w-3 h-3 rounded-full ${
              isRunning ? 'bg-green-500' : 'bg-gray-400'
            }`} />
            <div>
              <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
                {isRunning ? 'Running' : 'Stopped'}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {frames.length} frames generated
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Current Mood Status */}
      {moodTags.length > 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-medium text-blue-800 mb-2">Current Mood Analysis</h4>
              <div className="flex flex-wrap gap-2">
                {moodTags.slice(0, 3).map((tag, index) => (
                  <span
                    key={tag.name}
                    className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full"
                  >
                    {tag.name}: {Math.round(tag.score * 100)}%
                  </span>
                ))}
              </div>
            </div>
            
            <div className="text-right">
              <p className="text-sm text-blue-700">
                Mood Signature: {lastMoodSignature || 'None'}
              </p>
              <p className="text-xs text-blue-600">
                {hasMoodChanged(moodTags) ? 'Mood changed' : 'Mood stable'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Generation Status */}
      {isGenerating && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <div className="flex items-center space-x-3">
            <RefreshCw className="w-5 h-5 text-yellow-600 animate-spin" />
            <div>
              <p className="font-medium text-yellow-800">Generating New Frame</p>
              <p className="text-sm text-yellow-700">
                Creating image based on current mood...
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Frames Grid */}
      {frames.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h4 className="font-medium text-gray-900">
              Generated Frames ({frames.length})
            </h4>
            <button
              onClick={downloadAllFrames}
              className="flex items-center space-x-2 px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>Download All</span>
            </button>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <AnimatePresence>
              {frames.map((frame, index) => (
                <motion.div
                  key={frame.id}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  className="bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm hover:shadow-md transition-shadow"
                >
                  {/* Image */}
                  <div className="aspect-square bg-gray-100 relative">
                    {frame.image?.url ? (
                      <img
                        src={frame.image.url}
                        alt={frame.prompt}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <ImageIcon className="w-12 h-12 text-gray-400" />
                      </div>
                    )}
                    
                    {/* Frame number */}
                    <div className="absolute top-2 left-2 bg-black bg-opacity-50 text-white text-xs px-2 py-1 rounded">
                      #{index + 1}
                    </div>
                  </div>
                  
                  {/* Frame info */}
                  <div className="p-3">
                    <p className="text-sm text-gray-700 line-clamp-2 mb-2">
                      {frame.prompt}
                    </p>
                    <div className="flex items-center justify-between text-xs text-gray-500">
                      <span>
                        {new Date(frame.timestamp).toLocaleTimeString()}
                      </span>
                      <button
                        onClick={() => frame.image && downloadImage(frame.image)}
                        className="text-blue-600 hover:text-blue-800"
                      >
                        Download
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </div>
      )}

      {/* Empty State */}
      {frames.length === 0 && !isGenerating && (
        <div className="text-center py-12">
          <ImageIcon className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            No frames generated yet
          </h3>
          <p className="text-gray-600 mb-4">
            Start the slideshow to begin generating images based on mood changes
          </p>
          <button
            onClick={startSlideshow}
            disabled={isAnalyzing || moodTags.length === 0}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors disabled:opacity-50"
          >
            Start Slideshow
          </button>
        </div>
      )}

      {/* Custom slider styles */}
      <style jsx>{`
        .slider::-webkit-slider-thumb {
          appearance: none;
          height: 16px;
          width: 16px;
          border-radius: 50%;
          background: #3b82f6;
          cursor: pointer;
          box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
        }
        
        .slider::-moz-range-thumb {
          height: 16px;
          width: 16px;
          border-radius: 50%;
          background: #3b82f6;
          cursor: pointer;
          border: none;
          box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
        }
      `}</style>
    </div>
  )
}
