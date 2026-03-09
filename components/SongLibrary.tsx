'use client'

import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Music,
  Trash2,
  Plus,
  Image as ImageIcon,
  Film,
  Clock,
  HardDrive,
  ChevronRight,
  Loader2,
  FolderOpen,
  X
} from 'lucide-react'
import toast from 'react-hot-toast'

interface Song {
  id: number
  name: string
  filename: string
  duration: number
  file_size: number
  audio_url: string
  created_at: string
  imageCount: number
  videoCount: number
  hasAnalysis: boolean
}

interface SongLibraryProps {
  isOpen: boolean
  onClose: () => void
  onSelectSong: (song: Song) => void
  currentSongId?: number | null
}

function formatDuration(seconds: number): string {
  if (!seconds || seconds <= 0) return '--:--'
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${mins}:${secs.toString().padStart(2, '0')}`
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

function formatDate(dateString: string): string {
  const date = new Date(dateString)
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

export default function SongLibrary({ isOpen, onClose, onSelectSong, currentSongId }: SongLibraryProps) {
  const [songs, setSongs] = useState<Song[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isUploading, setIsUploading] = useState(false)
  const [storage, setStorage] = useState({ used: 0, songCount: 0 })
  const [deletingId, setDeletingId] = useState<number | null>(null)

  const fetchSongs = useCallback(async () => {
    try {
      const response = await fetch('/api/songs')
      const data = await response.json()
      if (data.success) {
        setSongs(data.songs)
        setStorage(data.storage)
      }
    } catch (error) {
      console.error('Failed to fetch songs:', error)
      toast.error('Failed to load songs')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    if (isOpen) {
      fetchSongs()
    }
  }, [isOpen, fetchSongs])

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setIsUploading(true)

    try {
      const formData = new FormData()
      formData.append('audio', file)
      formData.append('name', file.name.replace(/\.[^/.]+$/, ''))

      const response = await fetch('/api/songs', {
        method: 'POST',
        body: formData,
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Upload failed')
      }

      toast.success('Song added to library!')
      fetchSongs()

      // Auto-select the new song
      if (data.song) {
        onSelectSong(data.song)
      }

    } catch (error) {
      console.error('Upload error:', error)
      toast.error(error instanceof Error ? error.message : 'Failed to upload song')
    } finally {
      setIsUploading(false)
      // Reset input
      e.target.value = ''
    }
  }

  const handleDelete = async (songId: number, e: React.MouseEvent) => {
    e.stopPropagation()

    if (!confirm('Delete this song and all its images/videos?')) return

    setDeletingId(songId)

    try {
      const response = await fetch(`/api/songs?id=${songId}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        throw new Error('Failed to delete')
      }

      toast.success('Song deleted')
      fetchSongs()

      // If we deleted the current song, notify parent
      if (currentSongId === songId) {
        onSelectSong(null as unknown as Song)
      }

    } catch (error) {
      console.error('Delete error:', error)
      toast.error('Failed to delete song')
    } finally {
      setDeletingId(null)
    }
  }

  if (!isOpen) return null

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-lg max-h-[80vh] overflow-hidden"
          onClick={e => e.stopPropagation()}
        >
          {/* Header */}
          <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg flex items-center justify-center">
                <FolderOpen className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="text-lg font-semibold">Song Library</h2>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {storage.songCount} songs · {formatFileSize(storage.used)} used
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Song List */}
          <div className="overflow-y-auto max-h-[50vh] p-2">
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-purple-500" />
              </div>
            ) : songs.length === 0 ? (
              <div className="text-center py-12 text-gray-500 dark:text-gray-400">
                <Music className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>No songs yet</p>
                <p className="text-sm">Add your first song to get started</p>
              </div>
            ) : (
              <div className="space-y-1">
                {songs.map(song => (
                  <motion.button
                    key={song.id}
                    onClick={() => {
                      onSelectSong(song)
                      onClose()
                    }}
                    className={`w-full p-3 rounded-xl text-left transition-all flex items-center gap-3 group ${
                      currentSongId === song.id
                        ? 'bg-purple-100 dark:bg-purple-900/30 border-2 border-purple-500'
                        : 'hover:bg-gray-100 dark:hover:bg-gray-700 border-2 border-transparent'
                    }`}
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.99 }}
                  >
                    {/* Icon */}
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                      currentSongId === song.id
                        ? 'bg-purple-500 text-white'
                        : 'bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400'
                    }`}>
                      <Music className="w-5 h-5" />
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{song.name}</p>
                      <div className="flex items-center gap-3 text-xs text-gray-500 dark:text-gray-400">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {formatDuration(song.duration)}
                        </span>
                        <span className="flex items-center gap-1">
                          <ImageIcon className="w-3 h-3" />
                          {song.imageCount}
                        </span>
                        {song.videoCount > 0 && (
                          <span className="flex items-center gap-1">
                            <Film className="w-3 h-3" />
                            {song.videoCount}
                          </span>
                        )}
                        <span>{formatFileSize(song.file_size)}</span>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2">
                      <button
                        onClick={(e) => handleDelete(song.id, e)}
                        disabled={deletingId === song.id}
                        className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg opacity-0 group-hover:opacity-100 transition-all"
                      >
                        {deletingId === song.id ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Trash2 className="w-4 h-4" />
                        )}
                      </button>
                      <ChevronRight className={`w-5 h-5 transition-colors ${
                        currentSongId === song.id ? 'text-purple-500' : 'text-gray-300 dark:text-gray-600'
                      }`} />
                    </div>
                  </motion.button>
                ))}
              </div>
            )}
          </div>

          {/* Footer - Add Song */}
          <div className="p-4 border-t border-gray-200 dark:border-gray-700">
            <label className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-medium transition-all cursor-pointer ${
              isUploading
                ? 'bg-gray-100 dark:bg-gray-700 text-gray-400'
                : 'bg-gradient-to-r from-purple-600 to-pink-600 text-white hover:from-purple-700 hover:to-pink-700'
            }`}>
              {isUploading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Uploading...
                </>
              ) : (
                <>
                  <Plus className="w-5 h-5" />
                  Add Song
                </>
              )}
              <input
                type="file"
                accept="audio/*,.mp3,.wav,.m4a,.ogg"
                onChange={handleFileUpload}
                disabled={isUploading}
                className="hidden"
              />
            </label>

            {/* Storage warning */}
            {storage.used > 400 * 1024 * 1024 && (
              <p className="text-center text-xs text-orange-500 mt-2 flex items-center justify-center gap-1">
                <HardDrive className="w-3 h-3" />
                Storage usage is high. Consider deleting unused songs.
              </p>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}
