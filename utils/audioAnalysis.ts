import { MoodTag } from '@/stores/audioStore'
import { TempoDetector } from './tempoDetection'

// Emotion label set as defined in the PRD
export const EMOTION_LABELS = [
  'uplifting', 'melancholic', 'energetic', 'calm', 'dark', 
  'romantic', 'epic', 'nostalgic', 'tense', 'dreamy', 
  'triumphant', 'bittersweet', 'eerie', 'playful', 'gritty', 
  'contemplative', 'hopeful', 'somber', 'euphoric', 'mysterious'
]

// Creative palette mapping for emotions with rich, varied imagery
export const EMOTION_PALETTES: Record<string, { colors: string[], motifs: string[], styles: string[], subjects: string[] }> = {
  uplifting: {
    colors: ['warm golden', 'amber', 'honey yellow', 'soft coral', 'sky blue', 'champagne', 'rose gold'],
    motifs: [
      'hot air balloons floating over lavender fields', 'dancer silhouette against brilliant sunrise',
      'birds taking flight from misty lake at dawn', 'sunflowers turning toward golden light',
      'kites dancing in summer breeze over coastal cliffs', 'child running through golden wheat field',
      'butterflies emerging from chrysalis garden', 'confetti falling in celebration',
      'mountain climber reaching summit at sunrise', 'dolphins leaping through sparkling waves',
      'paper lanterns rising into night sky', 'bride spinning in flowing dress',
      'graduation caps thrown into blue sky', 'rainbow arching over waterfall',
      'hands releasing doves into morning light', 'yoga pose on cliff edge at sunrise'
    ],
    styles: ['impressionist painting', 'ethereal photography', 'Studio Ghibli inspired', 'watercolor dreamscape', 'golden hour photography', 'lifestyle advertising', 'inspirational poster art'],
    subjects: ['joyful celebration', 'moment of freedom', 'nature awakening', 'light breaking through', 'new beginnings', 'dreams taking flight', 'pure happiness']
  },
  melancholic: {
    colors: ['deep indigo', 'muted lavender', 'rain gray', 'faded teal', 'dusty rose'],
    motifs: ['lone figure with umbrella on rainy city street', 'abandoned piano in overgrown greenhouse', 'old photographs scattered on wooden floor', 'empty swing moving in the wind', 'lighthouse beam cutting through thick fog'],
    styles: ['film noir aesthetic', 'melancholic realism', 'Blade Runner inspired', 'romantic tragedy'],
    subjects: ['solitude', 'fading memories', 'beautiful decay', 'quiet longing']
  },
  energetic: {
    colors: ['electric crimson', 'neon cyan', 'fierce orange', 'vivid magenta', 'lightning white', 'plasma purple', 'solar flare gold'],
    motifs: [
      'lightning storm over futuristic cityscape', 'parkour runner mid-leap between rooftops',
      'wild horses galloping through ocean spray', 'fireworks exploding over metropolitan skyline',
      'abstract motion blur of racing lights', 'fighter jet breaking the sound barrier',
      'massive wave crashing against cliff face', 'volcanic eruption with lava fountains',
      'cheetah in full sprint across savanna', 'Formula 1 car cornering at speed',
      'breakdancer frozen mid-spin', 'skateboarder launching off halfpipe',
      'flock of birds exploding into flight', 'electric guitar strings vibrating with energy',
      'ninja warrior in dynamic combat pose', 'supercell thunderstorm over plains'
    ],
    styles: ['cyberpunk aesthetic', 'dynamic action photography', 'anime battle scene', 'high-speed motion capture', 'sports photography', 'concert photography', 'extreme sports cinematography'],
    subjects: ['explosive power', 'unstoppable momentum', 'raw energy', 'adrenaline rush', 'peak performance', 'maximum velocity', 'pure exhilaration']
  },
  calm: {
    colors: ['sage green', 'powder blue', 'cream white', 'soft sand', 'gentle mint'],
    motifs: ['zen garden with raked sand patterns', 'tea ceremony in minimalist space', 'sleeping cat in warm sunbeam', 'still pond reflecting cherry blossoms', 'morning meditation on misty mountain'],
    styles: ['Japanese minimalism', 'peaceful watercolor', 'mindful photography', 'hygge aesthetic'],
    subjects: ['inner peace', 'gentle stillness', 'natural harmony', 'quiet moment']
  },
  dark: {
    colors: ['void black', 'blood crimson', 'shadow purple', 'midnight blue', 'smoke gray'],
    motifs: ['gothic cathedral interior lit by single candle', 'raven perched on ancient skull', 'dark forest with bioluminescent fungi', 'eclipse casting shadow over ancient ruins', 'hooded figure in candlelit chamber'],
    styles: ['dark fantasy art', 'gothic romanticism', 'Berserk manga inspired', 'dark academia aesthetic'],
    subjects: ['forbidden secrets', 'ancient power', 'beautiful darkness', 'mystery unveiled']
  },
  romantic: {
    colors: ['blush pink', 'rose gold', 'champagne', 'soft peach', 'burgundy'],
    motifs: ['couple dancing in moonlit ballroom', 'love letters tied with silk ribbon', 'rose petals floating on bathwater', 'vintage Paris cafe at twilight', 'hands reaching toward each other underwater'],
    styles: ['romantic renaissance', 'French impressionism', 'vintage Hollywood glamour', 'fairytale illustration'],
    subjects: ['passionate love', 'tender intimacy', 'destined connection', 'eternal devotion']
  },
  epic: {
    colors: ['imperial gold', 'royal crimson', 'sapphire blue', 'bronze', 'ivory'],
    motifs: ['warrior standing before massive dragon', 'armada of ships beneath stormy sky', 'lone hero facing army at sunset', 'throne room with shafts of divine light', 'ancient titan emerging from ocean depths'],
    styles: ['cinematic widescreen', 'fantasy concept art', 'Lord of the Rings inspired', 'classical mythology'],
    subjects: ['legendary battle', 'heroic destiny', 'divine intervention', 'ultimate triumph']
  },
  nostalgic: {
    colors: ['sepia', 'faded amber', 'vintage cream', 'dusty rose', 'worn gold'],
    motifs: ['old vinyl record player spinning in afternoon light', 'childhood bedroom with faded posters', 'classic car on Route 66 at sunset', 'grandmother hands knitting by firelight', 'polaroid photos scattered on wooden table'],
    styles: ['vintage Kodachrome', 'retro Americana', '1970s film grain', 'nostalgic illustration'],
    subjects: ['cherished memories', 'simpler times', 'bittersweet past', 'timeless moments']
  },
  tense: {
    colors: ['warning red', 'toxic orange', 'smoke black', 'rust brown', 'pale flesh'],
    motifs: ['ticking clock with dramatic shadows', 'figure running through maze of mirrors', 'chess pieces in dramatic standoff', 'wolf eyes gleaming in darkness', 'single match flame in pitch black room'],
    styles: ['thriller cinematography', 'psychological horror', 'Hitchcock inspired', 'suspense noir'],
    subjects: ['imminent danger', 'critical moment', 'high stakes', 'edge of disaster']
  },
  dreamy: {
    colors: ['cotton candy pink', 'celestial blue', 'pearl white', 'soft lilac', 'iridescent'],
    motifs: ['floating islands in cotton cloud sky', 'girl with flowing hair underwater in light rays', 'giant glowing jellyfish in cosmic ocean', 'surreal melting clocks in desert landscape', 'staircase ascending into starlit void'],
    styles: ['surrealist painting', 'ethereal fantasy', 'Salvador Dali inspired', 'dreamcore aesthetic'],
    subjects: ['lucid dream', 'otherworldly beauty', 'impossible reality', 'cosmic wonder']
  },
  triumphant: {
    colors: ['victory gold', 'pure white', 'royal purple', 'champion red', 'sky blue'],
    motifs: ['phoenix rising from flames into golden sky', 'athlete crossing finish line in glory', 'sword raised against breaking dawn', 'confetti falling on celebrating crowd', 'flag planted on mountain summit'],
    styles: ['heroic realism', 'sports photography', 'triumphant illustration', 'Olympic ceremony'],
    subjects: ['ultimate victory', 'achieving impossible', 'moment of glory', 'overcoming odds']
  },
  bittersweet: {
    colors: ['golden amber', 'faded blue', 'autumn orange', 'twilight purple', 'soft gray'],
    motifs: ['last dance at farewell party', 'autumn leaves falling on empty bench', 'soldier returning home changed', 'graduation cap thrown into sunset', 'final goodbye at train station'],
    styles: ['emotional realism', 'melancholic beauty', 'life milestone photography', 'poignant illustration'],
    subjects: ['beautiful ending', 'growth through loss', 'necessary goodbye', 'mixed emotions']
  },
  eerie: {
    colors: ['sickly green', 'corpse blue', 'shadow black', 'pale white', 'blood red'],
    motifs: ['abandoned hospital corridor with flickering lights', 'pale hand emerging from dark mirror', 'child ghost in Victorian dress', 'twisted trees forming screaming faces', 'doll collection with watching eyes'],
    styles: ['psychological horror', 'Japanese horror inspired', 'uncanny valley', 'creepypasta aesthetic'],
    subjects: ['unsettling presence', 'something wrong', 'hidden terror', 'disturbing beauty']
  },
  playful: {
    colors: ['bubblegum pink', 'sunshine yellow', 'sky blue', 'lime green', 'tangerine'],
    motifs: ['colorful balloons lifting house into sky', 'puppies playing in field of daisies', 'candy kingdom with chocolate rivers', 'children splashing in summer rain', 'colorful koi fish in crystal pond'],
    styles: ['Pixar animation style', 'pop art', 'kawaii illustration', 'whimsical fantasy'],
    subjects: ['pure joy', 'innocent fun', 'childlike wonder', 'carefree moment']
  },
  gritty: {
    colors: ['concrete gray', 'rust orange', 'mud brown', 'asphalt black', 'smog yellow'],
    motifs: ['boxer training in underground gym', 'motorcycle gang riding desert highway', 'graffiti artist in abandoned warehouse', 'war-torn cityscape at dusk', 'mechanic hands covered in oil'],
    styles: ['documentary photography', 'urban realism', 'neo-western', 'street photography'],
    subjects: ['raw authenticity', 'struggle and survival', 'hard-earned life', 'unfiltered reality']
  },
  contemplative: {
    colors: ['deep ocean blue', 'warm gray', 'forest green', 'gentle brown', 'soft white'],
    motifs: ['philosopher gazing at infinite library', 'lone tree on cliff overlooking vast sea', 'person standing before massive abstract painting', 'astronaut floating alone viewing Earth', 'ancient ruins reclaimed by nature'],
    styles: ['existential art', 'philosophical illustration', 'quiet realism', 'introspective photography'],
    subjects: ['meaning of existence', 'infinite questions', 'silent reflection', 'cosmic perspective']
  },
  hopeful: {
    colors: ['dawn pink', 'fresh green', 'new sky blue', 'warm gold', 'soft white'],
    motifs: ['seedling breaking through concrete', 'rainbow after devastating storm', 'child taking first steps toward parent', 'sunrise over city after blackout', 'butterfly emerging from chrysalis'],
    styles: ['inspirational realism', 'optimistic illustration', 'new beginning aesthetic', 'life photography'],
    subjects: ['new beginning', 'second chance', 'light after darkness', 'promise of tomorrow']
  },
  somber: {
    colors: ['winter gray', 'mourning black', 'faded blue', 'ash white', 'deep brown'],
    motifs: ['empty chair at family dinner table', 'wilting flowers on gravestone', 'abandoned childhood toy in rain', 'figure walking alone through cemetery', 'candle burning down to nothing'],
    styles: ['sorrowful realism', 'memorial photography', 'quiet tragedy', 'thoughtful illustration'],
    subjects: ['profound loss', 'quiet grief', 'honoring memory', 'letting go']
  },
  euphoric: {
    colors: ['electric rainbow', 'glowing neon', 'pure white light', 'prismatic', 'vivid everything'],
    motifs: ['crowd at peak of concert with hands raised', 'person spinning in rain of gold confetti', 'explosion of color in paint war', 'astronaut witnessing nebula birth', 'dancer surrounded by swirling aurora'],
    styles: ['psychedelic art', 'festival photography', 'maximalist design', 'ecstatic expression'],
    subjects: ['peak experience', 'overwhelming joy', 'transcendent moment', 'pure ecstasy']
  },
  mysterious: {
    colors: ['twilight purple', 'midnight blue', 'silver', 'void black', 'starlight white'],
    motifs: ['hooded figure entering hidden doorway', 'ancient map with glowing symbols', 'eye peering through cosmic void', 'secret garden behind impossible door', 'spiral staircase descending into earth'],
    styles: ['occult illustration', 'mystery thriller', 'esoteric art', 'cosmic horror'],
    subjects: ['hidden knowledge', 'unanswered questions', 'forbidden discovery', 'unknown realm']
  }
}

