// @ts-nocheck - Remotion types handled by Remotion's own build process
import React from 'react'
import { AbsoluteFill, interpolate } from 'remotion'

interface BeatTimestamp {
  time: number
  strength: number
}

interface WaveformOverlayProps {
  beats: BeatTimestamp[]
  currentTime: number
  width: number
  height: number
}

/**
 * WaveformOverlay component
 * Displays a visual representation of beats at the bottom of the video
 */
export const WaveformOverlay: React.FC<WaveformOverlayProps> = ({
  beats,
  currentTime,
  width,
  height,
}) => {
  // Find the total duration (last beat time + some buffer)
  const duration = beats.length > 0 ? beats[beats.length - 1].time + 2 : 60

  // Calculate bar width based on number of visible beats
  const visibleWindow = 10 // Show 10 seconds of beats
  const barWidth = 4
  const barGap = 2

  // Get beats within the visible window
  const startTime = Math.max(0, currentTime - visibleWindow / 2)
  const endTime = startTime + visibleWindow

  const visibleBeats = beats.filter(
    (beat) => beat.time >= startTime && beat.time <= endTime
  )

  return (
    <AbsoluteFill
      style={{
        top: 'auto',
        bottom: 0,
        height: 60,
        background: 'linear-gradient(transparent, rgba(0, 0, 0, 0.5))',
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'center',
        padding: '0 20px 10px',
        gap: barGap,
      }}
    >
      {/* Progress bar background */}
      <div
        style={{
          position: 'absolute',
          bottom: 5,
          left: 20,
          right: 20,
          height: 3,
          backgroundColor: 'rgba(255, 255, 255, 0.2)',
          borderRadius: 2,
        }}
      />

      {/* Progress bar fill */}
      <div
        style={{
          position: 'absolute',
          bottom: 5,
          left: 20,
          width: `${(currentTime / duration) * 100}%`,
          maxWidth: 'calc(100% - 40px)',
          height: 3,
          backgroundColor: 'rgba(255, 255, 255, 0.8)',
          borderRadius: 2,
        }}
      />

      {/* Beat indicators */}
      <div
        style={{
          position: 'absolute',
          bottom: 15,
          left: 0,
          right: 0,
          height: 35,
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'center',
          gap: 1,
        }}
      >
        {visibleBeats.map((beat, index) => {
          // Calculate position relative to current time
          const relativePos = (beat.time - startTime) / visibleWindow
          const isCurrent = Math.abs(beat.time - currentTime) < 0.1

          // Calculate height based on strength
          const barHeight = interpolate(
            beat.strength,
            [0, 1],
            [8, 30],
            {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            }
          )

          // Glow effect for current beat
          const glowOpacity = isCurrent ? beat.strength : 0

          return (
            <div
              key={index}
              style={{
                position: 'absolute',
                left: `${relativePos * 100}%`,
                transform: 'translateX(-50%)',
                width: barWidth,
                height: barHeight,
                backgroundColor: isCurrent
                  ? 'rgba(255, 255, 255, 1)'
                  : 'rgba(255, 255, 255, 0.4)',
                borderRadius: 2,
                boxShadow: isCurrent
                  ? `0 0 10px rgba(255, 255, 255, ${glowOpacity})`
                  : 'none',
                transition: 'height 0.05s ease-out',
              }}
            />
          )
        })}
      </div>

      {/* Current time indicator */}
      <div
        style={{
          position: 'absolute',
          bottom: 15,
          left: '50%',
          transform: 'translateX(-50%)',
          width: 2,
          height: 40,
          backgroundColor: 'rgba(255, 100, 100, 0.8)',
          borderRadius: 1,
        }}
      />
    </AbsoluteFill>
  )
}

/**
 * Simplified audio bars visualization
 */
export const AudioBars: React.FC<{
  beats: BeatTimestamp[]
  currentTime: number
  barCount?: number
}> = ({ beats, currentTime, barCount = 32 }) => {
  // Generate bar heights based on nearby beats
  const bars = Array.from({ length: barCount }, (_, i) => {
    // Check if there's a beat near this position
    const timeOffset = (i - barCount / 2) * 0.05
    const targetTime = currentTime + timeOffset

    const nearbyBeat = beats.find(
      (b) => Math.abs(b.time - targetTime) < 0.1
    )

    const baseHeight = 10
    const beatHeight = nearbyBeat ? nearbyBeat.strength * 40 : 0

    return baseHeight + beatHeight + Math.random() * 5
  })

  return (
    <AbsoluteFill
      style={{
        top: 'auto',
        bottom: 20,
        height: 50,
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'center',
        gap: 2,
      }}
    >
      {bars.map((height, index) => (
        <div
          key={index}
          style={{
            width: 3,
            height: height,
            backgroundColor: 'rgba(255, 255, 255, 0.6)',
            borderRadius: 1.5,
          }}
        />
      ))}
    </AbsoluteFill>
  )
}
