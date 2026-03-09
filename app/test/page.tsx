'use client'

import { useState, useRef } from 'react'

export default function AudioTest() {
  const [audioFile, setAudioFile] = useState<File | null>(null)
  const [audioUrl, setAudioUrl] = useState<string>('')
  const [isPlaying, setIsPlaying] = useState(false)
  const [error, setError] = useState<string>('')
  const [debugInfo, setDebugInfo] = useState<any>({})
  const audioRef = useRef<HTMLAudioElement>(null)

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setAudioFile(file)
      setAudioUrl(URL.createObjectURL(file))
      setError('')
      setIsPlaying(false)
    }
  }

  const playAudio = async () => {
    if (!audioRef.current) return

    try {
      setError('')
      const playPromise = audioRef.current.play()
      if (playPromise !== undefined) {
        await playPromise
        setIsPlaying(true)
      }
    } catch (err) {
      console.error('Playback error:', err)
      if (err instanceof Error) {
        setError(err.message)
        if (err.name === 'NotAllowedError') {
          setError('Please interact with the page first to enable audio playback')
        }
      } else {
        setError('Failed to play audio')
      }
    }
  }

  const pauseAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause()
      setIsPlaying(false)
    }
  }

  const updateDebugInfo = () => {
    if (audioRef.current) {
      setDebugInfo({
        readyState: audioRef.current.readyState,
        networkState: audioRef.current.networkState,
        currentTime: audioRef.current.currentTime,
        duration: audioRef.current.duration,
        paused: audioRef.current.paused,
        ended: audioRef.current.ended,
        error: audioRef.current.error,
        src: audioRef.current.src,
        volume: audioRef.current.volume,
        muted: audioRef.current.muted
      })
    }
  }

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <div className="max-w-2xl mx-auto bg-white rounded-lg shadow-lg p-6">
        <h1 className="text-2xl font-bold mb-6">Audio Playback Test</h1>
        
        {/* File Upload */}
        <div className="mb-6">
          <label className="block text-sm font-medium mb-2">Select Audio File:</label>
          <input
            type="file"
            accept="audio/*"
            onChange={handleFileChange}
            className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
          />
        </div>

        {/* Audio Player */}
        {audioFile && (
          <div className="mb-6 p-4 bg-gray-50 rounded-lg">
            <h3 className="font-medium mb-2">File: {audioFile.name}</h3>
            <p className="text-sm text-gray-600 mb-4">
              Size: {(audioFile.size / 1024 / 1024).toFixed(2)} MB | 
              Type: {audioFile.type}
            </p>
            
            <audio
              ref={audioRef}
              src={audioUrl}
              preload="metadata"
              onLoadedMetadata={updateDebugInfo}
              onTimeUpdate={updateDebugInfo}
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              onError={(e) => {
                console.error('Audio error:', e)
                setError('Audio element error occurred')
              }}
            />
            
            <div className="flex space-x-4">
              <button
                onClick={playAudio}
                disabled={!audioFile}
                className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:bg-gray-300"
              >
                Play
              </button>
              <button
                onClick={pauseAudio}
                disabled={!audioFile || !isPlaying}
                className="px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600 disabled:bg-gray-300"
              >
                Pause
              </button>
            </div>
          </div>
        )}

        {/* Error Display */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <h3 className="font-medium text-red-800">Error:</h3>
            <p className="text-red-600">{error}</p>
          </div>
        )}

        {/* Debug Information */}
        <div className="mb-6">
          <h3 className="font-medium mb-2">Debug Information:</h3>
          <div className="bg-gray-50 p-4 rounded-lg text-sm">
            <div className="grid grid-cols-2 gap-2">
              <div><strong>Ready State:</strong> {debugInfo.readyState || 'Unknown'}</div>
              <div><strong>Network State:</strong> {debugInfo.networkState || 'Unknown'}</div>
              <div><strong>Current Time:</strong> {debugInfo.currentTime || '0'}</div>
              <div><strong>Duration:</strong> {debugInfo.duration || 'Unknown'}</div>
              <div><strong>Paused:</strong> {debugInfo.paused !== undefined ? debugInfo.paused.toString() : 'Unknown'}</div>
              <div><strong>Ended:</strong> {debugInfo.ended !== undefined ? debugInfo.ended.toString() : 'Unknown'}</div>
              <div><strong>Volume:</strong> {debugInfo.volume !== undefined ? debugInfo.volume.toString() : 'Unknown'}</div>
              <div><strong>Muted:</strong> {debugInfo.muted !== undefined ? debugInfo.muted.toString() : 'Unknown'}</div>
            </div>
            <div className="mt-2">
              <strong>Source:</strong> {debugInfo.src || 'None'}
            </div>
          </div>
        </div>

        {/* Troubleshooting Tips */}
        <div className="bg-blue-50 p-4 rounded-lg">
          <h3 className="font-medium text-blue-800 mb-2">Troubleshooting Tips:</h3>
          <ul className="text-blue-700 text-sm space-y-1">
            <li>• Click somewhere on the page before trying to play audio</li>
            <li>• Use MP3 files for best compatibility</li>
            <li>• Try smaller files (under 10MB)</li>
            <li>• Check browser console for errors</li>
            <li>• Ensure your browser supports the audio format</li>
          </ul>
        </div>
      </div>
    </div>
  )
}
