import { NextRequest, NextResponse } from 'next/server'
import { songDb, imageDb } from '@/lib/database'
import {
  checkComfyUIHealth,
  generateVideoClip,
} from '@/utils/comfyuiClient'

interface GenerateVideoClipsRequest {
  motionPrompt?: string
  numFrames?: number
  regenerateAll?: boolean
}

// POST: Generate video clips for all images in a song
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const songId = parseInt(params.id)
    if (isNaN(songId)) {
      return NextResponse.json(
        { success: false, error: 'Invalid song ID' },
        { status: 400 }
      )
    }

    // Get the song
    const song = songDb.getWithDetails(songId)
    if (!song) {
      return NextResponse.json(
        { success: false, error: 'Song not found' },
        { status: 404 }
      )
    }

    // Parse request body
    const body: GenerateVideoClipsRequest = await request.json().catch(() => ({}))
    const {
      motionPrompt = 'smooth cinematic camera movement, subtle motion, high quality video',
      numFrames = 72, // 3 seconds at 24fps
      regenerateAll = false,
    } = body

    // Check ComfyUI availability
    const isHealthy = await checkComfyUIHealth()
    if (!isHealthy) {
      return NextResponse.json(
        { success: false, error: 'ComfyUI is not running. Please start ComfyUI.' },
        { status: 503 }
      )
    }

    // Get images to process
    let imagesToProcess = regenerateAll
      ? song.images
      : imageDb.getImagesWithoutVideoClips(songId)

    if (imagesToProcess.length === 0) {
      return NextResponse.json({
        success: true,
        message: 'All images already have video clips',
        totalClips: song.images.filter(img => img.video_clip_url).length,
        generated: 0,
      })
    }

    // Generate video clips for each image
    const results: Array<{
      imageId: number
      success: boolean
      videoUrl?: string
      error?: string
    }> = []

    for (const image of imagesToProcess) {
      try {
        // Combine the image's original prompt with motion prompt
        const fullPrompt = image.prompt
          ? `${image.prompt}, ${motionPrompt}`
          : motionPrompt

        console.log(`Generating video clip for image ${image.id}...`)

        const result = await generateVideoClip(image.image_url, fullPrompt, {
          numFrames,
          onProgress: (status) => console.log(`Image ${image.id}: ${status}`),
        })

        // Save to database
        imageDb.setVideoClip(image.id, result.videoUrl, result.seed)

        results.push({
          imageId: image.id,
          success: true,
          videoUrl: result.videoUrl,
        })

        console.log(`Video clip generated for image ${image.id}: ${result.filename}`)
      } catch (error) {
        console.error(`Failed to generate video clip for image ${image.id}:`, error)
        results.push({
          imageId: image.id,
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error',
        })
      }
    }

    const successCount = results.filter(r => r.success).length
    const failCount = results.filter(r => !r.success).length

    return NextResponse.json({
      success: true,
      message: `Generated ${successCount} video clips${failCount > 0 ? `, ${failCount} failed` : ''}`,
      totalClips: song.images.filter(img => img.video_clip_url).length + successCount,
      generated: successCount,
      failed: failCount,
      results,
    })

  } catch (error) {
    console.error('Batch video clip generation error:', error)
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}

// GET: Get video clip generation status for a song
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const songId = parseInt(params.id)
    if (isNaN(songId)) {
      return NextResponse.json(
        { success: false, error: 'Invalid song ID' },
        { status: 400 }
      )
    }

    const song = songDb.getWithDetails(songId)
    if (!song) {
      return NextResponse.json(
        { success: false, error: 'Song not found' },
        { status: 404 }
      )
    }

    const totalImages = song.images.length
    const imagesWithClips = song.images.filter(img => img.video_clip_url).length
    const imagesWithoutClips = totalImages - imagesWithClips

    // Check ComfyUI availability
    const comfyUIAvailable = await checkComfyUIHealth()

    return NextResponse.json({
      success: true,
      songId,
      totalImages,
      imagesWithClips,
      imagesWithoutClips,
      allClipsGenerated: imagesWithoutClips === 0,
      comfyUIAvailable,
      images: song.images.map(img => ({
        id: img.id,
        position: img.position,
        hasVideoClip: !!img.video_clip_url,
        videoClipUrl: img.video_clip_url,
      })),
    })

  } catch (error) {
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}

// DELETE: Clear all video clips for a song
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const songId = parseInt(params.id)
    if (isNaN(songId)) {
      return NextResponse.json(
        { success: false, error: 'Invalid song ID' },
        { status: 400 }
      )
    }

    const song = songDb.getById(songId)
    if (!song) {
      return NextResponse.json(
        { success: false, error: 'Song not found' },
        { status: 404 }
      )
    }

    const cleared = imageDb.clearVideoClips(songId)

    return NextResponse.json({
      success: true,
      message: `Cleared ${cleared} video clips`,
      cleared,
    })

  } catch (error) {
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}
