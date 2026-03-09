import { NextRequest, NextResponse } from 'next/server'
import {
  checkComfyUIHealth,
  generateVideoClip,
  getVideoUrl,
} from '@/utils/comfyuiClient'

interface GenerateVideoClipRequest {
  imageUrl: string
  prompt: string
  numFrames?: number
  seed?: number
}

export async function POST(request: NextRequest) {
  try {
    const body: GenerateVideoClipRequest = await request.json()
    const {
      imageUrl,
      prompt,
      numFrames = 25, // ~1 second at 24fps
      seed,
    } = body

    // Validate input
    if (!imageUrl) {
      return NextResponse.json(
        { success: false, error: 'imageUrl is required' },
        { status: 400 }
      )
    }

    if (!prompt || prompt.trim().length < 5) {
      return NextResponse.json(
        { success: false, error: 'prompt must be at least 5 characters' },
        { status: 400 }
      )
    }

    // Check ComfyUI availability
    const isHealthy = await checkComfyUIHealth()
    if (!isHealthy) {
      return NextResponse.json(
        { success: false, error: 'ComfyUI is not running. Please start ComfyUI with Hunyuan Video model.' },
        { status: 503 }
      )
    }

    // Generate video clip using Hunyuan Video I2V
    console.log('Starting Hunyuan I2V generation:', { imageUrl: imageUrl.substring(0, 50), prompt: prompt.substring(0, 50) })

    const result = await generateVideoClip(imageUrl, prompt, {
      numFrames,
      seed,
      onProgress: (status) => console.log('Hunyuan I2V progress:', status),
    })

    return NextResponse.json({
      success: true,
      video: {
        id: `i2v_${Date.now()}_${result.seed}`,
        url: result.videoUrl,
        filename: result.filename,
        prompt,
        seed: result.seed,
        numFrames,
        fps: 24,
        durationSeconds: numFrames / 24,
        timestamp: new Date().toISOString(),
      },
    })

  } catch (error) {
    console.error('Video clip generation error:', error)
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}

// GET: Check video generation capabilities
export async function GET() {
  try {
    const isHealthy = await checkComfyUIHealth()

    if (!isHealthy) {
      return NextResponse.json({
        available: false,
        model: null,
        message: 'ComfyUI is not running',
      })
    }

    // Hunyuan Video is available if ComfyUI is running
    return NextResponse.json({
      available: true,
      model: 'Hunyuan-Video-T2V-720p-Q4',
      capabilities: {
        maxFrames: 53, // Hunyuan max (length must be multiple of 4 + 1)
        fps: 24,
        resolution: { width: 848, height: 480 },
        estimatedTimePerClip: '5-7 minutes',
      },
    })

  } catch (error) {
    return NextResponse.json({
      available: false,
      model: null,
      error: error instanceof Error ? error.message : 'Unknown error',
    })
  }
}
