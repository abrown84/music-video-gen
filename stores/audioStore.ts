import { create } from 'zustand'
import { devtools, persist } from 'zustand/middleware'

export interface AudioFile {
  file: File
  name: string
  duration: number
  url: string // Blob URL for local playback
  serverUrl?: string // Server URL for Remotion rendering (e.g., /audio/xxx.mp3)
}

export interface MoodTag {
  name: string
  score: number
  confidence: number
}

export interface GeneratedImage {
  id: string
  url: string
  prompt: string
  moodTags: MoodTag[]
  aspectRatio: string
  seed: number
  timestamp: Date
}

export interface GenerationSettings {
  aspectRatio: '1:1' | '9:16' | '16:9' | '4:5'
  intensity: number // 1-5
  coherence: number // 1-5
  stylePack: string
  seed: number | null
  provider: 'auto' | 'comfyui' | 'dalle'
}

// Beat timestamp for video synchronization
export interface BeatTimestamp {
  time: number      // seconds from start
  strength: number  // 0-1
}

// Audio segment with mood for different parts of the song
export interface AudioSegment {
  startTime: number
  endTime: number
  mood: string
  energy: number
}

// Video render job status
export interface VideoJob {
  jobId: string
  status: 'queued' | 'rendering' | 'encoding' | 'complete' | 'error'
  progress: number  // 0-100
  url?: string
  error?: string
}

// Video export settings
export interface VideoSettings {
  fps: 30 | 60
  quality: 'low' | 'medium' | 'high'
  transitionDuration: number  // seconds
  showWaveform: boolean
}

interface AudioStore {
  // Audio state
  audioFile: AudioFile | null
  isAnalyzing: boolean
  isGenerating: boolean

  // Analysis results
  moodTags: MoodTag[]
  valence: number | null
  arousal: number | null
  tempo: number | null
  tempoConfidence: number | null
  beats: BeatTimestamp[]
  segments: AudioSegment[]
  aiDescription: string | null
  aiVisualPrompt: string | null

  // Generated images
  generatedImages: GeneratedImage[]

  // Settings
  generationSettings: GenerationSettings
  videoSettings: VideoSettings

  // Video export
  videoJob: VideoJob | null
  isExporting: boolean

  // Actions
  setAudioFile: (file: AudioFile | null) => void
  setAnalyzing: (analyzing: boolean) => void
  setGenerating: (generating: boolean) => void
  setMoodTags: (tags: MoodTag[]) => void
  setAudioAnalysis: (analysis: { tags: MoodTag[]; valence: number; arousal: number; tempo: number; tempoConfidence: number; description?: string; visualPrompt?: string }) => void
  setEnhancedAnalysis: (analysis: {
    tags: MoodTag[]
    valence: number
    arousal: number
    tempo: number
    tempoConfidence: number
    beats: BeatTimestamp[]
    segments: AudioSegment[]
  }) => void
  setBeats: (beats: BeatTimestamp[]) => void
  setSegments: (segments: AudioSegment[]) => void
  addGeneratedImage: (image: GeneratedImage) => void
  deleteGeneratedImage: (imageId: string) => void
  replaceGeneratedImage: (index: number, image: GeneratedImage) => void
  removeGeneratedImage: (index: number) => void
  updateImagePrompt: (index: number, prompt: string) => void
  clearGeneratedImages: () => void
  updateGenerationSettings: (settings: Partial<GenerationSettings>) => void
  updateVideoSettings: (settings: Partial<VideoSettings>) => void
  setVideoJob: (job: VideoJob | null) => void
  setExporting: (exporting: boolean) => void
  reset: () => void
}

const initialState = {
  audioFile: null,
  isAnalyzing: false,
  isGenerating: false,
  moodTags: [],
  valence: null,
  arousal: null,
  tempo: null,
  tempoConfidence: null,
  beats: [] as BeatTimestamp[],
  segments: [] as AudioSegment[],
  aiDescription: null as string | null,
  aiVisualPrompt: null as string | null,
  generatedImages: [],
  generationSettings: {
    aspectRatio: '1:1' as const,
    intensity: 3,
    coherence: 3,
    stylePack: 'default',
    seed: null,
    provider: 'auto' as const,
  },
  videoSettings: {
    fps: 30 as const,
    quality: 'medium' as const,
    transitionDuration: 0.5,
    showWaveform: true,
  },
  videoJob: null,
  isExporting: false,
}

export const useAudioStore = create<AudioStore>()(
  devtools(
    persist(
      (set, get) => ({
        ...initialState,
        
        setAudioFile: (file) => set({ audioFile: file }),
        
        setAnalyzing: (analyzing) => set({ isAnalyzing: analyzing }),
        
        setGenerating: (generating) => set({ isGenerating: generating }),
        
        setMoodTags: (tags) => set({ moodTags: tags }),
        
        setAudioAnalysis: (analysis) => set({
          moodTags: analysis.tags,
          valence: analysis.valence,
          arousal: analysis.arousal,
          tempo: analysis.tempo,
          tempoConfidence: analysis.tempoConfidence,
          aiDescription: analysis.description || null,
          aiVisualPrompt: analysis.visualPrompt || null,
        }),

        setEnhancedAnalysis: (analysis) => set({
          moodTags: analysis.tags,
          valence: analysis.valence,
          arousal: analysis.arousal,
          tempo: analysis.tempo,
          tempoConfidence: analysis.tempoConfidence,
          beats: analysis.beats,
          segments: analysis.segments,
        }),

        setBeats: (beats) => set({ beats }),

        setSegments: (segments) => set({ segments }),

        addGeneratedImage: (image) => set((state) => ({
          generatedImages: [...state.generatedImages, image]
        })),

        deleteGeneratedImage: (imageId) => set((state) => ({
          generatedImages: state.generatedImages.filter(img => img.id !== imageId)
        })),

        replaceGeneratedImage: (index, image) => set((state) => ({
          generatedImages: state.generatedImages.map((img, i) => i === index ? image : img)
        })),

        removeGeneratedImage: (index) => set((state) => ({
          generatedImages: state.generatedImages.filter((_, i) => i !== index)
        })),

        updateImagePrompt: (index, prompt) => set((state) => ({
          generatedImages: state.generatedImages.map((img, i) =>
            i === index ? { ...img, prompt } : img
          )
        })),

        clearGeneratedImages: () => set({ generatedImages: [] }),

        updateGenerationSettings: (settings) => set((state) => ({
          generationSettings: { ...state.generationSettings, ...settings }
        })),

        updateVideoSettings: (settings) => set((state) => ({
          videoSettings: { ...state.videoSettings, ...settings }
        })),

        setVideoJob: (job) => set({ videoJob: job }),

        setExporting: (exporting) => set({ isExporting: exporting }),

        reset: () => set(initialState),
      }),
      {
        name: 'audio-store',
        partialize: (state) => ({
          generatedImages: state.generatedImages,
          generationSettings: state.generationSettings,
          videoSettings: state.videoSettings,
        }),
        onRehydrateStorage: () => (state) => {
          // Ensure proper hydration after store rehydration
          if (state && state.generatedImages) {
            state.generatedImages = state.generatedImages.map((img: any) => ({
              ...img,
              timestamp: img.timestamp ? new Date(img.timestamp) : new Date()
            }))
          }
        }
      }
    ),
    {
      name: 'audio-store',
    }
  )
)
