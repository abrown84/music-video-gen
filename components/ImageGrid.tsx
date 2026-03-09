'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Download, Trash2, Eye, Heart, Share2, Info } from 'lucide-react'
import { useAudioStore } from '@/stores/audioStore'
import { downloadImage } from '@/utils/imageGeneration'
import toast from 'react-hot-toast'

export default function ImageGrid() {
  const { generatedImages, clearGeneratedImages } = useAudioStore()
  const [selectedImage, setSelectedImage] = useState<string | null>(null)
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')

  if (generatedImages.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="w-24 h-24 mx-auto bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mb-4">
          <Eye className="w-12 h-12 text-gray-400 dark:text-gray-500" />
        </div>
        <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">No Images Generated Yet</h3>
        <p className="text-gray-500 dark:text-gray-400 mb-6">
          Upload an audio file and generate mood-matched images to see them here.
        </p>
        <div className="flex items-center justify-center space-x-2 text-sm text-gray-400 dark:text-gray-500">
          <Info className="w-4 h-4" />
          <span>Images will appear here after generation</span>
        </div>
      </div>
    )
  }

  const handleDownload = (imageId: string) => {
    const image = generatedImages.find(img => img.id === imageId)
    if (image) {
      downloadImage(image)
      toast.success('Image downloaded!')
    }
  }

  const handleDelete = (imageId: string) => {
    // In a real app, this would remove from the store
    toast.success('Image deleted!')
  }

  const handleShare = (imageId: string) => {
    // In a real app, this would share the image
    toast.success('Share feature coming soon!')
  }

  const handleLike = (imageId: string) => {
    // In a real app, this would like the image
    toast.success('Image liked!')
  }

  return (
    <div className="space-y-6">
      {/* Header with controls */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">
            Generated Images ({generatedImages.length})
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Your mood-matched AI-generated visuals
          </p>
        </div>
        
        <div className="flex items-center space-x-3">
          {/* View mode toggle */}
          <div className="flex bg-gray-100 dark:bg-gray-700 rounded-lg p-1">
            <button
              onClick={() => setViewMode('grid')}
              className={`px-3 py-1 rounded-md text-sm font-medium transition-colors ${
                viewMode === 'grid'
                  ? 'bg-white dark:bg-gray-600 text-gray-900 dark:text-gray-100 shadow-sm'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
              }`}
            >
              Grid
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`px-3 py-1 rounded-md text-sm font-medium transition-colors ${
                viewMode === 'list'
                  ? 'bg-white dark:bg-gray-600 text-gray-900 dark:text-gray-100 shadow-sm'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
              }`}
            >
              List
            </button>
          </div>
          
          {/* Clear all button */}
          <button
            onClick={clearGeneratedImages}
            className="px-3 py-2 text-sm text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-md transition-colors flex items-center space-x-2"
          >
            <Trash2 className="w-4 h-4" />
            <span>Clear All</span>
          </button>
        </div>
      </div>

      {/* Images Grid/List */}
      <AnimatePresence>
        {viewMode === 'grid' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {generatedImages.map((image, index) => (
              <motion.div
                key={image.id}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.3, delay: index * 0.1 }}
                className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden hover:shadow-lg transition-shadow"
              >
                {/* Image */}
                <div className="relative aspect-square bg-gray-100 dark:bg-gray-700">
                  <img
                    src={image.url}
                    alt={`Generated image ${image.id}`}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      const target = e.target as HTMLImageElement
                      target.src = 'https://via.placeholder.com/400x400?text=Image+Error'
                    }}
                  />
                  
                  {/* Overlay on hover */}
                  <div className="absolute inset-0 bg-black bg-opacity-0 hover:bg-opacity-20 transition-all duration-200 flex items-center justify-center">
                    <div className="opacity-0 hover:opacity-100 transition-opacity duration-200 flex space-x-2">
                      <button
                        onClick={() => setSelectedImage(image.id)}
                        className="p-2 bg-white dark:bg-gray-800 rounded-full shadow-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                        title="View details"
                      >
                        <Eye className="w-4 h-4 text-gray-700 dark:text-gray-300" />
                      </button>
                      <button
                        onClick={() => handleDownload(image.id)}
                        className="p-2 bg-white dark:bg-gray-800 rounded-full shadow-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                        title="Download"
                      >
                        <Download className="w-4 h-4 text-gray-700 dark:text-gray-300" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Image info */}
                <div className="p-4 space-y-3">
                  {/* Mood tags */}
                  <div className="flex flex-wrap gap-1">
                    {image.moodTags.slice(0, 3).map((tag) => (
                      <span
                        key={tag.name}
                        className="px-2 py-1 bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 text-xs rounded-full"
                      >
                        {tag.name}
                      </span>
                    ))}
                    {image.moodTags.length > 3 && (
                      <span className="px-2 py-1 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 text-xs rounded-full">
                        +{image.moodTags.length - 3}
                      </span>
                    )}
                  </div>

                  {/* Image details */}
                  <div className="text-sm text-gray-600 dark:text-gray-400 space-y-1">
                    <div className="flex justify-between">
                      <span>Aspect: {image.aspectRatio}</span>
                      <span>Seed: {image.seed}</span>
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-500">
                      {image.timestamp.toLocaleString()}
                    </div>
                  </div>

                  {/* Action buttons */}
                  <div className="flex items-center justify-between pt-2 border-t border-gray-100 dark:border-gray-700">
                    <button
                      onClick={() => handleLike(image.id)}
                      className="p-2 text-gray-400 dark:text-gray-500 hover:text-red-500 dark:hover:text-red-400 transition-colors"
                      title="Like"
                    >
                      <Heart className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleShare(image.id)}
                      className="p-2 text-gray-400 dark:text-gray-500 hover:text-blue-500 dark:hover:text-blue-400 transition-colors"
                      title="Share"
                    >
                      <Share2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(image.id)}
                      className="p-2 text-gray-400 dark:text-gray-500 hover:text-red-500 dark:hover:text-red-400 transition-colors"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="space-y-4">
            {generatedImages.map((image, index) => (
              <motion.div
                key={image.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                transition={{ duration: 0.3, delay: index * 0.1 }}
                className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
              >
                <div className="flex items-center space-x-4">
                  {/* Thumbnail */}
                  <div className="w-20 h-20 bg-gray-100 rounded-lg overflow-hidden flex-shrink-0">
                    <img
                      src={image.url}
                      alt={`Generated image ${image.id}`}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-medium text-gray-900 truncate">
                        Generated Image {index + 1}
                      </h4>
                      <span className="text-sm text-gray-500">
                        {image.timestamp.toLocaleString()}
                      </span>
                    </div>
                    
                    {/* Mood tags */}
                    <div className="flex flex-wrap gap-1 mb-2">
                      {image.moodTags.slice(0, 4).map((tag) => (
                        <span
                          key={tag.name}
                          className="px-2 py-1 bg-primary-100 text-primary-700 text-xs rounded-full"
                        >
                          {tag.name}
                        </span>
                      ))}
                    </div>

                    {/* Details */}
                    <div className="text-sm text-gray-600">
                      Aspect: {image.aspectRatio} • Seed: {image.seed}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center space-x-2 flex-shrink-0">
                    <button
                      onClick={() => setSelectedImage(image.id)}
                      className="p-2 text-gray-400 hover:text-gray-600 transition-colors"
                      title="View details"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDownload(image.id)}
                      className="p-2 text-gray-400 hover:text-gray-600 transition-colors"
                      title="Download"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(image.id)}
                      className="p-2 text-gray-400 hover:text-red-500 transition-colors"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </AnimatePresence>

      {/* Image Detail Modal */}
      {selectedImage && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
          onClick={() => setSelectedImage(null)}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {(() => {
              const image = generatedImages.find(img => img.id === selectedImage)
              if (!image) return null

              return (
                <div className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-xl font-semibold text-gray-900">Image Details</h3>
                    <button
                      onClick={() => setSelectedImage(null)}
                      className="p-2 text-gray-400 hover:text-gray-600 transition-colors"
                    >
                      <Eye className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Image */}
                    <div className="bg-gray-100 rounded-lg overflow-hidden">
                      <img
                        src={image.url}
                        alt={`Generated image ${image.id}`}
                        className="w-full h-full object-contain"
                      />
                    </div>

                    {/* Details */}
                    <div className="space-y-4">
                      <div>
                        <h4 className="font-medium text-gray-900 mb-2">Generation Prompt</h4>
                        <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded-lg">
                          {image.prompt}
                        </p>
                      </div>

                      <div>
                        <h4 className="font-medium text-gray-900 mb-2">Mood Analysis</h4>
                        <div className="space-y-2">
                          {image.moodTags.map((tag) => (
                            <div key={tag.name} className="flex items-center justify-between">
                              <span className="text-sm text-gray-700 capitalize">{tag.name}</span>
                              <div className="flex items-center space-x-2">
                                <div className="w-20 bg-gray-200 rounded-full h-2">
                                  <div
                                    className="bg-primary-500 h-2 rounded-full"
                                    style={{ width: `${tag.confidence * 100}%` }}
                                  />
                                </div>
                                <span className="text-xs text-gray-500 w-8 text-right">
                                  {Math.round(tag.confidence * 100)}%
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <h4 className="font-medium text-gray-900 mb-1">Aspect Ratio</h4>
                          <p className="text-sm text-gray-600">{image.aspectRatio}</p>
                        </div>
                        <div>
                          <h4 className="font-medium text-gray-900 mb-1">Seed</h4>
                          <p className="text-sm text-gray-600">{image.seed}</p>
                        </div>
                        <div>
                          <h4 className="font-medium text-gray-900 mb-1">Generated</h4>
                          <p className="text-sm text-gray-600">
                            {image.timestamp.toLocaleString()}
                          </p>
                        </div>
                        <div>
                          <h4 className="font-medium text-gray-900 mb-1">ID</h4>
                          <p className="text-sm text-gray-600 font-mono text-xs">
                            {image.id}
                          </p>
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex space-x-3 pt-4">
                        <button
                          onClick={() => handleDownload(image.id)}
                          className="flex-1 flex items-center justify-center space-x-2 btn-primary"
                        >
                          <Download className="w-4 h-4" />
                          <span>Download</span>
                        </button>
                        <button
                          onClick={() => handleShare(image.id)}
                          className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-800 font-medium rounded-lg transition-colors flex items-center space-x-2"
                        >
                          <Share2 className="w-4 h-4" />
                          <span>Share</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )
            })()}
          </motion.div>
        </motion.div>
      )}
    </div>
  )
}
