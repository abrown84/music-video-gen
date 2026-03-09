'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { Upload, Music, Play } from 'lucide-react'
import VideoWizard from '@/components/VideoWizard'
import SlideshowGenerator from '@/components/SlideshowGenerator'
import ClientOnly from '@/components/ClientOnly'
import { useAudioStore } from '@/stores/audioStore'

export default function Home() {
  const [activeTab, setActiveTab] = useState<'wizard' | 'live'>('wizard')
  const { audioFile } = useAudioStore()

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800">
      {/* Header */}
      <header className="bg-white dark:bg-gray-800 shadow-sm border-b border-gray-200 dark:border-gray-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg flex items-center justify-center">
                <Music className="w-6 h-6 text-white" />
              </div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                Music Video Gen
              </h1>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Tab Navigation */}
        <div className="flex justify-center mb-8">
          <div className="flex space-x-1 bg-gray-100 dark:bg-gray-700 p-1 rounded-lg">
            <button
              onClick={() => setActiveTab('wizard')}
              className={`flex items-center space-x-2 py-2 px-6 rounded-md font-medium transition-colors ${
                activeTab === 'wizard'
                  ? 'bg-white dark:bg-gray-600 text-purple-600 dark:text-purple-400 shadow-sm'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
              }`}
            >
              <Upload className="w-4 h-4" />
              <span>Create Video</span>
            </button>
            <button
              onClick={() => setActiveTab('live')}
              className={`flex items-center space-x-2 py-2 px-6 rounded-md font-medium transition-colors ${
                activeTab === 'live'
                  ? 'bg-white dark:bg-gray-600 text-purple-600 dark:text-purple-400 shadow-sm'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
              }`}
            >
              <Play className="w-4 h-4" />
              <span>Live Mode</span>
            </button>
          </div>
        </div>

        {/* Content Area */}
        {activeTab === 'wizard' ? (
          <ClientOnly>
            <VideoWizard />
          </ClientOnly>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-4xl mx-auto bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8"
          >
            <div className="mb-6">
              <h2 className="text-xl font-semibold mb-2">Live Slideshow Generator</h2>
              <p className="text-gray-600 dark:text-gray-400">
                Generate images in real-time as your music plays.
              </p>
            </div>

            {!audioFile ? (
              <div className="text-center py-12">
                <Upload className="w-16 h-16 text-gray-400 dark:text-gray-500 mx-auto mb-4" />
                <h3 className="text-lg font-medium mb-2">Upload Audio First</h3>
                <p className="text-gray-600 dark:text-gray-400 mb-4">
                  Switch to Create Video mode first to upload your music.
                </p>
                <button
                  onClick={() => setActiveTab('wizard')}
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors"
                >
                  Go to Create Video
                </button>
              </div>
            ) : (
              <SlideshowGenerator />
            )}
          </motion.div>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center text-gray-600 dark:text-gray-400">
            <p>&copy; 2025 Music Video Gen. AI-powered mood-based image generation.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