// Fast audio analysis function using the new FastAudioAnalyzer
export async function analyzeAudioMood(audioFile: File): Promise<{
  tags: MoodTag[]
  valence: number
  arousal: number
  tempo: number
  tempoConfidence: number
  description?: string
  visualPrompt?: string
}> {
  // Import the fast analyzer dynamically to avoid circular dependencies
  const { FastAudioAnalyzer } = await import('./fastAudioAnalysis')
  
  const analyzer = new FastAudioAnalyzer()
  
  try {
    // Use the fast analyzer with timeout protection
    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => reject(new Error('Audio analysis timed out after 5 seconds')), 5000)
    })
    
    const result = await Promise.race([
      analyzer.analyzeAudio(audioFile),
      timeoutPromise
    ])
    
    return result
  } catch (error) {
    console.error('Fast audio analysis failed, falling back to basic analysis:', error)
    
    // Fallback to basic analysis
    const estimatedTempo = estimateTempoFromFile(audioFile)
    const mockTags: MoodTag[] = [
      { name: 'energetic', score: 0.7, confidence: 0.5 },
      { name: 'uplifting', score: 0.6, confidence: 0.5 }
    ]
    
    return {
      tags: mockTags,
      valence: 0.65,
      arousal: 0.7,
      tempo: estimatedTempo,
      tempoConfidence: 0.1
    }
  } finally {
    analyzer.destroy()
  }
}

