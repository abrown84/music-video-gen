// @ts-nocheck - Remotion types handled by Remotion's own build process
import React from 'react'
import {
  AbsoluteFill,
  OffthreadVideo,
  useCurrentFrame,
  useVideoConfig,
  interpolate,
} from 'remotion'

interface VideoClipSequenceProps {
  videoUrl: string
  startFrame: number
  endFrame: number
  transitionFrames: number
  sequenceFrom: number
  scale?: number
  playbackRate?: number
}

/**
 * VideoClipSequence component
 * Displays a video clip with fade in/out transitions
 * Uses OffthreadVideo for better performance
 */
export const VideoClipSequence: React.FC<VideoClipSequenceProps> = ({
  videoUrl,
  startFrame,
  endFrame,
  transitionFrames,
  sequenceFrom,
  scale = 1,
  playbackRate = 1,
}) => {
  const frame = useCurrentFrame()
  const { fps, width, height } = useVideoConfig()

  // Convert global frames to relative frames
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

  // Subtle scale effect
  const progress = (frame - relativeStart) / (relativeEnd - relativeStart)
  const scaleEffect = interpolate(
    progress,
    [0, 1],
    [1, 1.02],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    }
  )

  const totalScale = scale * scaleEffect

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
      <OffthreadVideo
        src={videoUrl}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          transform: `scale(${totalScale})`,
          transformOrigin: 'center center',
        }}
        playbackRate={playbackRate}
        muted // We have separate audio track
      />
    </AbsoluteFill>
  )
}
