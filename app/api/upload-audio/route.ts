import { NextRequest, NextResponse } from 'next/server'
import path from 'path'
import fs from 'fs'

// POST: Upload audio file and save to public folder
export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const file = formData.get('audio') as File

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

    // Create audio directory if it doesn't exist
    const audioDir = path.join(process.cwd(), 'public', 'audio')
    if (!fs.existsSync(audioDir)) {
      fs.mkdirSync(audioDir, { recursive: true })
    }

    // Generate unique filename
    const ext = path.extname(file.name) || '.mp3'
    const filename = `audio_${Date.now()}_${Math.random().toString(36).substr(2, 9)}${ext}`
    const filepath = path.join(audioDir, filename)

    // Convert File to Buffer and save
    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)
    fs.writeFileSync(filepath, buffer)

    // Return the URL that can be used by Remotion
    const audioUrl = `/audio/${filename}`

    return NextResponse.json({
      success: true,
      audioUrl,
      filename,
    })

  } catch (error) {
    console.error('Audio upload error:', error)
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Upload failed' },
      { status: 500 }
    )
  }
}

// DELETE: Clean up old audio files (optional)
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const filename = searchParams.get('filename')

    if (!filename) {
      return NextResponse.json(
        { success: false, error: 'Filename required' },
        { status: 400 }
      )
    }

    const filepath = path.join(process.cwd(), 'public', 'audio', filename)

    if (fs.existsSync(filepath)) {
      fs.unlinkSync(filepath)
    }

    return NextResponse.json({ success: true })

  } catch (error) {
    console.error('Audio delete error:', error)
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Delete failed' },
      { status: 500 }
    )
  }
}
