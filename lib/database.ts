import Database from 'better-sqlite3'
import path from 'path'
import fs from 'fs'

// Database file location
const DB_DIR = path.join(process.cwd(), 'data')
const DB_PATH = path.join(DB_DIR, 'songs.db')

// Ensure data directory exists
if (!fs.existsSync(DB_DIR)) {
  fs.mkdirSync(DB_DIR, { recursive: true })
}

// Initialize database connection
const db = new Database(DB_PATH)

// Enable WAL mode for better concurrent access
db.pragma('journal_mode = WAL')

// Create tables
db.exec(`
  CREATE TABLE IF NOT EXISTS songs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    filename TEXT NOT NULL UNIQUE,
    duration REAL NOT NULL,
    file_size INTEGER NOT NULL,
    audio_url TEXT NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS song_analysis (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    song_id INTEGER NOT NULL UNIQUE,
    valence REAL,
    arousal REAL,
    tempo REAL,
    tempo_confidence REAL,
    mood_tags TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (song_id) REFERENCES songs(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS song_images (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    song_id INTEGER NOT NULL,
    image_url TEXT NOT NULL,
    prompt TEXT,
    aspect_ratio TEXT,
    seed INTEGER,
    position INTEGER DEFAULT 0,
    video_clip_url TEXT,
    video_clip_seed INTEGER,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (song_id) REFERENCES songs(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS song_videos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    song_id INTEGER NOT NULL,
    video_url TEXT NOT NULL,
    settings TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (song_id) REFERENCES songs(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_song_images_song_id ON song_images(song_id);
  CREATE INDEX IF NOT EXISTS idx_song_videos_song_id ON song_videos(song_id);
`)

// Migration: Add video_clip columns to existing song_images table
try {
  db.prepare(`ALTER TABLE song_images ADD COLUMN video_clip_url TEXT`).run()
} catch {
  // Column already exists
}
try {
  db.prepare(`ALTER TABLE song_images ADD COLUMN video_clip_seed INTEGER`).run()
} catch {
  // Column already exists
}

// Types
export interface Song {
  id: number
  name: string
  filename: string
  duration: number
  file_size: number
  audio_url: string
  created_at: string
  updated_at: string
}

export interface SongAnalysis {
  id: number
  song_id: number
  valence: number | null
  arousal: number | null
  tempo: number | null
  tempo_confidence: number | null
  mood_tags: string | null
  created_at: string
}

export interface SongImage {
  id: number
  song_id: number
  image_url: string
  prompt: string | null
  aspect_ratio: string | null
  seed: number | null
  position: number
  video_clip_url: string | null
  video_clip_seed: number | null
  created_at: string
}

export interface SongVideo {
  id: number
  song_id: number
  video_url: string
  settings: string | null
  created_at: string
}

export interface SongWithDetails extends Song {
  analysis: SongAnalysis | null
  images: SongImage[]
  videos: SongVideo[]
}

// Song CRUD operations
export const songDb = {
  create(data: { name: string; filename: string; duration: number; file_size: number; audio_url: string }): Song {
    const stmt = db.prepare(`
      INSERT INTO songs (name, filename, duration, file_size, audio_url)
      VALUES (@name, @filename, @duration, @file_size, @audio_url)
    `)
    const result = stmt.run(data)
    return this.getById(result.lastInsertRowid as number)!
  },

  getAll(): Song[] {
    return db.prepare('SELECT * FROM songs ORDER BY created_at DESC').all() as Song[]
  },

  getById(id: number): Song | null {
    return db.prepare('SELECT * FROM songs WHERE id = ?').get(id) as Song | null
  },

  getByFilename(filename: string): Song | null {
    return db.prepare('SELECT * FROM songs WHERE filename = ?').get(filename) as Song | null
  },

  getWithDetails(id: number): SongWithDetails | null {
    const song = this.getById(id)
    if (!song) return null

    const analysis = db.prepare('SELECT * FROM song_analysis WHERE song_id = ?').get(id) as SongAnalysis | null
    const images = db.prepare('SELECT * FROM song_images WHERE song_id = ? ORDER BY position ASC, created_at ASC').all(id) as SongImage[]
    const videos = db.prepare('SELECT * FROM song_videos WHERE song_id = ? ORDER BY created_at DESC').all(id) as SongVideo[]

    return { ...song, analysis, images, videos }
  },

  update(id: number, data: Partial<Pick<Song, 'name'>>): Song | null {
    const stmt = db.prepare(`
      UPDATE songs SET name = COALESCE(@name, name), updated_at = CURRENT_TIMESTAMP
      WHERE id = @id
    `)
    stmt.run({ id, ...data })
    return this.getById(id)
  },

  delete(id: number): boolean {
    const stmt = db.prepare('DELETE FROM songs WHERE id = ?')
    const result = stmt.run(id)
    return result.changes > 0
  },

  getTotalStorage(): number {
    const result = db.prepare('SELECT COALESCE(SUM(file_size), 0) as total FROM songs').get() as { total: number }
    return result.total
  },

  getCount(): number {
    const result = db.prepare('SELECT COUNT(*) as count FROM songs').get() as { count: number }
    return result.count
  },
}

