'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, RefreshCw, Save, Sparkles, Copy, Check } from 'lucide-react'
import { GeneratedImage } from '@/stores/audioStore'

interface ImageEditModalProps {
  image: GeneratedImage | null
  index: number
  isOpen: boolean
  onClose: () => void
  onSavePrompt: (index: number, prompt: string) => void
  onRegenerate: (index: number, customPrompt?: string) => void
  isRegenerating: boolean
}

export default function ImageEditModal({
  image,
  index,
  isOpen,
  onClose,
  onSavePrompt,
  onRegenerate,
  isRegenerating,
}: ImageEditModalProps) {
  const [editedPrompt, setEditedPrompt] = useState('')
  const [hasChanges, setHasChanges] = useState(false)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (image) {
      setEditedPrompt(image.prompt || '')
      setHasChanges(false)
    }
  }, [image])

  useEffect(() => {
    if (image) {
      setHasChanges(editedPrompt !== image.prompt)
    }
  }, [editedPrompt, image])

  const handleCopyPrompt = async () => {
    await navigator.clipboard.writeText(editedPrompt)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleSave = () => {
    onSavePrompt(index, editedPrompt)
    setHasChanges(false)
  }

  const handleRegenerate = () => {
    onRegenerate(index, editedPrompt)
  }

  if (!image) return null

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            className="relative bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                Edit Image #{index + 1}
              </h3>
              <button
                onClick={onClose}
                className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content */}
            <div className="p-6 overflow-y-auto max-h-[calc(90vh-140px)]">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Image Preview */}
                <div className="space-y-3">
                  <div className="relative aspect-video bg-gray-100 dark:bg-gray-700 rounded-xl overflow-hidden">
                    <img
                      src={image.url}
                      alt={`Frame ${index + 1}`}
                      className="w-full h-full object-cover"
                    />
                    {isRegenerating && (
                      <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                        <div className="flex items-center gap-2 text-white">
                          <RefreshCw className="w-6 h-6 animate-spin" />
                          <span>Regenerating...</span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Image Info */}
                  <div className="grid grid-cols-3 gap-3 text-sm">
                    <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-3">
                      <span className="text-gray-500 dark:text-gray-400 block text-xs mb-1">Aspect</span>
                      <span className="text-gray-900 dark:text-white font-medium">{image.aspectRatio}</span>
                    </div>
                    <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-3">
                      <span className="text-gray-500 dark:text-gray-400 block text-xs mb-1">Seed</span>
                      <span className="text-gray-900 dark:text-white font-medium font-mono text-xs">{image.seed}</span>
                    </div>
                    <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-3">
                      <span className="text-gray-500 dark:text-gray-400 block text-xs mb-1">Generated</span>
                      <span className="text-gray-900 dark:text-white font-medium text-xs">
                        {image.timestamp.toLocaleTimeString()}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Prompt Editor */}
                <div className="space-y-4">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        Generation Prompt
                      </label>
                      <button
                        onClick={handleCopyPrompt}
                        className="flex items-center gap-1 text-xs text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 transition-colors"
                      >
                        {copied ? (
                          <>
                            <Check className="w-3 h-3 text-green-500" />
                            <span className="text-green-500">Copied!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>
                    <textarea
                      value={editedPrompt}
                      onChange={(e) => setEditedPrompt(e.target.value)}
                      placeholder="Enter a prompt for image generation..."
                      rows={8}
                      className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl text-gray-900 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none text-sm leading-relaxed"
                    />
                    <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                      Edit the prompt and click "Regenerate" to create a new image with your changes.
                    </p>
                  </div>

                  {/* Mood Tags */}
                  {image.moodTags && image.moodTags.length > 0 && (
                    <div>
                      <label className="text-sm font-medium text-gray-700 dark:text-gray-300 block mb-2">
                        Detected Moods
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {image.moodTags.map((tag, i) => (
                          <span
                            key={i}
                            className="px-3 py-1 bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 rounded-full text-xs"
                          >
                            {tag.name}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="flex items-center justify-between p-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
              <div className="text-sm text-gray-500 dark:text-gray-400">
                {hasChanges && (
                  <span className="text-amber-600 dark:text-amber-400">Unsaved changes</span>
                )}
              </div>
              <div className="flex items-center gap-3">
                {hasChanges && (
                  <button
                    onClick={handleSave}
                    className="flex items-center gap-2 px-4 py-2 text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors"
                  >
                    <Save className="w-4 h-4" />
                    Save Prompt
                  </button>
                )}
                <button
                  onClick={handleRegenerate}
                  disabled={isRegenerating}
                  className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-lg hover:from-purple-700 hover:to-pink-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isRegenerating ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <Sparkles className="w-4 h-4" />
                  )}
                  {isRegenerating ? 'Regenerating...' : 'Regenerate'}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
