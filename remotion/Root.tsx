// @ts-nocheck - Remotion types handled by Remotion's own build process
import { Composition } from 'remotion'
import { MusicVideo, MusicVideoProps, calculateMusicVideoMetadata } from './MusicVideo'

/**
 * Remotion composition registry
 * Registers all available video compositions
 */
export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition<MusicVideoProps>
        id="MusicVideo"
        component={MusicVideo}
        // Default values - will be overridden by input props
        durationInFrames={300}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{
          images: [],
          audioUrl: '',
          beats: [],
          audioDuration: 10,
          transitionDuration: 0.5,
          showWaveform: true,
        }}
        calculateMetadata={calculateMusicVideoMetadata}
      />

      {/* 9:16 vertical format for TikTok/Reels */}
      <Composition<MusicVideoProps>
        id="MusicVideoVertical"
        component={MusicVideo}
        durationInFrames={300}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{
          images: [],
          audioUrl: '',
          beats: [],
          audioDuration: 10,
          transitionDuration: 0.5,
          showWaveform: true,
        }}
        calculateMetadata={calculateMusicVideoMetadata}
      />

      {/* Square format for Instagram */}
      <Composition<MusicVideoProps>
        id="MusicVideoSquare"
        component={MusicVideo}
        durationInFrames={300}
        fps={30}
        width={1080}
        height={1080}
        defaultProps={{
          images: [],
          audioUrl: '',
          beats: [],
          audioDuration: 10,
          transitionDuration: 0.5,
          showWaveform: true,
        }}
        calculateMetadata={calculateMusicVideoMetadata}
      />
    </>
  )
}
