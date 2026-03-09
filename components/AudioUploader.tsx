'use client'

import { useCallback, useState } from 'react'
import { useDropzone } from 'react-dropzone'
import { motion } from 'framer-motion'
import { Upload, Music, AlertCircle, CheckCircle } from 'lucide-react'
import { useAudioStore } from '@/stores/audioStore'
import { validateAudioFile, getAudioDuration } from '@/utils/audioAnalysis'
import { analyzeAudioMood } from '@/utils/audioAnalysis'
import toast from 'react-hot-toast'

export default function AudioUploader() {
  const [isProcessing, setIsProcessing] = useState(false)
  const [processingStep, setProcessingStep] = useState<string>('')
  const [abortController, setAbortController] = useState<AbortController | null>(null)
  const { setAudioFile, setAnalyzing, setAudioAnalysis } = useAudioStore()

  const cancelProcessing = () => {
    if (abortController) {
      abortController.abort()
      setIsProcessing(false)
      setProcessingStep('')
      setAnalyzing(false)
      toast.error('Audio processing cancelled')
    }
  }

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    if (acceptedFiles.length === 0) return
    
    const file = acceptedFiles[0]
    const validation = validateAudioFile(file)
    
    if (!validation.valid) {
      toast.error(validation.error || 'Invalid file')
      return
    }

    setIsProcessing(true)
    
    try {
      // Get audio duration with timeout
      setProcessingStep('Detecting audio duration...')
      const durationPromise = getAudioDuration(file)
      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error('Audio duration detection timed out')), 5000)
      })
      
      const duration = await Promise.race([durationPromise, timeoutPromise])
      
      // Validate that we got a valid duration
      if (!duration || isNaN(duration) || duration <= 0) {
        throw new Error('Could not determine audio duration')
      }
      
      // Upload to server for Remotion compatibility
      setProcessingStep('Uploading audio to server...')
      const formData = new FormData()
      formData.append('audio', file)

      const uploadResponse = await fetch('/api/upload-audio', {
        method: 'POST',
        body: formData,
      })

      if (!uploadResponse.ok) {
        const error = await uploadResponse.json()
        throw new Error(error.error || 'Failed to upload audio')
      }

      const { audioUrl: serverUrl } = await uploadResponse.json()

      // Create audio file object with both blob URL (for playback) and server URL (for Remotion)
      const audioFile = {
        file,
        name: file.name,
        duration,
        url: URL.createObjectURL(file),
        serverUrl, // Server URL for Remotion rendering
      }
      
      // Test if the audio can actually be loaded
      setProcessingStep('Testing audio compatibility...')
      const testAudio = new Audio()
      testAudio.preload = 'metadata'
      
      const testPromise = new Promise((resolve, reject) => {
        testAudio.onloadedmetadata = () => {
          if (testAudio.duration && !isNaN(testAudio.duration)) {
            resolve(true)
          } else {
            reject(new Error('Audio metadata could not be loaded'))
          }
        }
        testAudio.onerror = () => reject(new Error('Audio file could not be loaded'))
        testAudio.src = audioFile.url
      })
      
      // Race between test and timeout
      await Promise.race([
        testPromise,
        new Promise<never>((_, reject) => {
          setTimeout(() => reject(new Error('Audio loading test timed out')), 3000)
        })
      ])
      
      // Clean up test audio
      testAudio.src = ''
      
      // Set audio file in store
      setAudioFile(audioFile)
      
      // Start analysis with progress updates
      setAnalyzing(true)
      setProcessingStep('Analyzing mood and tempo...')
      toast.success('Audio uploaded! Analyzing mood...')
      
      // Analyze audio mood with timeout
      const analysisPromise = analyzeAudioMood(file)
      const analysisTimeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error('Mood analysis timed out')), 15000)
      })
      
      const analysis = await Promise.race([analysisPromise, analysisTimeoutPromise])
      setAudioAnalysis(analysis)
      setAnalyzing(false)
      setProcessingStep('')
      
      toast.success('Mood analysis complete!')
      
    } catch (error) {
      console.error('Error processing audio:', error)
      const errorMessage = error instanceof Error ? error.message : 'Error processing audio file'
      
      // Show specific error messages for timeouts
      if (errorMessage.includes('timed out')) {
        toast.error(`Processing timed out: ${errorMessage}`)
      } else {
        toast.error(errorMessage)
      }
      
      setAudioFile(null)
    } finally {
      setIsProcessing(false)
    }
  }, [setAudioFile, setAnalyzing, setAudioAnalysis])

  const { getRootProps, getInputProps, isDragActive, isDragReject } = useDropzone({
    onDrop,
    accept: {
      'audio/*': ['.mp3', '.wav', '.m4a', '.aac', '.ogg']
    },
    multiple: false,
    disabled: isProcessing
  })

  return (
    <div className="space-y-4">
      <div
        {...getRootProps()}
        className={`
          border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-all duration-200
          ${isDragActive && !isDragReject 
            ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20' 
            : isDragReject 
            ? 'border-red-500 bg-red-50 dark:bg-red-900/20' 
            : 'border-gray-300 dark:border-gray-600 hover:border-gray-400 dark:hover:border-gray-500 hover:bg-gray-50 dark:hover:bg-gray-800'
          }
          ${isProcessing ? 'opacity-50 cursor-not-allowed' : ''}
        `}
      >
        <input {...getInputProps()} />
        
        <div className="space-y-4">
          {isProcessing ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-2"
            >
              <div className="w-16 h-16 mx-auto bg-primary-100 dark:bg-primary-900/30 rounded-full flex items-center justify-center">
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                >
                  <Music className="w-8 h-8 text-primary-600" />
                </motion.div>
              </div>
              <p className="text-primary-600 font-medium">Processing audio...</p>
            </motion.div>
          ) : isDragActive ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-2"
            >
              <Upload className="w-16 h-16 mx-auto text-primary-500" />
              <p className="text-primary-600 font-medium">
                {isDragReject ? 'Invalid file type' : 'Drop your audio file here'}
              </p>
            </motion.div>
          ) : (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-2"
            >
              <Upload className="w-16 h-16 mx-auto text-gray-400 dark:text-gray-500" />
              <div className="space-y-2">
                <p className="text-lg font-medium text-gray-900 dark:text-gray-100">
                  Drop your audio file here
                </p>
                <p className="text-gray-500 dark:text-gray-400">
                  or click to browse
                </p>
                <p className="text-sm text-gray-400 dark:text-gray-500">
                  Supports MP3, WAV, M4A, AAC, OGG (max 50MB)
                </p>
              </div>
            </motion.div>
          )}
        </div>
      </div>

      {/* File info */}
      {isProcessing && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2 text-blue-700 dark:text-blue-300">
              <CheckCircle className="w-5 h-5" />
              <span className="font-medium">Audio uploaded successfully!</span>
            </div>
            <button
              onClick={cancelProcessing}
              className="px-3 py-1 text-sm bg-red-100 hover:bg-red-200 text-red-700 rounded-md transition-colors"
            >
              Cancel
            </button>
          </div>
          <p className="text-blue-600 dark:text-blue-400 text-sm mt-1">
            {processingStep || 'Processing audio file...'}
          </p>
          {processingStep && (
            <div className="mt-2 w-full bg-blue-200 dark:bg-blue-700 rounded-full h-2">
              <div className="bg-blue-600 h-2 rounded-full animate-pulse" style={{ width: '100%' }}></div>
            </div>
          )}
        </motion.div>
      )}

      {/* Error state */}
      {isDragReject && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4"
        >
          <div className="flex items-center space-x-2 text-red-700 dark:text-red-300">
            <AlertCircle className="w-5 h-5" />
            <span className="font-medium">Invalid file type</span>
          </div>
          <p className="text-red-600 dark:text-red-400 text-sm mt-1">
            Please upload a valid audio file (MP3, WAV, M4A, AAC, OGG)
          </p>
        </motion.div>
      )}
    </div>
  )
}
