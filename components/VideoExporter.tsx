'use client'

import React, { useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useAudioStore, VideoJob, VideoSettings } from '@/stores/audioStore'
import { Film, Settings, Download, X, Loader2, Check, AlertCircle } from 'lucide-react'

/**
 * VideoExporter component
 * Provides UI for exporting generated images as a music video
 */
export function VideoExporter() {
  const {
    generatedImages,
    audioFile,
    beats,
    videoSettings,
    updateVideoSettings,
    videoJob,
    setVideoJob,
    isExporting,
    setExporting,
  } = useAudioStore()

  const [showSettings, setShowSettings] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Check if we have enough content to export
  const canExport = generatedImages.length >= 3 && audioFile !== null

  // Start video export
  const handleExport = useCallback(async () => {
    if (!canExport || !audioFile) return

    setError(null)
    setExporting(true)

    try {
      // Determine format based on aspect ratio of first image
      const firstImage = generatedImages[0]
      let format: '16:9' | '9:16' | '1:1' = '16:9'
      if (firstImage?.aspectRatio === '9:16') format = '9:16'
      else if (firstImage?.aspectRatio === '1:1') format = '1:1'

      // Prepare image data
      const images = generatedImages.map(img => ({
        url: img.url,
        prompt: img.prompt,
      }))

      // Start render request
      const response = await fetch('/api/render-video', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          images,
          audioUrl: audioFile.url,
          beats,
          audioDuration: audioFile.duration,
          settings: {
            ...videoSettings,
            format,
          },
        }),
      })

      const data = await response.json()

      if (!data.success) {
        throw new Error(data.error || 'Failed to start render')
      }

      // Set initial job status
      setVideoJob({
        jobId: data.jobId,
        status: 'queued',
        progress: 0,
      })

      // Start polling for progress
      pollRenderProgress(data.jobId)

    } catch (err) {
      console.error('Export failed:', err)
      setError(err instanceof Error ? err.message : 'Export failed')
      setExporting(false)
    }
  }, [canExport, audioFile, generatedImages, beats, videoSettings, setVideoJob, setExporting])

  // Poll for render progress
  const pollRenderProgress = useCallback(async (jobId: string) => {
    const pollInterval = 2000 // 2 seconds

    const poll = async () => {
      try {
        const response = await fetch(`/api/render-video?jobId=${jobId}`)
        const data = await response.json()

        if (!data.success) {
          setVideoJob({
            jobId,
            status: 'error',
            progress: 0,
            error: data.error,
          })
          setExporting(false)
          return
        }

        setVideoJob({
          jobId,
          status: data.status,
          progress: data.progress,
          url: data.videoUrl,
          error: data.error,
        })

        if (data.status === 'complete') {
          setExporting(false)
        } else if (data.status === 'error') {
          setError(data.error || 'Render failed')
          setExporting(false)
        } else {
          // Continue polling
          setTimeout(poll, pollInterval)
        }
      } catch (err) {
        console.error('Poll failed:', err)
        setError('Failed to check render status')
        setExporting(false)
      }
    }

    poll()
  }, [setVideoJob, setExporting])

  // Download the rendered video
  const handleDownload = useCallback(() => {
    if (videoJob?.url) {
      const link = document.createElement('a')
      link.href = videoJob.url
      link.download = `music-video-${Date.now()}.mp4`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
    }
  }, [videoJob])

  if (!canExport && !videoJob) {
    return null
  }

  return (
    <div className="relative">
      {/* Main Export Button */}
      {!videoJob && (
        <motion.button
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          onClick={() => setShowSettings(true)}
          disabled={!canExport}
          className={`
            flex items-center gap-2 px-6 py-3 rounded-lg font-medium
            transition-colors duration-200
            ${canExport
              ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white hover:from-purple-700 hover:to-pink-700'
              : 'bg-gray-300 text-gray-500 cursor-not-allowed'
            }
          `}
        >
          <Film className="w-5 h-5" />
          Export Video
        </motion.button>
      )}

      {/* Render Progress */}
      {videoJob && videoJob.status !== 'complete' && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 min-w-[300px]"
        >
          <div className="flex items-center gap-3 mb-4">
            {videoJob.status === 'error' ? (
              <AlertCircle className="w-6 h-6 text-red-500" />
            ) : (
              <Loader2 className="w-6 h-6 text-purple-500 animate-spin" />
            )}
            <span className="font-medium text-gray-900 dark:text-white">
              {videoJob.status === 'queued' && 'Queued...'}
              {videoJob.status === 'rendering' && 'Rendering...'}
              {videoJob.status === 'error' && 'Error'}
            </span>
          </div>

          {/* Progress bar */}
          <div className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${videoJob.progress}%` }}
              className="h-full bg-gradient-to-r from-purple-600 to-pink-600"
            />
          </div>

          <div className="mt-2 text-sm text-gray-500 dark:text-gray-400">
            {videoJob.progress}% complete
          </div>

          {videoJob.error && (
            <div className="mt-3 text-sm text-red-500">
              {videoJob.error}
            </div>
          )}
        </motion.div>
      )}

      {/* Download Complete */}
      {videoJob?.status === 'complete' && videoJob.url && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6"
        >
          <div className="flex items-center gap-3 mb-4">
            <Check className="w-6 h-6 text-green-500" />
            <span className="font-medium text-gray-900 dark:text-white">
              Video Ready!
            </span>
          </div>

          <div className="flex gap-3">
            <button
              onClick={handleDownload}
              className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-lg hover:from-purple-700 hover:to-pink-700 transition-colors"
            >
              <Download className="w-4 h-4" />
              Download
            </button>

            <button
              onClick={() => setVideoJob(null)}
              className="px-4 py-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
            >
              Dismiss
            </button>
          </div>
        </motion.div>
      )}

      {/* Settings Modal */}
      <AnimatePresence>
        {showSettings && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowSettings(false)}
              className="fixed inset-0 bg-black/50 z-40"
            />

            {/* Modal */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-full max-w-md bg-white dark:bg-gray-800 rounded-xl shadow-xl p-6"
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Export Settings
                </h3>
                <button
                  onClick={() => setShowSettings(false)}
                  className="p-2 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* FPS Setting */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Frame Rate
                </label>
                <div className="flex gap-2">
                  {([30, 60] as const).map((fps) => (
                    <button
                      key={fps}
                      onClick={() => updateVideoSettings({ fps })}
                      className={`
                        flex-1 py-2 px-4 rounded-lg border transition-colors
                        ${videoSettings.fps === fps
                          ? 'border-purple-500 bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-300'
                          : 'border-gray-300 dark:border-gray-600 hover:border-gray-400'
                        }
                      `}
                    >
                      {fps} FPS
                    </button>
                  ))}
                </div>
              </div>

              {/* Quality Setting */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Quality
                </label>
                <div className="flex gap-2">
                  {(['low', 'medium', 'high'] as const).map((quality) => (
                    <button
                      key={quality}
                      onClick={() => updateVideoSettings({ quality })}
                      className={`
                        flex-1 py-2 px-4 rounded-lg border transition-colors capitalize
                        ${videoSettings.quality === quality
                          ? 'border-purple-500 bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-300'
                          : 'border-gray-300 dark:border-gray-600 hover:border-gray-400'
                        }
                      `}
                    >
                      {quality}
                    </button>
                  ))}
                </div>
              </div>

              {/* Transition Duration */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Transition Duration: {videoSettings.transitionDuration}s
                </label>
                <input
                  type="range"
                  min="0.1"
                  max="2"
                  step="0.1"
                  value={videoSettings.transitionDuration}
                  onChange={(e) => updateVideoSettings({ transitionDuration: parseFloat(e.target.value) })}
                  className="w-full"
                />
              </div>

              {/* Waveform Toggle */}
              <div className="mb-6">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={videoSettings.showWaveform}
                    onChange={(e) => updateVideoSettings({ showWaveform: e.target.checked })}
                    className="w-4 h-4 text-purple-600 rounded focus:ring-purple-500"
                  />
                  <span className="text-sm text-gray-700 dark:text-gray-300">
                    Show waveform overlay
                  </span>
                </label>
              </div>

              {/* Error Message */}
              {error && (
                <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-sm text-red-600 dark:text-red-400">
                  {error}
                </div>
              )}

              {/* Summary */}
              <div className="mb-6 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg text-sm text-gray-600 dark:text-gray-400">
                <div className="font-medium text-gray-900 dark:text-white mb-2">Summary</div>
                <ul className="space-y-1">
                  <li>{generatedImages.length} images</li>
                  <li>{beats.length} beats detected</li>
                  <li>{audioFile?.duration.toFixed(1)}s duration</li>
                </ul>
              </div>

              {/* Export Button */}
              <button
                onClick={() => {
                  setShowSettings(false)
                  handleExport()
                }}
                disabled={isExporting}
                className="w-full py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-lg font-medium hover:from-purple-700 hover:to-pink-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {isExporting ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Exporting...
                  </>
                ) : (
                  <>
                    <Film className="w-5 h-5" />
                    Start Export
                  </>
                )}
              </button>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  )
}
