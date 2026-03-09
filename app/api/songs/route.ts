import { NextRequest, NextResponse } from 'next/server'
import { songDb, analysisDb, imageDb } from '@/lib/database'
import path from 'path'
import fs from 'fs'

// GET: List all songs or get storage info
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const action = searchParams.get('action')

    if (action === 'storage') {
      const totalStorage = songDb.getTotalStorage()
      const songCount = songDb.getCount()
      return NextResponse.json({
        success: true,
        storage: {
          used: totalStorage,
          usedMB: Math.round(totalStorage / 1024 / 1024 * 100) / 100,
          songCount,
        },
      })
    }

    const songs = songDb.getAll()

    // Enrich with image and video counts
    const enrichedSongs = songs.map(song => {
      const details = songDb.getWithDetails(song.id)
      return {
        ...song,
        imageCount: details?.images.length || 0,
        videoCount: details?.videos.length || 0,
        hasAnalysis: !!details?.analysis,
      }
    })

    return NextResponse.json({
      success: true,
      songs: enrichedSongs,
      storage: {
        used: songDb.getTotalStorage(),
        songCount: songs.length,
      },
    })

  } catch (error) {
    console.error('Error fetching songs:', error)
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Failed to fetch songs' },
      { status: 500 }
    )
  }
}

// POST: Create new song (upload audio)
export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const file = formData.get('audio') as File
    const name = formData.get('name') as string || file?.name?.replace(/\.[^/.]+$/, '') || 'Untitled'

    if (!file) {
      return NextResponse.json(
        { success: false, error: 'No audio file provided' },
        { status: 400 }
      )
    }

    // Validate file type
    const validTypes = ['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/ogg', 'audio/webm', 'audio/m4a', 'audio/x-m4a']
    if (!validTypes.includes(file.type) && !file.name.match(/\.(mp3|wav|ogg|webm|m4a)$/i)) {
      return NextResponse.json(
        { success: false, error: 'Invalid audio file type' },
        { status: 400 }
      )
    }

    // Check if song with same filename exists
    const existingByFilename = songDb.getByFilename(file.name)
    if (existingByFilename) {
      return NextResponse.json(
        { success: false, error: 'A song with this filename already exists' },
        { status: 409 }
      )
    }

    // Create audio directory if it doesn't exist
    const audioDir = path.join(process.cwd(), 'public', 'audio')
    if (!fs.existsSync(audioDir)) {
      fs.mkdirSync(audioDir, { recursive: true })
    }

    // Generate unique filename
    const ext = path.extname(file.name) || '.mp3'
    const safeBasename = file.name.replace(/\.[^/.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '_')
    const uniqueFilename = `${safeBasename}_${Date.now()}${ext}`
    const filepath = path.join(audioDir, uniqueFilename)

    // Save file
    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)
    fs.writeFileSync(filepath, buffer)

    const audioUrl = `/audio/${uniqueFilename}`

    // Create song in database
    const song = songDb.create({
      name,
      filename: file.name,
      duration: 0, // Will be updated by client after analysis
      file_size: buffer.length,
      audio_url: audioUrl,
    })

    return NextResponse.json({
      success: true,
      song,
    })

  } catch (error) {
    console.error('Error creating song:', error)
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Failed to create song' },
      { status: 500 }
    )
  }
}

// DELETE: Delete a song by ID (passed as query param)
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')

    if (!id) {
      return NextResponse.json(
        { success: false, error: 'Song ID required' },
        { status: 400 }
      )
    }

    const songId = parseInt(id, 10)
    const song = songDb.getById(songId)

    if (!song) {
      return NextResponse.json(
        { success: false, error: 'Song not found' },
        { status: 404 }
      )
    }

    // Delete audio file
    const audioPath = path.join(process.cwd(), 'public', song.audio_url)
    if (fs.existsSync(audioPath)) {
      fs.unlinkSync(audioPath)
    }

    // Delete from database (cascades to analysis, images, videos)
    songDb.delete(songId)

    return NextResponse.json({ success: true })

  } catch (error) {
    console.error('Error deleting song:', error)
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Failed to delete song' },
      { status: 500 }
    )
  }
}
