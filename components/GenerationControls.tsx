'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Sparkles,
  Download,
  RefreshCw,
  Settings,
  AlertCircle,
  CheckCircle,
  Camera,
  ChevronDown,
  ChevronUp,
  Shuffle
} from 'lucide-react'
import { useAudioStore } from '@/stores/audioStore'
import { generateImage, generateStoryboard, downloadImage, checkImageGenerationStatus, CameraSettings } from '@/utils/imageGeneration'
import { generatePromptFromMood } from '@/utils/audioAnalysis'
import {
  CameraStyle,
  LensStyle,
  FilmStock,
  AVAILABLE_CAMERAS,
  AVAILABLE_LENSES,
  AVAILABLE_FILM_STOCKS,
  getSmartCameraSettings,
} from '@/utils/promptEnhancer'
import toast from 'react-hot-toast'

export default function GenerationControls() {
  const {
    moodTags,
    generationSettings,
    updateGenerationSettings,
    addGeneratedImage,
    setGenerating,
    valence,
    arousal,
    tempo,
  } = useAudioStore()

  const [generationMode, setGenerationMode] = useState<'single' | 'storyboard'>('single')
  const [isGenerating, setIsGenerating] = useState(false)
  const [apiStatus, setApiStatus] = useState<{
    available: boolean
    estimatedTime: number
    queueLength: number
    apiStatus: string
    provider?: string
  } | null>(null)
  const [generationProgress, setGenerationProgress] = useState<{
    completed: number
    total: number
    currentPrompt: string
  } | null>(null)

  // Advanced camera settings
  const [showAdvanced, setShowAdvanced] = useState(false)
  const [useSmartCamera, setUseSmartCamera] = useState(true)
  const [camera, setCamera] = useState<CameraStyle>('auto')
  const [lens, setLens] = useState<LensStyle>('auto')
  const [filmStock, setFilmStock] = useState<FilmStock>('none')

  // Check API status on component mount
  useEffect(() => {
    checkApiStatus()
  }, [])

  // Update smart camera settings when style changes
  useEffect(() => {
    if (useSmartCamera) {
      const smart = getSmartCameraSettings(generationSettings.stylePack)
      setCamera(smart.camera)
      setLens(smart.lens)
      setFilmStock(smart.filmStock)
    }
  }, [generationSettings.stylePack, useSmartCamera])

  const checkApiStatus = async () => {
    try {
      const status = await checkImageGenerationStatus()
      setApiStatus(status)

      if (!status.available) {
        toast.error(`Image generation unavailable: ${status.apiStatus}`)
      }
    } catch (error) {
      console.error('Failed to check API status:', error)
      setApiStatus({
        available: false,
        estimatedTime: 0,
        queueLength: 0,
        apiStatus: 'Status check failed'
      })
    }
  }

  const handleRandomizeCameraSettings = () => {
    const smart = getSmartCameraSettings(generationSettings.stylePack)
    setCamera(smart.camera)
    setLens(smart.lens)
    setFilmStock(smart.filmStock)
    toast.success('Camera settings randomized!')
  }

  const handleGenerate = async () => {
    if (moodTags.length === 0) {
      toast.error('Please wait for mood analysis to complete')
      return
    }

    if (apiStatus && !apiStatus.available) {
      toast.error('Image generation is currently unavailable. Please try again later.')
      return
    }

    setIsGenerating(true)
    setGenerating(true)
    setGenerationProgress(null)

    // Get camera settings (randomize if using smart mode)
    let finalCamera = camera
    let finalLens = lens
    let finalFilm = filmStock

    if (useSmartCamera) {
      const smart = getSmartCameraSettings(generationSettings.stylePack)
      finalCamera = smart.camera
      finalLens = smart.lens
      finalFilm = smart.filmStock
    }

    // Build mood context for enhanced prompts
    const moodContext = {
      valence: valence || 0.5,
      arousal: arousal || 0.5,
      tags: moodTags.map(t => t.name),
      tempo: tempo ?? undefined,
    }

    try {
      if (generationMode === 'single') {
        // Generate single image
        const prompt = generatePromptFromMood(
          moodTags,
          generationSettings.intensity,
          generationSettings.aspectRatio
        )

        setGenerationProgress({
          completed: 0,
          total: 1,
          currentPrompt: prompt
        })

        const image = await generateImage(
          prompt,
          generationSettings.aspectRatio,
          generationSettings.seed,
          generationSettings.stylePack,
          generationSettings.intensity,
          generationSettings.coherence,
          generationSettings.provider || 'auto',
          {
            mood: moodContext,
            camera: finalCamera,
            lens: finalLens,
            filmStock: finalFilm,
          }
        )

        // Add mood tags to the generated image
        image.moodTags = moodTags
        addGeneratedImage(image)

        setGenerationProgress({
          completed: 1,
          total: 1,
          currentPrompt: prompt
        })

        toast.success('Image generated successfully!')
      } else {
        // Generate storyboard (6 images)
        const prompts: string[] = []
        for (let i = 0; i < 6; i++) {
          const prompt = generatePromptFromMood(
            moodTags,
            generationSettings.intensity,
            generationSettings.aspectRatio
          )
          prompts.push(prompt)
        }

        setGenerationProgress({
          completed: 0,
          total: 6,
          currentPrompt: prompts[0]
        })

        // Generate images one by one to pass camera settings
        for (let i = 0; i < prompts.length; i++) {
          // Randomize camera for each image if using smart mode
          if (useSmartCamera) {
            const smart = getSmartCameraSettings(generationSettings.stylePack)
            finalCamera = smart.camera
            finalLens = smart.lens
            finalFilm = smart.filmStock
          }

          const image = await generateImage(
            prompts[i],
            generationSettings.aspectRatio,
            generationSettings.seed ? generationSettings.seed + i : null,
            generationSettings.stylePack,
            generationSettings.intensity,
            generationSettings.coherence,
            generationSettings.provider || 'auto',
            {
              mood: moodContext,
              camera: finalCamera,
              lens: finalLens,
              filmStock: finalFilm,
            }
          )

          image.moodTags = moodTags
          addGeneratedImage(image)

          setGenerationProgress({
            completed: i + 1,
            total: 6,
            currentPrompt: prompts[i]
          })
        }

        toast.success('Storyboard generated successfully!')
      }
    } catch (error) {
      console.error('Error generating image:', error)
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred'
      toast.error(`Error generating image: ${errorMessage}`)
    } finally {
      setIsGenerating(false)
      setGenerating(false)
      setGenerationProgress(null)
    }
  }

  const handleRandomSeed = () => {
    const newSeed = Math.floor(Math.random() * 1000000)
    updateGenerationSettings({ seed: newSeed })
    toast.success(`New seed: ${newSeed}`)
  }

  const handleDownloadAll = () => {
    toast.success('Download feature coming soon!')
  }

  const handleRetryApiCheck = () => {
    checkApiStatus()
  }

  // Style pack options with new styles
  const stylePackOptions = [
    { value: 'default', label: 'Default - Balanced' },
    { value: 'cinematic', label: 'Cinematic - Film-like' },
    { value: 'artistic', label: 'Artistic - Creative' },
    { value: 'photorealistic', label: 'Photorealistic - Detailed' },
    { value: 'abstract', label: 'Abstract - Modern' },
    { value: 'spiderverse', label: 'Spider-Verse - Comic Style' },
    { value: 'cyberpunk', label: 'Cyberpunk - Futuristic' },
    { value: 'retro', label: 'Retro - 80s Vintage' },
    { value: 'fantasy', label: 'Fantasy - Magical' },
    { value: 'minimalist', label: 'Minimalist - Clean' },
    { value: 'noir', label: 'Noir - Black & White Drama' },
    { value: 'anime', label: 'Anime - Japanese Style' },
    { value: 'vaporwave', label: 'Vaporwave - Surreal Retro' },
    { value: 'horror', label: 'Horror - Dark & Eerie' },
    { value: 'dreamy', label: 'Dreamy - Ethereal Soft' },
  ]

  return (
    <div className="space-y-6">
      {/* API Status */}
      {apiStatus && (
        <div className={`p-4 rounded-lg border ${
          apiStatus.available
            ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800'
            : 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800'
        }`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              {apiStatus.available ? (
                <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400" />
              ) : (
                <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400" />
              )}
              <p className={`text-sm font-medium ${
                apiStatus.available
                  ? 'text-green-800 dark:text-green-200'
                  : 'text-red-800 dark:text-red-200'
              }`}>
                {apiStatus.apiStatus}
                {apiStatus.provider && ` (${apiStatus.provider})`}
                {apiStatus.available && ` • Est. time: ${apiStatus.estimatedTime}s`}
                {apiStatus.queueLength > 0 && ` • Queue: ${apiStatus.queueLength}`}
              </p>
            </div>
            {!apiStatus.available && (
              <button
                onClick={handleRetryApiCheck}
                className="px-3 py-1 text-sm bg-red-100 dark:bg-red-900/30 hover:bg-red-200 dark:hover:bg-red-900/50 text-red-800 dark:text-red-200 rounded-md transition-colors"
              >
                Retry
              </button>
            )}
          </div>
        </div>
      )}

      {/* Generation Progress */}
      {generationProgress && (
        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
          <div className="flex items-center space-x-3">
            <RefreshCw className="w-5 h-5 text-blue-600 dark:text-blue-400 animate-spin" />
            <div className="flex-1">
              <p className="font-medium text-blue-800 dark:text-blue-200">
                Generating {generationProgress.completed}/{generationProgress.total}
              </p>
              <div className="w-full bg-blue-200 dark:bg-blue-800 rounded-full h-2 mt-2">
                <div
                  className="bg-blue-600 dark:bg-blue-400 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${(generationProgress.completed / generationProgress.total) * 100}%` }}
                />
              </div>
              <p className="text-sm text-blue-700 dark:text-blue-300 mt-1 truncate">
                Current: {generationProgress.currentPrompt}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Generation Mode Selection */}
      <div>
        <h4 className="font-medium text-gray-900 dark:text-gray-100 mb-3">Generation Mode</h4>
        <div className="flex space-x-2">
          <button
            onClick={() => setGenerationMode('single')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              generationMode === 'single'
                ? 'bg-primary-600 text-white'
                : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600'
            }`}
          >
            Single Image
          </button>
          <button
            onClick={() => setGenerationMode('storyboard')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              generationMode === 'storyboard'
                ? 'bg-primary-600 text-white'
                : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600'
            }`}
          >
            Storyboard (6 images)
          </button>
        </div>
      </div>

      {/* Aspect Ratio Selection */}
      <div>
        <h4 className="font-medium text-gray-900 dark:text-gray-100 mb-3">Aspect Ratio</h4>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {(['1:1', '9:16', '16:9', '4:5'] as const).map((ratio) => (
            <button
              key={ratio}
              onClick={() => updateGenerationSettings({ aspectRatio: ratio })}
              className={`p-3 rounded-lg border-2 font-medium transition-all ${
                generationSettings.aspectRatio === ratio
                  ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-300'
                  : 'border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500 text-gray-700 dark:text-gray-300'
              }`}
            >
              <div className="text-sm font-medium">{ratio}</div>
              <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                {ratio === '1:1' && 'Square'}
                {ratio === '9:16' && 'Portrait'}
                {ratio === '16:9' && 'Landscape'}
                {ratio === '4:5' && 'Social'}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Style Pack Selection */}
      <div>
        <h4 className="font-medium text-gray-900 dark:text-gray-100 mb-3">Style Pack</h4>
        <select
          value={generationSettings.stylePack}
          onChange={(e) => updateGenerationSettings({ stylePack: e.target.value })}
          className="w-full px-4 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
        >
          {stylePackOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      {/* Intensity and Coherence Sliders */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Intensity */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Intensity: {generationSettings.intensity}
          </label>
          <input
            type="range"
            min="1"
            max="5"
            value={generationSettings.intensity}
            onChange={(e) => updateGenerationSettings({
              intensity: parseInt(e.target.value)
            })}
            className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-lg appearance-none cursor-pointer slider"
          />
          <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400 mt-1">
            <span>Subtle</span>
            <span>Bold</span>
          </div>
        </div>

        {/* Coherence */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Coherence: {generationSettings.coherence}
          </label>
          <input
            type="range"
            min="1"
            max="5"
            value={generationSettings.coherence}
            onChange={(e) => updateGenerationSettings({
              coherence: parseInt(e.target.value)
            })}
            className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-lg appearance-none cursor-pointer slider"
          />
          <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400 mt-1">
            <span>Dynamic</span>
            <span>Stable</span>
          </div>
        </div>
      </div>

      {/* Advanced Camera Settings Toggle */}
      <div className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
        <button
          onClick={() => setShowAdvanced(!showAdvanced)}
          className="w-full px-4 py-3 flex items-center justify-between bg-gray-50 dark:bg-gray-800/50 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
        >
          <div className="flex items-center space-x-2">
            <Camera className="w-5 h-5 text-gray-600 dark:text-gray-400" />
            <span className="font-medium text-gray-900 dark:text-gray-100">
              Advanced Camera Settings
            </span>
            {!showAdvanced && (
              <span className="text-xs px-2 py-0.5 bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 rounded-full">
                {useSmartCamera ? 'Smart Auto' : 'Manual'}
              </span>
            )}
          </div>
          {showAdvanced ? (
            <ChevronUp className="w-5 h-5 text-gray-500" />
          ) : (
            <ChevronDown className="w-5 h-5 text-gray-500" />
          )}
        </button>

        <AnimatePresence>
          {showAdvanced && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <div className="p-4 space-y-4 border-t border-gray-200 dark:border-gray-700">
                {/* Smart Auto Toggle */}
                <div className="flex items-center justify-between">
                  <div>
                    <label className="font-medium text-gray-900 dark:text-gray-100">
                      Smart Auto
                    </label>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      Auto-pick camera/lens/film based on style
                    </p>
                  </div>
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={handleRandomizeCameraSettings}
                      className="p-2 text-gray-500 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-900/20 rounded-lg transition-colors"
                      title="Randomize settings"
                    >
                      <Shuffle className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setUseSmartCamera(!useSmartCamera)}
                      className={`relative w-12 h-6 rounded-full transition-colors ${
                        useSmartCamera ? 'bg-primary-600' : 'bg-gray-300 dark:bg-gray-600'
                      }`}
                    >
                      <span
                        className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${
                          useSmartCamera ? 'translate-x-6' : ''
                        }`}
                      />
                    </button>
                  </div>
                </div>

                {/* Camera Selection */}
                <div className={useSmartCamera ? 'opacity-50 pointer-events-none' : ''}>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Camera
                  </label>
                  <select
                    value={camera}
                    onChange={(e) => setCamera(e.target.value as CameraStyle)}
                    disabled={useSmartCamera}
                    className="w-full px-3 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg text-sm"
                  >
                    <option value="auto">Auto</option>
                    {AVAILABLE_CAMERAS.map((cam) => (
                      <option key={cam.id} value={cam.id}>
                        {cam.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Lens Selection */}
                <div className={useSmartCamera ? 'opacity-50 pointer-events-none' : ''}>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Lens
                  </label>
                  <select
                    value={lens}
                    onChange={(e) => setLens(e.target.value as LensStyle)}
                    disabled={useSmartCamera}
                    className="w-full px-3 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg text-sm"
                  >
                    <option value="auto">Auto</option>
                    {AVAILABLE_LENSES.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.name} {l.focalLength && `(${l.focalLength})`}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Film Stock Selection */}
                <div className={useSmartCamera ? 'opacity-50 pointer-events-none' : ''}>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Film Stock
                  </label>
                  <select
                    value={filmStock}
                    onChange={(e) => setFilmStock(e.target.value as FilmStock)}
                    disabled={useSmartCamera}
                    className="w-full px-3 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg text-sm"
                  >
                    <option value="none">Digital (No Film)</option>
                    {AVAILABLE_FILM_STOCKS.map((film) => (
                      <option key={film.id} value={film.id}>
                        {film.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Current Selection Preview */}
                <div className="bg-gray-100 dark:bg-gray-800 rounded-lg p-3">
                  <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Current Selection:</p>
                  <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                    {camera !== 'auto' ? AVAILABLE_CAMERAS.find(c => c.id === camera)?.name || camera : 'Auto Camera'}
                    {' • '}
                    {lens !== 'auto' ? AVAILABLE_LENSES.find(l => l.id === lens)?.name || lens : 'Auto Lens'}
                    {' • '}
                    {filmStock !== 'none' ? AVAILABLE_FILM_STOCKS.find(f => f.id === filmStock)?.name || filmStock : 'Digital'}
                  </p>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Seed Control */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h4 className="font-medium text-gray-900 dark:text-gray-100">Seed Control</h4>
          <button
            onClick={handleRandomSeed}
            className="flex items-center space-x-2 px-3 py-1 text-sm bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-md transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Random</span>
          </button>
        </div>
        <div className="flex items-center space-x-3">
          <input
            type="number"
            value={generationSettings.seed || ''}
            onChange={(e) => updateGenerationSettings({
              seed: e.target.value ? parseInt(e.target.value) : null
            })}
            placeholder="Random seed"
            className="flex-1 px-4 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg"
          />
        </div>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
          Use the same seed to generate similar images
        </p>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row gap-3">
        <motion.button
          onClick={handleGenerate}
          disabled={isGenerating || moodTags.length === 0 || (apiStatus !== null && !apiStatus.available)}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          className="flex-1 flex items-center justify-center space-x-2 px-6 py-3 bg-primary-600 hover:bg-primary-700 text-white font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isGenerating ? (
            <>
              <RefreshCw className="w-5 h-5 animate-spin" />
              <span>Generating...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-5 h-5" />
              <span>
                Generate {generationMode === 'single' ? 'Image' : 'Storyboard'}
              </span>
            </>
          )}
        </motion.button>

        <button
          onClick={handleDownloadAll}
          className="px-6 py-3 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-800 dark:text-gray-200 font-medium rounded-lg transition-colors flex items-center justify-center space-x-2"
        >
          <Download className="w-5 h-5" />
          <span>Download All</span>
        </button>
      </div>

      {/* Generation Info */}
      <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
        <div className="flex items-start space-x-3">
          <Settings className="w-5 h-5 text-blue-600 dark:text-blue-400 mt-0.5" />
          <div className="text-sm text-blue-800 dark:text-blue-200">
            <p className="font-medium mb-1">Generation Settings:</p>
            <ul className="space-y-1 text-blue-700 dark:text-blue-300">
              <li>• Mode: {generationMode === 'single' ? 'Single Image' : '6-Panel Storyboard'}</li>
              <li>• Style: {generationSettings.stylePack}</li>
              <li>• Aspect: {generationSettings.aspectRatio} | Intensity: {generationSettings.intensity}/5</li>
              <li>• Camera: {useSmartCamera ? 'Smart Auto' : `${camera} + ${lens}`}</li>
              {filmStock !== 'none' && <li>• Film: {filmStock}</li>}
            </ul>
          </div>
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
