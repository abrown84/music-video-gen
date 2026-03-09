'use client'

import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Upload,
  Music,
  Sparkles,
  Film,
  Check,
  ChevronRight,
  Loader2,
  Play,
  Download,
  Settings,
  RefreshCw,
  X,
  FolderOpen,
  Plus,
  Trash2,
  Pencil,
  Video,
} from 'lucide-react'
import { useAudioStore } from '@/stores/audioStore'
import AudioUploader from '@/components/AudioUploader'
import SongLibrary from '@/components/SongLibrary'
import ImageEditModal from '@/components/ImageEditModal'
import { generateImage } from '@/utils/imageGeneration'
import { generatePromptFromMood } from '@/utils/audioAnalysis'
import { getSmartCameraSettings } from '@/utils/promptEnhancer'
import toast from 'react-hot-toast'

type WizardStep = 'upload' | 'generate' | 'export'

export default function VideoWizard() {
  const {
    audioFile,
    moodTags,
    generatedImages,
    addGeneratedImage,
    clearGeneratedImages,
    replaceGeneratedImage,
    removeGeneratedImage,
    updateImagePrompt,
    isAnalyzing,
    generationSettings,
    updateGenerationSettings,
    valence,
    arousal,
    tempo,
    beats,
    videoSettings,
    updateVideoSettings,
    videoJob,
    setVideoJob,
    aiDescription,
    aiVisualPrompt,
  } = useAudioStore()

  const [currentStep, setCurrentStep] = useState<WizardStep>('upload')
  const [isGenerating, setIsGenerating] = useState(false)
  const [generationProgress, setGenerationProgress] = useState({ current: 0, total: 6 })
  const [isExporting, setIsExporting] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [justFinishedGenerating, setJustFinishedGenerating] = useState(false)
  const [isLibraryOpen, setIsLibraryOpen] = useState(false)
  const [currentSongId, setCurrentSongId] = useState<number | null>(null)
  const [editingImageIndex, setEditingImageIndex] = useState<number | null>(null)
  const [regeneratingIndex, setRegeneratingIndex] = useState<number | null>(null)
  const [isGeneratingVideoClips, setIsGeneratingVideoClips] = useState(false)
  const [videoClipProgress, setVideoClipProgress] = useState({ current: 0, total: 0, status: '' })

  // Auto-advance disabled - let user review AI mood analysis first
  // useEffect(() => {
  //   if (audioFile?.serverUrl && !isAnalyzing && moodTags.length > 0 && currentStep === 'upload') {
  //     setCurrentStep('generate')
  //   }
  // }, [audioFile?.serverUrl, isAnalyzing, moodTags, currentStep])

  // Auto-advance to export step ONLY when we just finished generating (not on page load)
  useEffect(() => {
    if (justFinishedGenerating && generatedImages.length >= 6 && currentStep === 'generate') {
      setCurrentStep('export')
      setJustFinishedGenerating(false)
    }
  }, [justFinishedGenerating, generatedImages.length, currentStep])

  // Generate storyboard (6 images)
  const handleGenerateStoryboard = async () => {
    if (!moodTags.length) {
      toast.error('Please wait for audio analysis to complete')
      return
    }

    setIsGenerating(true)
    clearGeneratedImages()
    setGenerationProgress({ current: 0, total: 6 })

    const moodContext = { valence: valence ?? 0.5, arousal: arousal ?? 0.5, tempo: tempo ?? undefined, tags: moodTags.map(t => t.name) }

    try {
      for (let i = 0; i < 6; i++) {
        const prompt = generatePromptFromMood(
          moodTags,
          generationSettings.intensity,
          generationSettings.aspectRatio
        )

        // Get smart camera settings for variety
        const { camera, lens, filmStock } = getSmartCameraSettings(generationSettings.stylePack)

        const image = await generateImage(
          prompt,
          generationSettings.aspectRatio,
          generationSettings.seed ? generationSettings.seed + i : null,
          generationSettings.stylePack,
          generationSettings.intensity,
          generationSettings.coherence,
          'auto',
          { mood: moodContext, camera, lens, filmStock }
        )

        image.moodTags = moodTags
        addGeneratedImage(image)
        setGenerationProgress({ current: i + 1, total: 6 })
      }

      toast.success('Storyboard generated!')
      setJustFinishedGenerating(true)
    } catch (error) {
      console.error('Generation failed:', error)
      toast.error('Failed to generate images')
    } finally {
      setIsGenerating(false)
    }
  }

  // Regenerate a single image with optional custom prompt
  const handleRegenerateImage = async (index: number, customPrompt?: string) => {
    if (!moodTags.length || isGenerating) return

    setIsGenerating(true)
    setRegeneratingIndex(index)

    try {
      const moodContext = { valence: valence ?? 0.5, arousal: arousal ?? 0.5, tempo: tempo ?? undefined, tags: moodTags.map(t => t.name) }

      // Use custom prompt if provided, otherwise generate from mood
      const prompt = customPrompt || generatePromptFromMood(
        moodTags,
        generationSettings.intensity,
        generationSettings.aspectRatio
      )

      const { camera, lens, filmStock } = getSmartCameraSettings(generationSettings.stylePack)

      const image = await generateImage(
        prompt,
        generationSettings.aspectRatio,
        null, // New random seed
        generationSettings.stylePack,
        generationSettings.intensity,
        generationSettings.coherence,
        'auto',
        { mood: moodContext, camera, lens, filmStock }
      )

      image.moodTags = moodTags

      // Replace the image at the given index
      replaceGeneratedImage(index, image)

      toast.success(`Image ${index + 1} regenerated!`)
      setEditingImageIndex(null) // Close modal after successful regeneration
    } catch (error) {
      console.error('Regeneration failed:', error)
      toast.error('Failed to regenerate image')
    } finally {
      setIsGenerating(false)
      setRegeneratingIndex(null)
    }
  }

  // Save edited prompt without regenerating
  const handleSavePrompt = (index: number, prompt: string) => {
    updateImagePrompt(index, prompt)
    toast.success('Prompt saved!')
  }

  // Add a single new image
  const handleAddImage = async () => {
    if (!moodTags.length || isGenerating) return

    setIsGenerating(true)

    try {
      const moodContext = { valence: valence ?? 0.5, arousal: arousal ?? 0.5, tempo: tempo ?? undefined, tags: moodTags.map(t => t.name) }

      const prompt = generatePromptFromMood(
        moodTags,
        generationSettings.intensity,
        generationSettings.aspectRatio
      )

      const { camera, lens, filmStock } = getSmartCameraSettings(generationSettings.stylePack)

      const image = await generateImage(
        prompt,
        generationSettings.aspectRatio,
        null,
        generationSettings.stylePack,
        generationSettings.intensity,
        generationSettings.coherence,
        'auto',
        { mood: moodContext, camera, lens, filmStock }
      )

      image.moodTags = moodTags
      addGeneratedImage(image)

      toast.success('Image added!')
    } catch (error) {
      console.error('Add image failed:', error)
      toast.error('Failed to add image')
    } finally {
      setIsGenerating(false)
    }
  }

  // Delete a single image
  const handleDeleteImage = (index: number) => {
    removeGeneratedImage(index)
    toast.success(`Image ${index + 1} deleted`)
  }

  // Start video export
  const handleExport = async () => {
    if (!audioFile || generatedImages.length < 3) return

    setIsExporting(true)

    try {
      const images = generatedImages.map(img => ({
        url: img.url,
        prompt: img.prompt,
      }))

      // Determine format from aspect ratio
      let format: '16:9' | '9:16' | '1:1' = '16:9'
      const firstImage = generatedImages[0]
      if (firstImage?.aspectRatio === '9:16') format = '9:16'
      else if (firstImage?.aspectRatio === '1:1') format = '1:1'

      // Use serverUrl for Remotion (it needs a real http URL, not a blob URL)
      const audioUrl = audioFile.serverUrl || audioFile.url
      if (!audioFile.serverUrl) {
        console.warn('No serverUrl available, video render may fail with blob URL')
      }

      const response = await fetch('/api/render-video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          images,
          audioUrl,
          beats,
          audioDuration: audioFile.duration,
          songId: currentSongId, // Include songId to fetch video clips if available
          settings: { ...videoSettings, format },
        }),
      })

      const data = await response.json()
      if (!data.success) throw new Error(data.error)

      setVideoJob({ jobId: data.jobId, status: 'queued', progress: 0 })
      pollProgress(data.jobId)
    } catch (error) {
      console.error('Export failed:', error)
      toast.error('Failed to start export')
      setIsExporting(false)
    }
  }

  // Generate video clips for all images using Hunyuan I2V
  const handleGenerateVideoClips = async () => {
    if (!currentSongId) {
      toast.error('Please save images to a song first')
      return
    }

    setIsGeneratingVideoClips(true)
    setVideoClipProgress({ current: 0, total: generatedImages.length, status: 'Starting...' })

    try {
      // Check ComfyUI status first
      const statusRes = await fetch(`/api/songs/${currentSongId}/video-clips`)
      const statusData = await statusRes.json()

      if (!statusData.comfyUIAvailable) {
        toast.error('ComfyUI is not running. Please start ComfyUI first.')
        setIsGeneratingVideoClips(false)
        return
      }

      // Start batch generation
      toast.loading('Generating video clips... This may take several minutes per image.', { id: 'video-clips' })

      const response = await fetch(`/api/songs/${currentSongId}/video-clips`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          motionPrompt: 'smooth cinematic camera movement, subtle motion, high quality video',
          numFrames: 25,
          regenerateAll: false,
        }),
      })

      const data = await response.json()

      if (data.success) {
        toast.success(`Generated ${data.generated} video clips!`, { id: 'video-clips' })
        setVideoClipProgress({ current: data.generated, total: data.totalClips, status: 'Complete!' })
      } else {
        toast.error(data.error || 'Failed to generate video clips', { id: 'video-clips' })
      }
    } catch (error) {
      console.error('Video clip generation failed:', error)
      toast.error('Failed to generate video clips', { id: 'video-clips' })
    } finally {
      setIsGeneratingVideoClips(false)
    }
  }

  // Poll for render progress
  const pollProgress = useCallback(async (jobId: string) => {
    const poll = async () => {
      try {
        const res = await fetch(`/api/render-video?jobId=${jobId}`)
        const data = await res.json()

        setVideoJob({
          jobId,
          status: data.status,
          progress: data.progress,
          url: data.videoUrl,
          error: data.error,
        })

        if (data.status === 'complete') {
          setIsExporting(false)
          toast.success('Video ready!')
        } else if (data.status === 'error') {
          setIsExporting(false)
          toast.error(data.error || 'Export failed')
        } else {
          setTimeout(poll, 2000)
        }
      } catch {
        setIsExporting(false)
      }
    }
    poll()
  }, [setVideoJob])

  // Download video
  const handleDownload = () => {
    if (videoJob?.url) {
      const link = document.createElement('a')
      link.href = videoJob.url
      link.download = `music-video-${Date.now()}.mp4`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
    }
  }

  // Reset wizard
  const handleReset = () => {
    setCurrentStep('upload')
    setVideoJob(null)
    clearGeneratedImages()
    setCurrentSongId(null)
  }

  // Handle song selection from library
  const handleSelectSong = async (song: { id: number; name: string; audio_url: string; duration: number } | null) => {
    if (!song) {
      // Cleared selection
      setCurrentSongId(null)
      return
    }

    setCurrentSongId(song.id)

    try {
      // Fetch full song details
      const response = await fetch(`/api/songs/${song.id}`)
      const data = await response.json()

      if (data.success && data.song) {
        const songData = data.song

        // Load analysis into store if exists
        if (songData.analysis) {
          const { setAudioAnalysis, setAudioFile } = useAudioStore.getState()

          // Create audio file reference
          setAudioFile({
            file: null as unknown as File, // We don't have the actual File object
            name: songData.name,
            duration: songData.duration,
            url: songData.audio_url, // For playback
            serverUrl: songData.audio_url, // For Remotion
          })

          // Load mood analysis
          setAudioAnalysis({
            tags: songData.analysis.mood_tags || [],
            valence: songData.analysis.valence || 0.5,
            arousal: songData.analysis.arousal || 0.5,
            tempo: songData.analysis.tempo || 120,
            tempoConfidence: songData.analysis.tempo_confidence || 0.5,
          })
        }

        // Load images into store if exist
        if (songData.images && songData.images.length > 0) {
          clearGeneratedImages()
          songData.images.forEach((img: { image_url: string; prompt: string; aspect_ratio: string; seed: number }) => {
            addGeneratedImage({
              id: crypto.randomUUID(),
              url: img.image_url,
              prompt: img.prompt || '',
              moodTags: [],
              aspectRatio: img.aspect_ratio || '1:1',
              seed: img.seed || 0,
              timestamp: new Date(),
            })
          })
        }

        // Navigate to appropriate step
        if (songData.images && songData.images.length >= 3) {
          setCurrentStep('generate')
        } else if (songData.analysis) {
          setCurrentStep('generate')
        }

        toast.success(`Loaded "${songData.name}"`)
      }
    } catch (error) {
      console.error('Failed to load song:', error)
      toast.error('Failed to load song')
    }
  }

  // Save current images to database
  const saveImagesToDatabase = useCallback(async () => {
    if (!currentSongId || generatedImages.length === 0) return

    try {
      // Clear existing images first
      await fetch(`/api/songs/${currentSongId}/images?all=true`, { method: 'DELETE' })

      // Add new images
      for (const img of generatedImages) {
        await fetch(`/api/songs/${currentSongId}/images`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            image_url: img.url,
            prompt: img.prompt,
            aspect_ratio: img.aspectRatio,
            seed: img.seed,
          }),
        })
      }
    } catch (error) {
      console.error('Failed to save images:', error)
    }
  }, [currentSongId, generatedImages])

  // Auto-save images when they change
  useEffect(() => {
    if (currentSongId && generatedImages.length > 0 && !isGenerating) {
      const timeout = setTimeout(saveImagesToDatabase, 1000)
      return () => clearTimeout(timeout)
    }
  }, [currentSongId, generatedImages, isGenerating, saveImagesToDatabase])

  const steps = [
    { id: 'upload', label: 'Upload', icon: Upload },
    { id: 'generate', label: 'Generate', icon: Sparkles },
    { id: 'export', label: 'Export', icon: Film },
  ]

  const canProceedToGenerate = audioFile && !isAnalyzing && moodTags.length > 0
  const canProceedToExport = generatedImages.length >= 3

  return (
    <div className="max-w-4xl mx-auto">
      {/* Step Indicator */}
      <div className="flex items-center justify-center mb-8">
        {steps.map((step, index) => {
          const Icon = step.icon
          const isActive = currentStep === step.id
          const isComplete =
            (step.id === 'upload' && canProceedToGenerate) ||
            (step.id === 'generate' && canProceedToExport) ||
            (step.id === 'export' && videoJob?.status === 'complete')

          return (
            <div key={step.id} className="flex items-center">
              <button
                onClick={() => {
                  if (step.id === 'upload') setCurrentStep('upload')
                  else if (step.id === 'generate' && canProceedToGenerate) setCurrentStep('generate')
                  else if (step.id === 'export' && canProceedToExport) setCurrentStep('export')
                }}
                className={`
                  flex items-center gap-2 px-4 py-2 rounded-full transition-all
                  ${isActive
                    ? 'bg-purple-600 text-white shadow-lg scale-105'
                    : isComplete
                      ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'
                      : 'bg-gray-100 dark:bg-gray-800 text-gray-400'
                  }
                `}
              >
                {isComplete && !isActive ? (
                  <Check className="w-5 h-5" />
                ) : (
                  <Icon className="w-5 h-5" />
                )}
                <span className="font-medium">{step.label}</span>
              </button>
              {index < steps.length - 1 && (
                <ChevronRight className="w-5 h-5 mx-2 text-gray-300 dark:text-gray-600" />
              )}
            </div>
          )
        })}
      </div>

      {/* Step Content */}
      <AnimatePresence mode="wait">
        {/* Step 1: Upload */}
        {currentStep === 'upload' && (
          <motion.div
            key="upload"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8"
          >
            <div className="flex items-start justify-between mb-6">
              <div className="text-center flex-1">
                <Music className="w-12 h-12 mx-auto mb-3 text-purple-500" />
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                  Upload Your Music
                </h2>
                <p className="text-gray-600 dark:text-gray-400 mt-2">
                  We'll analyze the mood and tempo to create matching visuals
                </p>
              </div>
              <button
                onClick={() => setIsLibraryOpen(true)}
                className="flex items-center gap-2 px-4 py-2 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-lg transition-colors"
              >
                <FolderOpen className="w-5 h-5" />
                <span className="hidden sm:inline">Library</span>
              </button>
            </div>

            <AudioUploader />

            {/* Mood Preview */}
            {audioFile && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-6 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-xl"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="font-medium text-gray-900 dark:text-white">
                    {audioFile.name}
                  </span>
                  <span className="text-sm text-gray-500">
                    {Math.floor(audioFile.duration / 60)}:{String(Math.floor(audioFile.duration % 60)).padStart(2, '0')}
                  </span>
                </div>

                {isAnalyzing ? (
                  <div className="flex items-center gap-2 text-purple-600">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Analyzing mood with AI...</span>
                  </div>
                ) : moodTags.length > 0 ? (
                  <div className="space-y-4">
                    {/* AI Description */}
                    {aiDescription && (
                      <div className="p-3 bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 rounded-lg border border-purple-200 dark:border-purple-800">
                        <p className="text-sm text-gray-700 dark:text-gray-300 italic">
                          "{aiDescription}"
                        </p>
                      </div>
                    )}

                    {/* Mood Tags */}
                    <div className="flex flex-wrap gap-2">
                      {moodTags.slice(0, 5).map((tag, i) => (
                        <span
                          key={i}
                          className="px-3 py-1 bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 rounded-full text-sm"
                        >
                          {tag.name}
                        </span>
                      ))}
                    </div>

                    {/* Visual Prompt Preview */}
                    {aiVisualPrompt && (
                      <div className="p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                        <p className="text-xs text-gray-500 dark:text-gray-400 mb-1 font-medium">AI Visual Prompt:</p>
                        <p className="text-sm text-gray-600 dark:text-gray-300">
                          {aiVisualPrompt}
                        </p>
                      </div>
                    )}

                    {/* Tempo & Energy */}
                    <div className="flex gap-4 text-sm text-gray-600 dark:text-gray-400">
                      {tempo && <span>Tempo: {Math.round(tempo)} BPM</span>}
                      {arousal !== null && <span>Energy: {Math.round(arousal * 100)}%</span>}
                      {valence !== null && <span>Mood: {valence > 0.6 ? 'Positive' : valence < 0.4 ? 'Somber' : 'Neutral'}</span>}
                    </div>

                    <button
                      onClick={() => setCurrentStep('generate')}
                      className="w-full py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl font-medium hover:from-purple-700 hover:to-pink-700 transition-all flex items-center justify-center gap-2"
                    >
                      Continue to Generate
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </div>
                ) : null}
              </motion.div>
            )}
          </motion.div>
        )}

        {/* Step 2: Generate */}
        {currentStep === 'generate' && (
          <motion.div
            key="generate"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8"
          >
            <div className="text-center mb-6">
              <Sparkles className="w-12 h-12 mx-auto mb-3 text-purple-500" />
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                Generate Storyboard
              </h2>
              <p className="text-gray-600 dark:text-gray-400 mt-2">
                Create 6 images that match your music's mood
              </p>
            </div>

            {/* Quick Settings */}
            <div className="flex flex-wrap gap-3 justify-center mb-6">
              <select
                value={generationSettings.stylePack}
                onChange={(e) => updateGenerationSettings({ stylePack: e.target.value })}
                className="px-4 py-2 bg-gray-100 dark:bg-gray-700 rounded-lg border-0 text-sm"
              >
                <option value="cinematic">Cinematic</option>
                <option value="anime">Anime</option>
                <option value="photorealistic">Photorealistic</option>
                <option value="abstract">Abstract</option>
                <option value="retro">Retro</option>
                <option value="cyberpunk">Cyberpunk</option>
                <option value="fantasy">Fantasy</option>
                <option value="noir">Film Noir</option>
              </select>

              <select
                value={generationSettings.aspectRatio}
                onChange={(e) => updateGenerationSettings({ aspectRatio: e.target.value as '1:1' | '16:9' | '9:16' | '4:5' })}
                className="px-4 py-2 bg-gray-100 dark:bg-gray-700 rounded-lg border-0 text-sm"
              >
                <option value="16:9">16:9 Landscape</option>
                <option value="9:16">9:16 Vertical</option>
                <option value="1:1">1:1 Square</option>
              </select>

              <button
                onClick={() => setShowSettings(!showSettings)}
                className="px-4 py-2 bg-gray-100 dark:bg-gray-700 rounded-lg text-sm flex items-center gap-2"
              >
                <Settings className="w-4 h-4" />
                More
              </button>
            </div>

            {/* Expanded Settings */}
            <AnimatePresence>
              {showSettings && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="mb-6 overflow-hidden"
                >
                  <div className="p-4 bg-gray-50 dark:bg-gray-700/50 rounded-xl space-y-4">
                    <div>
                      <label className="text-sm text-gray-600 dark:text-gray-400">
                        Intensity: {generationSettings.intensity}
                      </label>
                      <input
                        type="range"
                        min="1"
                        max="5"
                        value={generationSettings.intensity}
                        onChange={(e) => updateGenerationSettings({ intensity: parseInt(e.target.value) })}
                        className="w-full"
                      />
                    </div>
                    <div>
                      <label className="text-sm text-gray-600 dark:text-gray-400">
                        Coherence: {generationSettings.coherence}
                      </label>
                      <input
                        type="range"
                        min="1"
                        max="5"
                        value={generationSettings.coherence}
                        onChange={(e) => updateGenerationSettings({ coherence: parseInt(e.target.value) })}
                        className="w-full"
                      />
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Generate Button / Progress */}
            {!isGenerating && generatedImages.length === 0 && (
              <button
                onClick={handleGenerateStoryboard}
                className="w-full py-4 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl font-medium text-lg hover:from-purple-700 hover:to-pink-700 transition-all flex items-center justify-center gap-2"
              >
                <Sparkles className="w-6 h-6" />
                Generate 6 Images
              </button>
            )}

            {/* Generation Progress */}
            {isGenerating && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-gray-600 dark:text-gray-400">
                    Generating images...
                  </span>
                  <span className="font-medium">
                    {generationProgress.current}/{generationProgress.total}
                  </span>
                </div>
                <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${(generationProgress.current / generationProgress.total) * 100}%` }}
                    className="h-full bg-gradient-to-r from-purple-600 to-pink-600"
                  />
                </div>
              </div>
            )}

            {/* Image Preview Grid */}
            {generatedImages.length > 0 && (
              <div className="mt-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {generatedImages.map((img, i) => (
                    <motion.div
                      key={img.id}
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="group relative bg-gray-100 dark:bg-gray-700 rounded-xl overflow-hidden"
                    >
                      {/* Image */}
                      <div className="aspect-video relative">
                        <img
                          src={img.url}
                          alt={`Frame ${i + 1}`}
                          className="w-full h-full object-cover"
                        />
                        {regeneratingIndex === i && (
                          <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                            <Loader2 className="w-8 h-8 text-white animate-spin" />
                          </div>
                        )}
                      </div>

                      {/* Visible prompt section */}
                      <div className="p-3 bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-600">
                        <p className="text-gray-700 dark:text-gray-300 text-xs line-clamp-2 mb-2 min-h-[2.5rem]" title={img.prompt}>
                          {img.prompt || 'No prompt available'}
                        </p>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setEditingImageIndex(i)}
                            disabled={isGenerating}
                            className="flex-1 px-2 py-1.5 bg-purple-100 dark:bg-purple-900/30 hover:bg-purple-200 dark:hover:bg-purple-900/50 text-purple-700 dark:text-purple-300 text-xs rounded-lg flex items-center justify-center gap-1 transition-colors"
                          >
                            <Pencil className="w-3 h-3" />
                            Edit
                          </button>
                          <button
                            onClick={() => handleRegenerateImage(i)}
                            disabled={isGenerating}
                            className="flex-1 px-2 py-1.5 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 text-xs rounded-lg flex items-center justify-center gap-1 transition-colors"
                          >
                            <RefreshCw className="w-3 h-3" />
                            Regen
                          </button>
                          <button
                            onClick={() => handleDeleteImage(i)}
                            disabled={isGenerating}
                            className="px-2 py-1.5 bg-red-100 dark:bg-red-900/30 hover:bg-red-200 dark:hover:bg-red-900/50 text-red-600 dark:text-red-400 text-xs rounded-lg transition-colors"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>

                      {/* Frame number badge */}
                      <div className="absolute top-2 left-2 bg-black/50 backdrop-blur text-white text-xs px-2 py-1 rounded-full">
                        #{i + 1}
                      </div>
                    </motion.div>
                  ))}

                  {/* Add Image Button */}
                  {generatedImages.length < 12 && !isGenerating && (
                    <button
                      onClick={handleAddImage}
                      className="aspect-video bg-gray-100 dark:bg-gray-700 rounded-xl border-2 border-dashed border-gray-300 dark:border-gray-600 hover:border-purple-500 hover:bg-purple-50 dark:hover:bg-purple-900/20 flex flex-col items-center justify-center gap-2 transition-colors"
                    >
                      <Plus className="w-8 h-8 text-gray-400" />
                      <span className="text-sm text-gray-500">Add Image</span>
                    </button>
                  )}

                  {/* Placeholder slots during generation */}
                  {isGenerating && Array.from({ length: Math.max(0, 6 - generatedImages.length) }).map((_, i) => (
                    <div
                      key={`placeholder-${i}`}
                      className="aspect-video bg-gray-100 dark:bg-gray-700 rounded-xl flex items-center justify-center"
                    >
                      {i === 0 ? (
                        <Loader2 className="w-6 h-6 text-gray-400 animate-spin" />
                      ) : (
                        <span className="text-gray-400 text-sm">{generatedImages.length + i + 1}</span>
                      )}
                    </div>
                  ))}
                </div>

                {/* Actions */}
                {!isGenerating && generatedImages.length >= 3 && (
                  <div className="flex gap-3 mt-6">
                    <button
                      onClick={handleGenerateStoryboard}
                      className="flex-1 py-3 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-xl font-medium flex items-center justify-center gap-2"
                    >
                      <RefreshCw className="w-5 h-5" />
                      Regenerate
                    </button>
                    <button
                      onClick={() => setCurrentStep('export')}
                      className="flex-1 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl font-medium flex items-center justify-center gap-2"
                    >
                      Continue to Export
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </div>
                )}
              </div>
            )}
          </motion.div>
        )}

        {/* Step 3: Export */}
        {currentStep === 'export' && (
          <motion.div
            key="export"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8"
          >
            <div className="text-center mb-6">
              <Film className="w-12 h-12 mx-auto mb-3 text-purple-500" />
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                Export Video
              </h2>
              <p className="text-gray-600 dark:text-gray-400 mt-2">
                Render your music video with beat-synced transitions
              </p>
            </div>

            {/* Preview */}
            <div className="mb-6 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-xl">
              <div className="grid grid-cols-6 gap-2 mb-4">
                {generatedImages.slice(0, 6).map((img, i) => (
                  <div key={img.id} className="aspect-video rounded overflow-hidden">
                    <img src={img.url} alt={`Frame ${i + 1}`} className="w-full h-full object-cover" />
                  </div>
                ))}
              </div>
              <div className="flex justify-between text-sm text-gray-600 dark:text-gray-400">
                <span>{generatedImages.length} images</span>
                <span>{beats.length} beats detected</span>
                <span>{audioFile?.duration.toFixed(1)}s duration</span>
              </div>
            </div>

            {/* Export Settings */}
            <div className="grid grid-cols-3 gap-4 mb-6">
              <div>
                <label className="text-sm text-gray-600 dark:text-gray-400 block mb-2">Quality</label>
                <select
                  value={videoSettings.quality}
                  onChange={(e) => updateVideoSettings({ quality: e.target.value as any })}
                  className="w-full px-3 py-2 bg-gray-100 dark:bg-gray-700 rounded-lg"
                >
                  <option value="low">Low (Fast)</option>
                  <option value="medium">Medium</option>
                  <option value="high">High (Slow)</option>
                </select>
              </div>
              <div>
                <label className="text-sm text-gray-600 dark:text-gray-400 block mb-2">FPS</label>
                <select
                  value={videoSettings.fps}
                  onChange={(e) => updateVideoSettings({ fps: parseInt(e.target.value) as any })}
                  className="w-full px-3 py-2 bg-gray-100 dark:bg-gray-700 rounded-lg"
                >
                  <option value="30">30 FPS</option>
                  <option value="60">60 FPS</option>
                </select>
              </div>
              <div>
                <label className="text-sm text-gray-600 dark:text-gray-400 block mb-2">Transition</label>
                <select
                  value={videoSettings.transitionDuration}
                  onChange={(e) => updateVideoSettings({ transitionDuration: parseFloat(e.target.value) })}
                  className="w-full px-3 py-2 bg-gray-100 dark:bg-gray-700 rounded-lg"
                >
                  <option value="0.3">Fast (0.3s)</option>
                  <option value="0.5">Medium (0.5s)</option>
                  <option value="1">Slow (1s)</option>
                </select>
              </div>
            </div>

            {/* Video Clips Section */}
            {currentSongId && !videoJob && (
              <div className="mb-6 p-4 bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 rounded-xl border border-blue-200 dark:border-blue-800">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Video className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                    <span className="font-medium text-gray-900 dark:text-white">AI Video Clips</span>
                  </div>
                  <span className="text-sm text-gray-600 dark:text-gray-400">
                    Powered by Hunyuan Video
                  </span>
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                  Convert your storyboard images into animated video clips using AI. Each image becomes a ~1 second video with subtle motion.
                </p>

                {isGeneratingVideoClips ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600 dark:text-gray-400 flex items-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        {videoClipProgress.status || 'Generating video clips...'}
                      </span>
                      <span className="font-medium">
                        {videoClipProgress.current}/{videoClipProgress.total}
                      </span>
                    </div>
                    <div className="h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: videoClipProgress.total > 0 ? `${(videoClipProgress.current / videoClipProgress.total) * 100}%` : '0%' }}
                        className="h-full bg-gradient-to-r from-blue-500 to-purple-500"
                      />
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-500">
                      Each clip takes 5-7 minutes to generate. Please be patient.
                    </p>
                  </div>
                ) : (
                  <button
                    onClick={handleGenerateVideoClips}
                    disabled={isExporting}
                    className="w-full py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg font-medium hover:from-blue-700 hover:to-purple-700 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <Video className="w-5 h-5" />
                    Generate Video Clips from Images
                  </button>
                )}
              </div>
            )}

            {/* Export Button / Progress / Download */}
            {!videoJob && !isExporting && (
              <button
                onClick={handleExport}
                className="w-full py-4 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl font-medium text-lg hover:from-purple-700 hover:to-pink-700 transition-all flex items-center justify-center gap-2"
              >
                <Film className="w-6 h-6" />
                Export Video
              </button>
            )}

            {(isExporting || (videoJob && videoJob.status !== 'complete')) && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-gray-600 dark:text-gray-400 flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {videoJob?.status === 'queued' && 'Starting render...'}
                    {videoJob?.status === 'rendering' && 'Rendering frames...'}
                    {videoJob?.status === 'encoding' && 'Encoding video...'}
                  </span>
                  <span className="font-medium">{videoJob?.progress || 0}%</span>
                </div>
                <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${videoJob?.progress || 0}%` }}
                    className="h-full bg-gradient-to-r from-purple-600 to-pink-600"
                  />
                </div>
              </div>
            )}

            {videoJob?.status === 'complete' && videoJob.url && (
              <div className="space-y-4">
                <div className="flex items-center justify-center gap-2 text-green-600 dark:text-green-400">
                  <Check className="w-6 h-6" />
                  <span className="font-medium text-lg">Video Ready!</span>
                </div>
                <div className="flex gap-3">
                  <button
                    onClick={handleDownload}
                    className="flex-1 py-4 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl font-medium flex items-center justify-center gap-2"
                  >
                    <Download className="w-5 h-5" />
                    Download Video
                  </button>
                  <button
                    onClick={handleReset}
                    className="px-6 py-4 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-xl font-medium"
                  >
                    Start Over
                  </button>
                </div>
              </div>
            )}

            {/* Back Button */}
            <button
              onClick={() => setCurrentStep('generate')}
              className="mt-4 w-full py-2 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 text-sm"
            >
              ← Back to Generate
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Song Library Modal */}
      <SongLibrary
        isOpen={isLibraryOpen}
        onClose={() => setIsLibraryOpen(false)}
        onSelectSong={handleSelectSong}
        currentSongId={currentSongId}
      />

      {/* Image Edit Modal */}
      <ImageEditModal
        image={editingImageIndex !== null ? generatedImages[editingImageIndex] : null}
        index={editingImageIndex ?? 0}
        isOpen={editingImageIndex !== null}
        onClose={() => setEditingImageIndex(null)}
        onSavePrompt={handleSavePrompt}
        onRegenerate={handleRegenerateImage}
        isRegenerating={regeneratingIndex === editingImageIndex}
      />
    </div>
  )
}
