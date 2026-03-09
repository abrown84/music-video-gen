import { NextRequest, NextResponse } from 'next/server'
import { songDb, analysisDb, imageDb, videoDb } from '@/lib/database'

// GET: Get song with all details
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

    const song = songDb.getWithDetails(songId)

    if (!song) {
      return NextResponse.json(
        { success: false, error: 'Song not found' },
        { status: 404 }
      )
    }

    // Parse mood_tags JSON if exists
    let parsedAnalysis = null
    if (song.analysis) {
      parsedAnalysis = {
        ...song.analysis,
        mood_tags: song.analysis.mood_tags ? JSON.parse(song.analysis.mood_tags) : [],
      }
    }

    return NextResponse.json({
      success: true,
      song: {
        ...song,
        analysis: parsedAnalysis,
      },
    })

  } catch (error) {
    console.error('Error fetching song:', error)
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Failed to fetch song' },
      { status: 500 }
    )
  }
}

// PATCH: Update song (name, duration, analysis)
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
    const { name, duration, analysis } = body

    // Update song name/duration if provided
    if (name || duration) {
      const updateData: { name?: string } = {}
      if (name) updateData.name = name
      songDb.update(songId, updateData)

      // Duration needs direct update since it's not in the Partial type
      if (duration) {
        const db = (await import('@/lib/database')).default
        db.prepare('UPDATE songs SET duration = ? WHERE id = ?').run(duration, songId)
      }
    }

    // Update analysis if provided
    if (analysis) {
      analysisDb.upsert(songId, {
        valence: analysis.valence,
        arousal: analysis.arousal,
        tempo: analysis.tempo,
        tempo_confidence: analysis.tempoConfidence,
        mood_tags: analysis.moodTags ? JSON.stringify(analysis.moodTags) : undefined,
      })
    }

    const song = songDb.getWithDetails(songId)

    return NextResponse.json({
      success: true,
      song,
    })

  } catch (error) {
    console.error('Error updating song:', error)
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Failed to update song' },
      { status: 500 }
    )
  }
}
