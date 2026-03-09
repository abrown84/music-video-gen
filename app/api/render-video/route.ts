import { NextRequest, NextResponse } from 'next/server'
import path from 'path'
import fs from 'fs'
import { songDb } from '@/lib/database'

// Store for tracking render jobs
const renderJobs = new Map<string, {
  status: 'queued' | 'rendering' | 'complete' | 'error'
  progress: number
  outputPath?: string
  error?: string
}>()

interface RenderRequest {
  images: { url: string; prompt: string }[]
  audioUrl: string
  beats: { time: number; strength: number }[]
  audioDuration: number
  songId?: number // Optional: when provided, fetches video clips from database
  settings: {
    fps: 30 | 60
    quality: 'low' | 'medium' | 'high'
    transitionDuration: number
    showWaveform: boolean
    format: '16:9' | '9:16' | '1:1'
  }
}

interface VideoClipData {
  url: string
  prompt: string
  durationSeconds: number
}

// Quality presets
const QUALITY_PRESETS = {
  low: { crf: 28, scale: 0.5 },
  medium: { crf: 23, scale: 0.75 },
  high: { crf: 18, scale: 1 },
}

// Composition ID based on format
const COMPOSITION_IDS = {
  '16:9': 'MusicVideo',
  '9:16': 'MusicVideoVertical',
  '1:1': 'MusicVideoSquare',
}

// POST: Start a new render job
export async function POST(request: NextRequest) {
  try {
    const body: RenderRequest = await request.json()
    const {
      images,
      audioUrl,
      beats,
      audioDuration,
      songId,
      settings,
    } = body

    // Validate input
    if (!images || images.length === 0) {
      return NextResponse.json(
        { success: false, error: 'At least one image is required' },
        { status: 400 }
      )
    }

    if (!audioUrl) {
      return NextResponse.json(
        { success: false, error: 'Audio URL is required' },
        { status: 400 }
      )
    }

    // Generate job ID
    const jobId = `render_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`

    // Initialize job status
    renderJobs.set(jobId, {
      status: 'queued',
      progress: 0,
    })

    // Start render in background (don't await)
    startRender(jobId, {
      images,
      audioUrl,
      beats,
      audioDuration,
      songId,
      settings,
    }).catch((error) => {
      console.error('Render failed:', error)
      renderJobs.set(jobId, {
        status: 'error',
        progress: 0,
        error: error instanceof Error ? error.message : 'Unknown error',
      })
    })

    return NextResponse.json({
      success: true,
      jobId,
      status: 'queued',
    })

  } catch (error) {
    console.error('Render request error:', error)
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}

// GET: Check render status
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const jobId = searchParams.get('jobId')

  if (!jobId) {
    return NextResponse.json(
      { success: false, error: 'Job ID required' },
      { status: 400 }
    )
  }

  const job = renderJobs.get(jobId)

  if (!job) {
    return NextResponse.json(
      { success: false, error: 'Job not found' },
      { status: 404 }
    )
  }

  return NextResponse.json({
    success: true,
    jobId,
    status: job.status,
    progress: job.progress,
    videoUrl: job.status === 'complete' ? `/rendered/${path.basename(job.outputPath || '')}` : undefined,
    error: job.error,
  })
}

// Background render function
async function startRender(
  jobId: string,
  params: RenderRequest
): Promise<void> {
  const { images, audioUrl, beats, audioDuration, songId, settings } = params

  try {
    // Check if we have video clips for this song
    let videoClips: VideoClipData[] | undefined

    if (songId) {
      const songWithDetails = songDb.getWithDetails(songId)
      if (songWithDetails) {
        // Filter images that have video clips
        const imagesWithClips = songWithDetails.images.filter(img => img.video_clip_url)

        if (imagesWithClips.length > 0) {
          // Calculate duration per clip based on audio duration and clip count
          // Hunyuan generates 72 frames at 24fps = 3 second clips
          const defaultClipDuration = 3.0

          videoClips = imagesWithClips.map(img => ({
            url: img.video_clip_url!,
            prompt: img.prompt || '',
            durationSeconds: defaultClipDuration,
          }))

          console.log(`Using ${videoClips.length} video clips for rendering`)
        }
      }
    }
    // Update status to rendering
    renderJobs.set(jobId, {
      status: 'rendering',
      progress: 0,
    })

    // Dynamically import Remotion bundler and renderer
    // This avoids webpack bundling these Node.js-only modules
    const { bundle } = await import('@remotion/bundler')
    const { renderMedia, selectComposition } = await import('@remotion/renderer')

    // Get quality settings
    const qualityPreset = QUALITY_PRESETS[settings.quality]
    const compositionId = COMPOSITION_IDS[settings.format]

    // Ensure output directory exists
    const outputDir = path.join(process.cwd(), 'public', 'rendered')
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true })
    }

    const outputPath = path.join(outputDir, `${jobId}.mp4`)

    // Bundle the Remotion project
    console.log('Bundling Remotion project...')
    const bundleLocation = await bundle({
      entryPoint: path.join(process.cwd(), 'remotion', 'index.ts'),
    })

    // Update progress
    renderJobs.set(jobId, {
      status: 'rendering',
      progress: 10,
    })

    // Build input props, including video clips if available
    const inputProps = {
      images,
      audioUrl,
      beats,
      audioDuration,
      transitionDuration: settings.transitionDuration,
      showWaveform: settings.showWaveform,
      ...(videoClips && { videoClips }),
    }

    // Select composition
    const composition = await selectComposition({
      serveUrl: bundleLocation,
      id: compositionId,
      inputProps,
    })

    // Update progress
    renderJobs.set(jobId, {
      status: 'rendering',
      progress: 20,
    })

    // Render the video
    console.log(`Rendering video to ${outputPath}...`)
    await renderMedia({
      composition,
      serveUrl: bundleLocation,
      codec: 'h264',
      outputLocation: outputPath,
      inputProps,
      crf: qualityPreset.crf,
      scale: qualityPreset.scale,
      onProgress: ({ progress }) => {
        // Map progress (0-1) to 20-100%
        const mappedProgress = Math.floor(20 + progress * 80)
        renderJobs.set(jobId, {
          status: 'rendering',
          progress: mappedProgress,
        })
      },
    })

    // Update status to complete
    renderJobs.set(jobId, {
      status: 'complete',
      progress: 100,
      outputPath,
    })

    console.log(`Render complete: ${outputPath}`)

  } catch (error) {
    console.error('Render error:', error)
    renderJobs.set(jobId, {
      status: 'error',
      progress: 0,
      error: error instanceof Error ? error.message : 'Unknown render error',
    })
    throw error
  }
}