// Estimate tempo from file characteristics (fallback method)
function estimateTempoFromFile(file: File): number {
  // Simple heuristic: larger files might be longer songs, longer songs tend to be slower
  const sizeMB = file.size / (1024 * 1024)
  
  if (sizeMB < 2) return 140 // Small file, likely fast tempo
  if (sizeMB < 5) return 120 // Medium file, moderate tempo
  if (sizeMB < 10) return 100 // Larger file, slower tempo
  return 90 // Very large file, likely slow tempo
}

// Adjust mood tags based on detected tempo
function adjustMoodBasedOnTempo(tags: MoodTag[], tempo: number): MoodTag[] {
  const adjustedTags = [...tags]
  
  // Boost energetic/upbeat tags for fast tempo
  if (tempo > 140) {
    adjustedTags.forEach(tag => {
      if (['energetic', 'uplifting', 'playful', 'triumphant'].includes(tag.name)) {
        tag.score = Math.min(1.0, tag.score * 1.2)
      }
    })
  }
  
  // Boost calm/contemplative tags for slow tempo
  if (tempo < 80) {
    adjustedTags.forEach(tag => {
      if (['calm', 'contemplative', 'melancholic', 'dreamy'].includes(tag.name)) {
        tag.score = Math.min(1.0, tag.score * 1.2)
      }
    })
  }
  
  // Sort by adjusted scores
  return adjustedTags.sort((a, b) => b.score - a.score)
}

