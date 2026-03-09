'use client'

import { motion } from 'framer-motion'
import { useAudioStore } from '@/stores/audioStore'
import { EMOTION_PALETTES } from '@/utils/audioAnalysis'
import { getTempoDescription, getTempoConfidenceColor } from '@/utils/tempoDetection'

export default function MoodAnalysis() {
  const { moodTags, valence, arousal, tempo, tempoConfidence, isAnalyzing } = useAudioStore()

  if (isAnalyzing) {
    return (
      <div className="space-y-4">
        <div className="flex items-center space-x-2">
          <div className="w-4 h-4 bg-primary-500 rounded-full animate-pulse"></div>
          <span className="text-primary-600 dark:text-primary-400 font-medium">Analyzing audio mood...</span>
        </div>
        <div className="h-32 bg-gray-100 dark:bg-gray-800 rounded-lg animate-pulse"></div>
      </div>
    )
  }

  if (moodTags.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500 dark:text-gray-400">
        <p>No mood analysis available</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Top mood tags */}
      <div>
        <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-4">Detected Moods</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {moodTags.slice(0, 6).map((tag, index) => (
            <motion.div
              key={tag.name}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: index * 0.1 }}
              className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4 hover:shadow-md transition-shadow"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="font-medium text-gray-900 dark:text-gray-100 capitalize">{tag.name}</span>
                <span className="text-sm text-gray-500 dark:text-gray-400">
                  {Math.round(tag.confidence * 100)}%
                </span>
              </div>
              
              {/* Confidence bar */}
              <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${tag.confidence * 100}%` }}
                  transition={{ duration: 0.8, delay: index * 0.1 }}
                  className="bg-gradient-to-r from-primary-500 to-secondary-500 h-2 rounded-full"
                />
              </div>
              
              {/* Score */}
              <div className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                Score: {tag.score.toFixed(2)}
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Mood details */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Valence */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200 rounded-lg p-4"
        >
          <h4 className="font-medium text-blue-900 mb-2">Mood Valence</h4>
          <div className="text-2xl font-bold text-blue-600 mb-2">
            {valence !== null ? (valence > 0.5 ? 'Positive' : 'Negative') : 'N/A'}
          </div>
          {valence !== null && (
            <div className="space-y-2">
              <div className="flex justify-between text-sm text-blue-700">
                <span>Negative</span>
                <span>Positive</span>
              </div>
              <div className="w-full bg-blue-200 rounded-full h-2">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${valence * 100}%` }}
                  transition={{ duration: 1, delay: 0.3 }}
                  className="bg-blue-600 h-2 rounded-full"
                />
              </div>
              <div className="text-sm text-blue-600 text-center">
                {Math.round(valence * 100)}%
              </div>
            </div>
          )}
        </motion.div>

        {/* Arousal */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="bg-gradient-to-br from-green-50 to-emerald-50 border border-green-200 rounded-lg p-4"
        >
          <h4 className="font-medium text-green-900 mb-2">Energy Level</h4>
          <div className="text-2xl font-bold text-green-600 mb-2">
            {arousal !== null ? (arousal > 0.5 ? 'High' : 'Low') : 'N/A'}
          </div>
          {arousal !== null && (
            <div className="space-y-2">
              <div className="flex justify-between text-sm text-green-700">
                <span>Calm</span>
                <span>Energetic</span>
              </div>
              <div className="w-full bg-green-200 rounded-full h-2">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${arousal * 100}%` }}
                  transition={{ duration: 1, delay: 0.4 }}
                  className="bg-green-600 h-2 rounded-full"
                />
              </div>
              <div className="text-sm text-green-600 text-center">
                {Math.round(arousal * 100)}%
              </div>
            </div>
          )}
        </motion.div>

        {/* Tempo */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.4 }}
          className="bg-gradient-to-br from-purple-50 to-pink-50 border border-purple-200 rounded-lg p-4"
        >
          <h4 className="font-medium text-purple-900 mb-2">Tempo</h4>
          <div className="text-2xl font-bold text-purple-600 mb-2">
            {tempo !== null ? `${Math.round(tempo)} BPM` : 'N/A'}
          </div>
          {tempo !== null && (
            <div className="space-y-2">
              <div className="text-sm text-purple-700">
                {getTempoDescription(tempo).label}
              </div>
              <div className="w-full bg-purple-200 rounded-full h-2">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min((tempo / 200) * 100, 100)}%` }}
                  transition={{ duration: 1, delay: 0.5 }}
                  className="bg-purple-600 h-2 rounded-full"
                />
              </div>
              <div className="text-sm text-purple-600 text-center">
                {getTempoDescription(tempo).musicalTerm}
              </div>
              {tempoConfidence !== null && (
                <div className="text-xs text-center">
                  <span className={`font-medium ${getTempoConfidenceColor(tempoConfidence)}`}>
                    Confidence: {Math.round(tempoConfidence * 100)}%
                  </span>
                  {tempoConfidence < 0.6 && (
                    <div className="text-xs text-orange-600 mt-1">
                      ⚠️ Low confidence - may be inaccurate
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </motion.div>
      </div>

      {/* Color palette preview */}
      {moodTags.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.6 }}
          className="bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4"
        >
          <h4 className="font-medium text-gray-900 dark:text-gray-100 mb-3">Suggested Color Palette</h4>
          <div className="flex flex-wrap gap-2">
            {moodTags.slice(0, 3).map((tag) => {
              const palette = EMOTION_PALETTES[tag.name]
              if (!palette) return null
              
              return (
                <div key={tag.name} className="text-center">
                  <div className="text-sm font-medium text-gray-700 dark:text-gray-300 capitalize mb-2">
                    {tag.name}
                  </div>
                  <div className="flex gap-1">
                    {palette.colors.slice(0, 3).map((color, index) => (
                      <div
                        key={index}
                        className="w-8 h-8 rounded-full border-2 border-white dark:border-gray-700 shadow-sm"
                        style={{
                          background: `linear-gradient(45deg, ${getColorFromName(color)})`
                        }}
                        title={color}
                      />
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        </motion.div>
      )}
    </div>
  )
}

// Helper function to convert color names to CSS colors
function getColorFromName(colorName: string): string {
  const colorMap: Record<string, string> = {
    'warm golden': '#fbbf24, #f59e0b',
    'bright yellow': '#fde047, #facc15',
    'sky blue': '#0ea5e9, #0284c7',
    'deep blue': '#1e40af, #1e3a8a',
    'muted purple': '#8b5cf6, #7c3aed',
    'soft gray': '#9ca3af, #6b7280',
    'vibrant red': '#ef4444, #dc2626',
    'electric blue': '#06b6d4, #0891b2',
    'bright orange': '#f97316, #ea580c',
    'soft green': '#10b981, #059669',
    'gentle blue': '#60a5fa, #3b82f6',
    'warm beige': '#f5f5dc, #f0e68c',
    'deep black': '#000000, #1f2937',
    'dark purple': '#581c87, #4c1d95',
    'charcoal gray': '#374151, #1f2937',
    'soft pink': '#f9a8d4, #ec4899',
    'warm red': '#f87171, #ef4444',
    'gentle purple': '#c084fc, #a855f7',
    'golden': '#fbbf24, #f59e0b',
    'deep red': '#b91c1c, #991b1b',
    'royal blue': '#1d4ed8, #1e40af',
    'sepia': '#a16207, #92400e',
    'warm brown': '#92400e, #78350f',
    'soft yellow': '#fde047, #facc15',
    'dark red': '#b91c1c, #991b1b',
    'dark orange': '#c2410c, #a16207',
    'dark green': '#166534, #14532d',
    'muted blue': '#1e40af, #1e3a8a',
    'shadow black': '#000000, #111827',
    'bright rainbow': '#ef4444, #f97316, #fde047, #10b981, #3b82f6, #8b5cf6, #ec4899',
    'vibrant colors': '#ef4444, #f97316, #fde047, #10b981, #3b82f6, #8b5cf6, #ec4899',
    'pure white': '#ffffff, #f9fafb',
    'deep purple': '#581c87, #4c1d95',
    'dark blue': '#1e3a8a, #1e40af',
    'earth tones': '#92400e, #78350f, #451a03',
    'muted gray': '#6b7280, #4b5563',
    'soft blue': '#60a5fa, #3b82f6',
    'gentle green': '#34d399, #10b981',
    'warm yellow': '#fbbf24, #f59e0b',
    'deep brown': '#451a03, #292524',
    'quiet spaces': '#6b7280, #4b5563',
    'reflection': '#60a5fa, #3b82f6',
    'new beginnings': '#10b981, #059669',
    'light': '#fde047, #fbbf24',
    'quiet moments': '#6b7280, #4b5563',
    'seriousness': '#374151, #1f2937',
    'celebration': '#fde047, #fbbf24',
    'pure joy': '#10b981, #059669',
    'secrets': '#581c87, #4c1d95',
    'unknown depths': '#1e3a8a, #1e40af'
  }
  
  return colorMap[colorName] || '#6b7280, #4b5563'
}
