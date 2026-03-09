import { NextRequest, NextResponse } from 'next/server'
import { songDb, imageDb } from '@/lib/database'

// GET: Get all images for a song
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const songId = parseInt(id, 10)

    if (isNaN(songId)) {
      return NextResponse.json(
        { success: false, error: 'Invalid song ID' },
        { status: 400 }
      )
    }

    const images = imageDb.getBySongId(songId)

    return NextResponse.json({
      success: true,
      images,
    })

  } catch (error) {
    console.error('Error fetching images:', error)
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Failed to fetch images' },
      { status: 500 }
    )
  }
}

// POST: Add new image to song
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const songId = parseInt(id, 10)

    if (isNaN(songId)) {
      return NextResponse.json(
        { success: false, error: 'Invalid song ID' },
        { status: 400 }
      )
    }

    // Verify song exists
    const song = songDb.getById(songId)
    if (!song) {
      return NextResponse.json(
        { success: false, error: 'Song not found' },
        { status: 404 }
      )
    }

    const body = await request.json()
    const { image_url, prompt, aspect_ratio, seed, position } = body

    if (!image_url) {
      return NextResponse.json(
        { success: false, error: 'Image URL required' },
        { status: 400 }
      )
    }

    // Get current max position
    const existingImages = imageDb.getBySongId(songId)
    const maxPosition = existingImages.reduce((max, img) => Math.max(max, img.position), -1)

    const image = imageDb.add(songId, {
      image_url,
      prompt,
      aspect_ratio,
      seed,
      position: position ?? maxPosition + 1,
    })

    return NextResponse.json({
      success: true,
      image,
    })

  } catch (error) {
    console.error('Error adding image:', error)
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Failed to add image' },
      { status: 500 }
    )
  }
}

// PATCH: Update image (regenerate/reposition)
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const songId = parseInt(id, 10)

    if (isNaN(songId)) {
      return NextResponse.json(
        { success: false, error: 'Invalid song ID' },
        { status: 400 }
      )
    }

    const body = await request.json()
    const { imageId, image_url, prompt, seed, position, reorder } = body

    // Handle reordering all images
    if (reorder && Array.isArray(reorder)) {
      imageDb.reorderPositions(songId, reorder)
      const images = imageDb.getBySongId(songId)
      return NextResponse.json({ success: true, images })
    }

    // Handle single image update
    if (!imageId) {
      return NextResponse.json(
        { success: false, error: 'Image ID required' },
        { status: 400 }
      )
    }

    const image = imageDb.update(imageId, {
      image_url,
      prompt,
      seed,
      position,
    })

    if (!image) {
      return NextResponse.json(
        { success: false, error: 'Image not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      image,
    })

  } catch (error) {
    console.error('Error updating image:', error)
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Failed to update image' },
      { status: 500 }
    )
  }
}

// DELETE: Delete image(s)
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const songId = parseInt(id, 10)

    if (isNaN(songId)) {
      return NextResponse.json(
        { success: false, error: 'Invalid song ID' },
        { status: 400 }
      )
    }

    const { searchParams } = new URL(request.url)
    const imageId = searchParams.get('imageId')
    const deleteAll = searchParams.get('all') === 'true'

    if (deleteAll) {
      const count = imageDb.deleteAllForSong(songId)
      return NextResponse.json({ success: true, deleted: count })
    }

    if (!imageId) {
      return NextResponse.json(
        { success: false, error: 'Image ID required' },
        { status: 400 }
      )
    }

    const deleted = imageDb.delete(parseInt(imageId, 10))

    if (!deleted) {
      return NextResponse.json(
        { success: false, error: 'Image not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({ success: true })

  } catch (error) {
    console.error('Error deleting image:', error)
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Failed to delete image' },
      { status: 500 }
    )
  }
}