// Adjust valence based on tempo
function adjustValenceBasedOnTempo(baseValence: number, tempo: number): number {
  // Fast tempo tends to be more positive
  if (tempo > 140) {
    return Math.min(1.0, baseValence * 1.1)
  }
  // Slow tempo can be more neutral
  if (tempo < 80) {
    return baseValence * 0.9
  }
  return baseValence
}

// Adjust arousal based on tempo
function adjustArousalBasedOnTempo(baseArousal: number, tempo: number): number {
  // Fast tempo = high energy
  if (tempo > 140) {
    return Math.min(1.0, baseArousal * 1.15)
  }
  // Slow tempo = lower energy
  if (tempo < 80) {
    return baseArousal * 0.8
  }
  return baseArousal
}

// Generate creative prompt from mood tags
export function generatePromptFromMood(
  moodTags: MoodTag[],
  intensity: number,
  aspectRatio: string
): string {
  const primaryEmotion = moodTags[0]?.name || 'calm'
  const secondaryEmotion = moodTags[1]?.name
  const palette = EMOTION_PALETTES[primaryEmotion] || EMOTION_PALETTES.calm

  // Time of day variations
  const timesOfDay = [
    'at golden hour', 'during blue hour', 'at dawn', 'at dusk',
    'under moonlight', 'at high noon', 'in the twilight', 'at sunrise',
    'beneath starlight', 'in morning mist', 'at magic hour', ''
  ]
  const timeOfDay = timesOfDay[Math.floor(Math.random() * timesOfDay.length)]

  // Weather/atmosphere variations
  const weatherConditions = [
    'with dramatic storm clouds', 'in gentle rain', 'with rays of light breaking through',
    'in mystical fog', 'with snow falling softly', 'under a clear sky',
    'with wind-swept elements', 'in ethereal mist', 'with rainbow prismatic light',
    'in dust-filled air', 'with aurora overhead', ''
  ]
  const weather = weatherConditions[Math.floor(Math.random() * weatherConditions.length)]

  // Varied intensity descriptors (randomized within level)
  const intensityDescriptors: Record<number, string[]> = {
    1: ['whisper-soft', 'subtly nuanced', 'gently understated', 'quietly beautiful', 'delicately rendered'],
    2: ['softly refined', 'gracefully composed', 'elegantly simple', 'tenderly captured', 'peacefully serene'],
    3: ['beautifully balanced', 'artfully composed', 'richly detailed', 'harmoniously blended', 'expertly crafted'],
    4: ['strikingly bold', 'powerfully dramatic', 'intensely vivid', 'dynamically charged', 'fiercely beautiful'],
    5: ['overwhelmingly epic', 'breathtakingly intense', 'explosively dramatic', 'magnificently grand', 'awe-inspiringly powerful']
  }
  const intensityDesc = intensityDescriptors[intensity]?.[Math.floor(Math.random() * 5)] || 'beautifully composed'

  // Lighting variations by intensity
  const lightingOptions: Record<number, string[]> = {
    1: ['soft diffused light', 'gentle ambient glow', 'subtle natural illumination', 'delicate backlighting'],
    2: ['warm golden light', 'soft directional rays', 'gentle rim lighting', 'peaceful natural light'],
    3: ['cinematic lighting', 'dramatic key light', 'balanced chiaroscuro', 'professional studio lighting'],
    4: ['bold dramatic lighting', 'stark contrast lighting', 'intense volumetric rays', 'powerful spotlight effect'],
    5: ['epic god rays', 'explosive light bursts', 'otherworldly illumination', 'divine radiance']
  }
  const lighting = lightingOptions[intensity]?.[Math.floor(Math.random() * 4)] || 'cinematic lighting'

  // Aspect ratio affects composition
  const compositionVariants: Record<string, string[]> = {
    '1:1': ['centered symmetrical framing', 'iconic square composition', 'balanced focal point', 'geometric harmony'],
    '9:16': ['towering vertical drama', 'ascending perspective', 'portrait grandeur', 'vertical narrative flow'],
    '16:9': ['epic widescreen vista', 'cinematic panorama', 'expansive horizon', 'sweeping landscape view'],
    '4:5': ['elegant portrait framing', 'intimate vertical crop', 'refined composition', 'classic proportions']
  }
  const compositions = compositionVariants[aspectRatio] || compositionVariants['16:9']
  const composition = compositions[Math.floor(Math.random() * compositions.length)]

  // Pick random creative elements
  const motif = palette.motifs[Math.floor(Math.random() * palette.motifs.length)]
  const style = palette.styles[Math.floor(Math.random() * palette.styles.length)]
  const subject = palette.subjects[Math.floor(Math.random() * palette.subjects.length)]

  // Pick 2-3 colors for variety
  const shuffledColors = [...palette.colors].sort(() => Math.random() - 0.5)
  const selectedColors = shuffledColors.slice(0, 2 + Math.floor(Math.random() * 2)).join(' and ')

  // Camera and lens variations
  const cameraStyles = [
    'shot on ARRI Alexa 65', 'captured with Hasselblad medium format', 'RED cinema camera footage',
    'shot on 35mm film', 'anamorphic widescreen', 'vintage Leica aesthetic',
    'drone aerial perspective', 'IMAX quality capture', 'Panavision cinematic look'
  ]
  const camera = cameraStyles[Math.floor(Math.random() * cameraStyles.length)]

  // Quality tags (varied)
  const qualityTags = [
    'masterpiece', 'award-winning', 'museum quality', 'gallery exhibition piece',
    'critically acclaimed', 'visually stunning', 'breathtaking', 'spectacular'
  ]
  const quality = qualityTags[Math.floor(Math.random() * qualityTags.length)]

  // Build prompt with varied templates
  const templates = [
    `${motif} ${timeOfDay} ${weather}, ${intensityDesc} ${style} aesthetic, ${selectedColors} palette, ${lighting}, ${composition}, ${camera}, ${quality}`,
    `${style} interpretation of ${motif}, ${intensityDesc} and evocative, ${selectedColors} tones ${timeOfDay}, ${lighting}, ${weather}, ${composition}, ${quality}`,
    `${motif}, ${weather} ${timeOfDay}, rendered in ${style} style, ${selectedColors} color scheme, ${intensityDesc} atmosphere, ${lighting}, ${camera}, ${quality}`,
    `cinematic ${motif} ${timeOfDay}, ${style} inspired, ${intensityDesc} mood of ${subject}, ${selectedColors} hues, ${lighting} ${weather}, ${composition}, ${quality}`,
  ]

  // Add secondary emotion influence occasionally
  let prompt = templates[Math.floor(Math.random() * templates.length)]
  if (secondaryEmotion && EMOTION_PALETTES[secondaryEmotion] && Math.random() > 0.5) {
    const secondaryPalette = EMOTION_PALETTES[secondaryEmotion]
    const secondarySubject = secondaryPalette.subjects[Math.floor(Math.random() * secondaryPalette.subjects.length)]
    prompt += `, undertones of ${secondarySubject}`
  }

  // Clean up empty slots and double spaces
  prompt = prompt.replace(/\s+,/g, ',').replace(/,\s*,/g, ',').replace(/\s+/g, ' ').trim()

  return prompt
}

