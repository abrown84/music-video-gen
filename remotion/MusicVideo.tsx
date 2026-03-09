// @ts-nocheck - Remotion types handled by Remotion's own build process
import React from 'react'
import {
  AbsoluteFill,
  Audio,
  Sequence,
  useCurrentFrame,
  useVideoConfig,
  interpolate,
  Easing,
  CalculateMetadataFunction,
} from 'remotion'
import { ImageSequence } from './components/ImageSequence'
import { VideoClipSequence } from './components/VideoClipSequence'
import { WaveformOverlay } from './components/WaveformOverlay'

// Beat timestamp interface (same as in audioStore)
interface BeatTimestamp {
  time: number
  strength: number
}

// Image data for the video
interface ImageData {
  url: string
  prompt: string
}

// Video clip data (generated from images via I2V)
interface VideoClipData {
  url: string
  prompt: string
  durationSeconds: number // Duration of this clip
}

// Media item can be either an image or video clip
interface MediaItem {
  type: 'image' | 'video'
  url: string
  prompt: string
  durationSeconds?: number // For video clips
}

// Props for the MusicVideo composition
export interface MusicVideoProps {
  images: ImageData[]
  videoClips?: VideoClipData[] // Optional video clips (replaces images when provided)
  audioUrl: string
  beats: BeatTimestamp[]
  audioDuration: number
  transitionDuration: number
  showWaveform: boolean
}

// Calculate metadata (duration, dimensions) based on props
export const calculateMusicVideoMetadata: CalculateMetadataFunction<MusicVideoProps> = ({
  props,
  defaultProps,
  abortSignal,
}) => {
  const fps = 30
  const duration = props.audioDuration || defaultProps?.audioDuration || 10
  const durationInFrames = Math.ceil(duration * fps)

  return {
    durationInFrames,
    fps,
    props,
  }
}

/**
 * Main MusicVideo composition
 * Displays images or video clips synced to beats with crossfade transitions
 */
export const MusicVideo: React.FC<MusicVideoProps> = ({
  images,
  videoClips,
  audioUrl,
  beats,
  audioDuration,
  transitionDuration,
  showWaveform,
}) => {
  const frame = useCurrentFrame()
  const { fps, width, height } = useVideoConfig()

  // Calculate which image to show based on beats
  const currentTime = frame / fps

  // Use video clips if provided, otherwise use images
  const useVideoMode = videoClips && videoClips.length > 0
  const mediaItems: MediaItem[] = useVideoMode
    ? videoClips.map((clip) => ({
        type: 'video' as const,
        url: clip.url,
        prompt: clip.prompt,
        durationSeconds: clip.durationSeconds,
      }))
    : images.map((img) => ({
        type: 'image' as const,
        url: img.url,
        prompt: img.prompt,
      }))

  // Determine media timing based on beats
  const mediaTimes = calculateImageTimes(mediaItems.length, beats, audioDuration)

  // Find current media index
  let currentMediaIndex = 0
  for (let i = 0; i < mediaTimes.length; i++) {
    if (currentTime >= mediaTimes[i]) {
      currentMediaIndex = i
    }
  }

  // Calculate progress through current media for effects
  const currentMediaStart = mediaTimes[currentMediaIndex] || 0
  const nextMediaStart = mediaTimes[currentMediaIndex + 1] || audioDuration
  const mediaProgress = (currentTime - currentMediaStart) / (nextMediaStart - currentMediaStart)

  // Get current beat strength for effects
  const currentBeat = beats.find(
    (b) => Math.abs(b.time - currentTime) < 0.1
  )
  const beatStrength = currentBeat?.strength || 0

  // Calculate scale pulse on beats
  const scale = interpolate(
    beatStrength,
    [0, 1],
    [1, 1.02],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    }
  )

  return (
    <AbsoluteFill style={{ backgroundColor: 'black' }}>
      {/* Render media (images or video clips) with transitions */}
      {mediaItems.map((media, index) => {
        const startFrame = Math.floor((mediaTimes[index] || 0) * fps)
        const endFrame = Math.floor((mediaTimes[index + 1] || audioDuration) * fps)
        const transitionFrames = Math.floor(transitionDuration * fps)
        const sequenceFrom = Math.max(0, startFrame - transitionFrames)

        return (
          <Sequence
            key={index}
            from={sequenceFrom}
            durationInFrames={endFrame - startFrame + transitionFrames * 2}
          >
            {media.type === 'video' ? (
              <VideoClipSequence
                videoUrl={media.url}
                startFrame={startFrame}
                endFrame={endFrame}
                transitionFrames={transitionFrames}
                sequenceFrom={sequenceFrom}
                scale={index === currentMediaIndex ? scale : 1}
              />
            ) : (
              <ImageSequence
                imageUrl={media.url}
                startFrame={startFrame}
                endFrame={endFrame}
                transitionFrames={transitionFrames}
                sequenceFrom={sequenceFrom}
                scale={index === currentMediaIndex ? scale : 1}
              />
            )}
          </Sequence>
        )
      })}

      {/* Audio track */}
      {audioUrl && <Audio src={audioUrl} />}

      {/* Waveform overlay */}
      {showWaveform && beats.length > 0 && (
        <WaveformOverlay
          beats={beats}
          currentTime={currentTime}
          width={width}
          height={height}
        />
      )}

      {/* Optional: Beat flash effect */}
      {beatStrength > 0.7 && (
        <AbsoluteFill
          style={{
            backgroundColor: `rgba(255, 255, 255, ${beatStrength * 0.1})`,
            pointerEvents: 'none',
          }}
        />
      )}
    </AbsoluteFill>
  )
}

/**
 * Calculate image display times based on beats
 */
function calculateImageTimes(
  imageCount: number,
  beats: BeatTimestamp[],
  duration: number
): number[] {
  if (imageCount === 0) return []
  if (imageCount === 1) return [0]

  // If we have beats, distribute images across strong beats
  if (beats.length > 0) {
    // Filter to strong beats only
    const strongBeats = beats.filter((b) => b.strength > 0.5)
    const beatsToUse = strongBeats.length >= imageCount ? strongBeats : beats

    // Evenly select beats for image transitions
    const times: number[] = [0]
    const beatsPerImage = Math.max(1, Math.floor(beatsToUse.length / imageCount))

    for (let i = 1; i < imageCount; i++) {
      const beatIndex = Math.min(i * beatsPerImage, beatsToUse.length - 1)
      times.push(beatsToUse[beatIndex].time)
    }

    return times
  }

  // Fallback: evenly distribute images
  const interval = duration / imageCount
  return Array.from({ length: imageCount }, (_, i) => i * interval)
}