// Analysis operations
export const analysisDb = {
  upsert(songId: number, data: {
    valence?: number
    arousal?: number
    tempo?: number
    tempo_confidence?: number
    mood_tags?: string
  }): SongAnalysis {
    const existing = db.prepare('SELECT id FROM song_analysis WHERE song_id = ?').get(songId)

    if (existing) {
      const stmt = db.prepare(`
        UPDATE song_analysis SET
          valence = COALESCE(@valence, valence),
          arousal = COALESCE(@arousal, arousal),
          tempo = COALESCE(@tempo, tempo),
          tempo_confidence = COALESCE(@tempo_confidence, tempo_confidence),
          mood_tags = COALESCE(@mood_tags, mood_tags)
        WHERE song_id = @songId
      `)
      stmt.run({ songId, ...data })
    } else {
      const stmt = db.prepare(`
        INSERT INTO song_analysis (song_id, valence, arousal, tempo, tempo_confidence, mood_tags)
        VALUES (@songId, @valence, @arousal, @tempo, @tempo_confidence, @mood_tags)
      `)
      stmt.run({ songId, valence: null, arousal: null, tempo: null, tempo_confidence: null, mood_tags: null, ...data })
    }

    return db.prepare('SELECT * FROM song_analysis WHERE song_id = ?').get(songId) as SongAnalysis
  },

  getBySongId(songId: number): SongAnalysis | null {
    return db.prepare('SELECT * FROM song_analysis WHERE song_id = ?').get(songId) as SongAnalysis | null
  },
}

// Image operations
export const imageDb = {
  add(songId: number, data: { image_url: string; prompt?: string; aspect_ratio?: string; seed?: number; position?: number }): SongImage {
    const stmt = db.prepare(`
      INSERT INTO song_images (song_id, image_url, prompt, aspect_ratio, seed, position)
      VALUES (@songId, @image_url, @prompt, @aspect_ratio, @seed, @position)
    `)
    const result = stmt.run({ songId, prompt: null, aspect_ratio: null, seed: null, position: 0, ...data })
    return db.prepare('SELECT * FROM song_images WHERE id = ?').get(result.lastInsertRowid) as SongImage
  },

  getBySongId(songId: number): SongImage[] {
    return db.prepare('SELECT * FROM song_images WHERE song_id = ? ORDER BY position ASC, created_at ASC').all(songId) as SongImage[]
  },

  getById(id: number): SongImage | null {
    return db.prepare('SELECT * FROM song_images WHERE id = ?').get(id) as SongImage | null
  },

  update(id: number, data: { image_url?: string; prompt?: string; seed?: number; position?: number }): SongImage | null {
    const stmt = db.prepare(`
      UPDATE song_images SET
        image_url = COALESCE(@image_url, image_url),
        prompt = COALESCE(@prompt, prompt),
        seed = COALESCE(@seed, seed),
        position = COALESCE(@position, position)
      WHERE id = @id
    `)
    stmt.run({ id, ...data })
    return this.getById(id)
  },

  setVideoClip(id: number, videoClipUrl: string, videoClipSeed: number): SongImage | null {
    const stmt = db.prepare(`
      UPDATE song_images SET
        video_clip_url = @videoClipUrl,
        video_clip_seed = @videoClipSeed
      WHERE id = @id
    `)
    stmt.run({ id, videoClipUrl, videoClipSeed })
    return this.getById(id)
  },

  clearVideoClips(songId: number): number {
    const result = db.prepare(`
      UPDATE song_images SET video_clip_url = NULL, video_clip_seed = NULL
      WHERE song_id = ?
    `).run(songId)
    return result.changes
  },

  getImagesWithoutVideoClips(songId: number): SongImage[] {
    return db.prepare(`
      SELECT * FROM song_images
      WHERE song_id = ? AND video_clip_url IS NULL
      ORDER BY position ASC, created_at ASC
    `).all(songId) as SongImage[]
  },

  deleteAllForSong(songId: number): number {
    const result = db.prepare('DELETE FROM song_images WHERE song_id = ?').run(songId)
    return result.changes
  },

  delete(id: number): boolean {
    const result = db.prepare('DELETE FROM song_images WHERE id = ?').run(id)
    return result.changes > 0
  },

  reorderPositions(songId: number, imageIds: number[]): void {
    const stmt = db.prepare('UPDATE song_images SET position = @position WHERE id = @id AND song_id = @songId')
    imageIds.forEach((id, index) => {
      stmt.run({ id, songId, position: index })
    })
  },
}

// Video operations
export const videoDb = {
  add(songId: number, data: { video_url: string; settings?: string }): SongVideo {
    const stmt = db.prepare(`
      INSERT INTO song_videos (song_id, video_url, settings)
      VALUES (@songId, @video_url, @settings)
    `)
    const result = stmt.run({ songId, settings: null, ...data })
    return db.prepare('SELECT * FROM song_videos WHERE id = ?').get(result.lastInsertRowid) as SongVideo
  },

  getBySongId(songId: number): SongVideo[] {
    return db.prepare('SELECT * FROM song_videos WHERE song_id = ? ORDER BY created_at DESC').all(songId) as SongVideo[]
  },

  getLatestForSong(songId: number): SongVideo | null {
    return db.prepare('SELECT * FROM song_videos WHERE song_id = ? ORDER BY created_at DESC LIMIT 1').get(songId) as SongVideo | null
  },

  delete(id: number): boolean {
    const result = db.prepare('DELETE FROM song_videos WHERE id = ?').run(id)
    return result.changes > 0
  },
}

export default db
