'use client'

import { useRef, useState, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import { Play, Pause, Volume2, VolumeX, RotateCcw, Music, AlertCircle } from 'lucide-react'
import { useAudioStore } from '@/stores/audioStore'
import { useThemeStore } from '@/stores/themeStore'
import AdvancedAudioVisualizer from './AdvancedAudioVisualizer'
import toast from 'react-hot-toast'

export default function AudioPlayer() {
  const { audioFile } = useAudioStore()
  const { isDark } = useThemeStore()
  const audioRef = useRef<HTMLAudioElement>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [volume, setVolume] = useState(1)
  const [isMuted, setIsMuted] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Reset state when audio file changes
  useEffect(() => {
    if (audioFile) {
      setIsPlaying(false)
      setCurrentTime(0)
      setDuration(0)
      setError(null)
      setIsLoading(true)
    }
  }, [audioFile])

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return

    const handleLoadedMetadata = () => {
      setDuration(audio.duration || 0)
      setIsLoading(false)
      setError(null)
    }
    
    const handleTimeUpdate = () => {
      setCurrentTime(audio.currentTime || 0)
    }
    
    const handleEnded = () => {
      setIsPlaying(false)
      setCurrentTime(0)
    }

    const handlePlay = () => {
      setIsPlaying(true)
      setError(null)
    }

    const handlePause = () => {
      setIsPlaying(false)
    }

    const handleError = (e: Event) => {
      console.error('Audio error:', e)
      setError('Failed to load audio file')
      setIsPlaying(false)
      setIsLoading(false)
      toast.error('Failed to load audio file')
    }

    const handleCanPlay = () => {
      setIsLoading(false)
      setError(null)
    }

    // Add event listeners
    audio.addEventListener('loadedmetadata', handleLoadedMetadata)
    audio.addEventListener('timeupdate', handleTimeUpdate)
    audio.addEventListener('ended', handleEnded)
    audio.addEventListener('play', handlePlay)
    audio.addEventListener('pause', handlePause)
    audio.addEventListener('error', handleError)
    audio.addEventListener('canplay', handleCanPlay)

    // Cleanup
    return () => {
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata)
      audio.removeEventListener('timeupdate', handleTimeUpdate)
      audio.removeEventListener('ended', handleEnded)
      audio.removeEventListener('play', handlePlay)
      audio.removeEventListener('pause', handlePause)
      audio.removeEventListener('error', handleError)
      audio.removeEventListener('canplay', handleCanPlay)
    }
  }, [])

  const togglePlay = useCallback(async () => {
    const audio = audioRef.current
    if (!audio) return

    try {
      if (isPlaying) {
        audio.pause()
      } else {
        // Ensure audio is loaded before playing
        if (audio.readyState < 2) { // HAVE_CURRENT_DATA
          setIsLoading(true)
          await audio.load()
        }
        
        // Check if audio is actually ready to play
        if (audio.readyState < 2) {
          throw new Error('Audio not ready to play. Please wait for file to load.')
        }
        
        const playPromise = audio.play()
        if (playPromise !== undefined) {
          await playPromise
        }
      }
    } catch (error) {
      console.error('Playback error:', error)
      setError('Failed to play audio')
      setIsPlaying(false)
      setIsLoading(false)
      
      if (error instanceof Error) {
        if (error.name === 'NotAllowedError') {
          toast.error('Please interact with the page first to enable audio playback')
          setError('Please interact with the page first to enable audio playback')
        } else if (error.name === 'NotSupportedError') {
          toast.error('Audio format not supported by your browser')
          setError('Audio format not supported by your browser')
        } else if (error.name === 'NetworkError') {
          toast.error('Network error loading audio file')
          setError('Network error loading audio file')
        } else {
          toast.error(`Playback error: ${error.message}`)
          setError(`Playback error: ${error.message}`)
        }
      } else {
        toast.error('Failed to play audio')
        setError('Failed to play audio')
      }
    }
  }, [isPlaying])

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const time = parseFloat(e.target.value)
    if (audioRef.current) {
      audioRef.current.currentTime = time
      setCurrentTime(time)
    }
  }

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newVolume = parseFloat(e.target.value)
    setVolume(newVolume)
    if (audioRef.current) {
      audioRef.current.volume = newVolume
    }
    if (newVolume === 0) {
      setIsMuted(true)
    } else if (isMuted) {
      setIsMuted(false)
    }
  }

  const toggleMute = () => {
    if (audioRef.current) {
      if (isMuted) {
        audioRef.current.volume = volume
        setIsMuted(false)
      } else {
        audioRef.current.volume = 0
        setIsMuted(true)
      }
    }
  }

  const reset = () => {
    if (audioRef.current) {
      audioRef.current.currentTime = 0
      setCurrentTime(0)
      setIsPlaying(false)
    }
  }

  const formatTime = (time: number) => {
    const minutes = Math.floor(time / 60)
    const seconds = Math.floor(time % 60)
    return `${minutes}:${seconds.toString().padStart(2, '0')}`
  }

  if (!audioFile) return null

  return (
    <div className="space-y-4">
      {/* Audio file info */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 bg-gradient-to-br from-primary-500 to-secondary-500 rounded-lg flex items-center justify-center">
            <Music className="w-6 h-6 text-white" />
          </div>
          <div>
            <h3 className="font-medium text-gray-900 dark:text-gray-100">{audioFile.name}</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Duration: {formatTime(audioFile.duration)}
            </p>
          </div>
        </div>
      </div>

      {/* Error display */}
      {error && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
          <div className="flex items-center space-x-2 text-red-700 dark:text-red-300">
            <AlertCircle className="w-5 h-5" />
            <span className="font-medium">Audio Error</span>
          </div>
          <p className="text-red-600 dark:text-red-400 text-sm mt-1">{error}</p>
        </div>
      )}

      {/* Audio element */}
      <audio 
        ref={audioRef} 
        src={audioFile.url} 
        preload="metadata"
        onError={(e) => console.error('Audio element error:', e)}
      />

      {/* Player controls */}
      <div className="space-y-4">
        {/* Progress bar */}
        <div className="space-y-2">
          <div className="flex justify-between text-sm text-gray-500 dark:text-gray-400">
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(duration)}</span>
          </div>
          <input
            type="range"
            min="0"
            max={duration || 0}
            value={currentTime}
            onChange={handleSeek}
            className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-lg appearance-none cursor-pointer slider"
            style={{
              background: `linear-gradient(to right, #3b82f6 0%, #3b82f6 ${(currentTime / duration) * 100}%, ${isDark ? '#374151' : '#e5e7eb'} ${(currentTime / duration) * 100}%, ${isDark ? '#374151' : '#e5e7eb'} 100%)`
            }}
          />
        </div>

        {/* Control buttons */}
        <div className="flex items-center justify-center space-x-4">
          <button
            onClick={reset}
            className="p-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 transition-colors"
            title="Reset to beginning"
          >
            <RotateCcw className="w-5 h-5" />
          </button>
          
          <motion.button
            onClick={togglePlay}
            disabled={isLoading}
            whileHover={{ scale: isLoading ? 1 : 1.05 }}
            whileTap={{ scale: isLoading ? 1 : 0.95 }}
            className={`w-16 h-16 rounded-full flex items-center justify-center text-white shadow-lg transition-all ${
              isLoading 
                ? 'bg-gray-400 cursor-not-allowed' 
                : 'bg-gradient-to-br from-primary-500 to-secondary-500 hover:shadow-xl'
            }`}
          >
            {isLoading ? (
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
              >
                <RotateCcw className="w-8 h-8" />
              </motion.div>
            ) : isPlaying ? (
              <Pause className="w-8 h-8" />
            ) : (
              <Play className="w-8 h-8 ml-1" />
            )}
          </motion.button>
        </div>

        {/* Volume control */}
        <div className="flex items-center justify-center space-x-3">
          <button
            onClick={toggleMute}
            className="p-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 transition-colors"
            title={isMuted ? 'Unmute' : 'Mute'}
          >
            {isMuted ? (
              <VolumeX className="w-5 h-5" />
            ) : (
              <Volume2 className="w-5 h-5" />
            )}
          </button>
          
          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={isMuted ? 0 : volume}
            onChange={handleVolumeChange}
            className="w-24 h-2 bg-gray-200 dark:bg-gray-700 rounded-lg appearance-none cursor-pointer slider"
            style={{
              background: `linear-gradient(to right, #3b82f6 0%, #3b82f6 ${(isMuted ? 0 : volume) * 100}%, ${isDark ? '#374151' : '#e5e7eb'} ${(isMuted ? 0 : volume) * 100}%, ${isDark ? '#374151' : '#e5e7eb'} 100%)`
            }}
          />
        </div>
      </div>

      {/* Debug info */}
      <div className="text-xs text-gray-500 dark:text-gray-400 space-y-1">
        <div>Audio State: {isPlaying ? 'Playing' : 'Paused'}</div>
        <div>Loading: {isLoading ? 'Yes' : 'No'}</div>
        <div>Ready State: {audioRef.current?.readyState || 'Unknown'}</div>
        <div>Network State: {audioRef.current?.networkState || 'Unknown'}</div>
      </div>

      {/* Audio Visualizer */}
      <div className="mt-8">
        <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-4 text-center">
          3D Audio Visualizer
        </h3>
        <div className="text-center text-sm text-gray-600 dark:text-gray-400 mb-4">
          Visualizer Section Loaded - Audio Element: {audioRef.current ? '✅' : '❌'} | Is Playing: {isPlaying ? '✅' : '❌'}
        </div>
        <div className="flex justify-center">
          <AdvancedAudioVisualizer
            audioElement={audioRef.current}
            isPlaying={isPlaying}
            width={typeof window !== 'undefined' && window.innerWidth < 768 ? 350 : 500}
            height={typeof window !== 'undefined' && window.innerWidth < 768 ? 250 : 400}
          />
        </div>
      </div>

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