// Calculate audio duration from file
export function getAudioDuration(file: File): Promise<number> {
  return new Promise((resolve, reject) => {
    const audio = new Audio()
    audio.preload = 'metadata'
    
    const timeout = setTimeout(() => {
      reject(new Error('Audio duration detection timed out'))
    }, 10000) // 10 second timeout
    
    audio.onloadedmetadata = () => {
      clearTimeout(timeout)
      if (audio.duration && !isNaN(audio.duration) && audio.duration > 0) {
        resolve(audio.duration)
      } else {
        reject(new Error('Invalid audio duration'))
      }
      // Clean up
      audio.src = ''
    }
    
    audio.onerror = () => {
      clearTimeout(timeout)
      reject(new Error('Failed to load audio file'))
      // Clean up
      audio.src = ''
    }
    
    audio.src = URL.createObjectURL(file)
  })
}

// Validate audio file
export function validateAudioFile(file: File): { valid: boolean; error?: string } {
  const validTypes = ['audio/mpeg', 'audio/wav', 'audio/mp4', 'audio/aac', 'audio/ogg']
  const maxSize = 50 * 1024 * 1024 // 50MB
  
  if (!validTypes.includes(file.type)) {
    return { valid: false, error: 'Please upload a valid audio file (MP3, WAV, M4A, AAC, OGG)' }
  }
  
  if (file.size > maxSize) {
    return { valid: false, error: 'File size must be less than 50MB' }
  }
  
  return { valid: true }
}
