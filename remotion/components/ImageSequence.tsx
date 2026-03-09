// @ts-nocheck - Remotion types handled by Remotion's own build process
import React from 'react'
import {
  AbsoluteFill,
  Img,
  useCurrentFrame,
  useVideoConfig,
  interpolate,
  spring,
} from 'remotion'

interface ImageSequenceProps {
  imageUrl: string
  startFrame: number
  endFrame: number
  transitionFrames: number
  sequenceFrom: number // The Sequence's from value, to convert global frames to relative
  scale?: number
}

/**
 * ImageSequence component
 * Displays an image with fade in/out transitions and optional scaling
 */
export const ImageSequence: React.FC<ImageSequenceProps> = ({
  imageUrl,
  startFrame,
  endFrame,
  transitionFrames,
  sequenceFrom,
  scale = 1,
}) => {
  const frame = useCurrentFrame()
  const { fps, width, height } = useVideoConfig()

  // Convert global frames to relative frames (since useCurrentFrame is relative to Sequence start)
  const relativeStart = startFrame - sequenceFrom
  const relativeEnd = endFrame - sequenceFrom

  // Calculate opacity for fade in/out
  const fadeIn = interpolate(
    frame,
    [relativeStart - transitionFrames, relativeStart],
    [0, 1],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    }
  )

  const fadeOut = interpolate(
    frame,
    [relativeEnd - transitionFrames, relativeEnd],
    [1, 0],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    }
  )

  const opacity = Math.min(fadeIn, fadeOut)

  // Subtle Ken Burns effect (slow zoom/pan)
  const progress = (frame - relativeStart) / (relativeEnd - relativeStart)
  const kenBurnsScale = interpolate(
    progress,
    [0, 1],
    [1, 1.05],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    }
  )

  // Combine scale factors
  const totalScale = scale * kenBurnsScale

  // Subtle pan effect
  const panX = interpolate(
    progress,
    [0, 1],
    [0, 2],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    }
  )

  return (
    <AbsoluteFill
      style={{
        opacity,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        overflow: 'hidden',
      }}
    >
      <Img
        src={imageUrl}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          transform: `scale(${totalScale}) translateX(${panX}%)`,
          transformOrigin: 'center center',
        }}
      />
    </AbsoluteFill>
  )
}

/**
 * ImageSequence with crossfade between two images
 */
export const CrossfadeImageSequence: React.FC<{
  currentImage: string
  nextImage: string | null
  progress: number // 0-1, 0 = fully current, 1 = fully next
}> = ({ currentImage, nextImage, progress }) => {
  const { width, height } = useVideoConfig()

  return (
    <AbsoluteFill>
      {/* Current image */}
      <AbsoluteFill style={{ opacity: 1 - progress }}>
        <Img
          src={currentImage}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
          }}
        />
      </AbsoluteFill>

      {/* Next image (fading in) */}
      {nextImage && (
        <AbsoluteFill style={{ opacity: progress }}>
          <Img
            src={nextImage}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
            }}
          />
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  )
}
