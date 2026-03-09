/**
 * Advanced Prompt Enhancement for Music Video Gen
 * Model-specific optimizations and quality boosters
 */

import { ModelType } from './comfyuiClient'

// ============================================================================
// Types
// ============================================================================

export interface PromptEnhancementOptions {
  basePrompt: string
  stylePack: string
  intensity: number // 1-5
  coherence: number // 1-5
  model?: ModelType
  mood?: MoodContext
  includeNegative?: boolean
  camera?: CameraStyle
  lens?: LensStyle
  filmStock?: FilmStock
}

export interface MoodContext {
  valence: number // 0-1 (sad to happy)
  arousal: number // 0-1 (calm to energetic)
  tags: string[]
  tempo?: number
}

// Camera style options
export type CameraStyle =
  | 'auto'
  | 'dslr'
  | 'mirrorless'
  | 'medium-format'
  | 'large-format'
  | 'cinema'
  | 'vintage'
  | 'polaroid'
  | 'smartphone'
  | 'drone'
  | 'gopro'
  | 'film-35mm'
  | 'film-120'
  | 'disposable'

// Lens style options
export type LensStyle =
  | 'auto'
  | 'wide'           // 14-24mm
  | 'ultra-wide'     // 8-14mm
  | 'standard'       // 35-50mm
  | 'portrait'       // 85mm
  | 'telephoto'      // 70-200mm
  | 'super-telephoto' // 300mm+
  | 'macro'
  | 'fisheye'
  | 'tilt-shift'
  | 'anamorphic'
  | 'vintage-lens'
  | 'soft-focus'

// Film stock options
export type FilmStock =
  | 'none'
  | 'kodak-portra-400'
  | 'kodak-portra-800'
  | 'kodak-ektar-100'
  | 'kodak-gold-200'
  | 'kodak-ultramax-400'
  | 'kodak-vision3-500t'
  | 'fuji-pro-400h'
  | 'fuji-superia-400'
  | 'fuji-velvia-50'
  | 'fuji-provia-100f'
  | 'ilford-hp5'
  | 'ilford-delta-3200'
  | 'cinestill-800t'
  | 'lomography-800'

export interface EnhancedPrompt {
  positive: string
  negative: string
  model: string
}

// ============================================================================
// Quality Boosters (model-specific)
// ============================================================================

const QUALITY_BOOSTERS = {
  // Z-IMAGE responds well to these
  'z-image': [
    'masterpiece',
    'best quality',
    'highly detailed',
    'sharp focus',
    'professional',
    '8k uhd',
  ],
  'z-image-turbo': [
    'masterpiece',
    'best quality',
    'highly detailed',
    'sharp focus',
  ],
  // Klein/Flux prefers natural language
  'klein': [
    'professional photography',
    'stunning composition',
    'award-winning',
    'incredibly detailed',
  ],
  // SDXL responds well to tag-style prompts
  'sdxl': [
    'masterpiece',
    'best quality',
    'highly detailed',
    'sharp focus',
    'professional lighting',
    'cinematic',
    '8k resolution',
  ],
}

// ============================================================================
// Camera Configurations
// ============================================================================

const CAMERA_CONFIGS: Record<CameraStyle, {
  name: string
  prompt: string
  characteristics: string[]
}> = {
  'auto': {
    name: 'Auto',
    prompt: '',
    characteristics: [],
  },
  'dslr': {
    name: 'DSLR Camera',
    prompt: 'professional DSLR photography',
    characteristics: ['sharp details', 'accurate colors', 'professional quality'],
  },
  'mirrorless': {
    name: 'Mirrorless Camera',
    prompt: 'high resolution digital photography',
    characteristics: ['exceptional detail', 'wide dynamic range', 'precise focus'],
  },
  'medium-format': {
    name: 'Medium Format',
    prompt: 'medium format photography style',
    characteristics: ['incredibly detailed', 'shallow depth of field', 'medium format look', 'creamy bokeh'],
  },
  'large-format': {
    name: 'Large Format',
    prompt: 'large format photography aesthetic',
    characteristics: ['extreme detail', 'tilt-shift capability', 'massive resolution', 'fine art quality'],
  },
  'cinema': {
    name: 'Cinema Camera',
    prompt: 'cinematic film still',
    characteristics: ['cinematic quality', 'film-like color science', 'wide dynamic range', 'anamorphic ready'],
  },
  'vintage': {
    name: 'Vintage Camera',
    prompt: 'vintage photography aesthetic',
    characteristics: ['classic rendering', 'vintage color palette', 'soft vignette', 'nostalgic feel'],
  },
  'polaroid': {
    name: 'Polaroid',
    prompt: 'instant film photography style',
    characteristics: ['instant film look', 'white border frame', 'soft colors', 'nostalgic quality', 'slightly washed out'],
  },
  'smartphone': {
    name: 'Smartphone',
    prompt: 'modern smartphone photography',
    characteristics: ['computational photography', 'HDR processing', 'natural look'],
  },
  'drone': {
    name: 'Drone Camera',
    prompt: 'aerial photography perspective',
    characteristics: ['aerial perspective', 'wide vista', 'bird\'s eye view'],
  },
  'gopro': {
    name: 'GoPro',
    prompt: 'action camera POV shot',
    characteristics: ['wide angle distortion', 'action shot', 'immersive POV', 'slight barrel distortion'],
  },
  'film-35mm': {
    name: '35mm Film Camera',
    prompt: '35mm film photography',
    characteristics: ['film grain', 'organic colors', 'classic rendering', 'timeless quality'],
  },
  'film-120': {
    name: '120 Medium Format Film',
    prompt: '120 medium format film photography',
    characteristics: ['medium format film', 'beautiful tones', 'creamy bokeh', 'fine grain'],
  },
  'disposable': {
    name: 'Disposable Camera',
    prompt: 'disposable film camera aesthetic',
    characteristics: ['flash photography', 'consumer film look', 'slight blur', 'casual aesthetic', 'party vibes'],
  },
}

// ============================================================================
// Lens Configurations
// ============================================================================

const LENS_CONFIGS: Record<LensStyle, {
  name: string
  focalLength: string
  prompt: string
  characteristics: string[]
  aperture?: string
}> = {
  'auto': {
    name: 'Auto',
    focalLength: '',
    prompt: '',
    characteristics: [],
  },
  'ultra-wide': {
    name: 'Ultra Wide Angle',
    focalLength: '14mm',
    prompt: '14mm ultra wide angle lens',
    characteristics: ['dramatic perspective', 'expansive view', 'architectural distortion', 'environmental context'],
    aperture: 'f/2.8',
  },
  'wide': {
    name: 'Wide Angle',
    focalLength: '24mm',
    prompt: '24mm wide angle lens',
    characteristics: ['wide perspective', 'environmental portrait', 'spatial context'],
    aperture: 'f/1.4',
  },
  'standard': {
    name: 'Standard',
    focalLength: '50mm',
    prompt: '50mm lens',
    characteristics: ['natural perspective', 'human eye view', 'versatile framing'],
    aperture: 'f/1.4',
  },
  'portrait': {
    name: 'Portrait Lens',
    focalLength: '85mm',
    prompt: '85mm f/1.4 portrait lens',
    characteristics: ['beautiful bokeh', 'subject separation', 'flattering compression', 'creamy background blur'],
    aperture: 'f/1.4',
  },
  'telephoto': {
    name: 'Telephoto',
    focalLength: '135mm',
    prompt: '135mm telephoto lens',
    characteristics: ['compressed perspective', 'subject isolation', 'background compression'],
    aperture: 'f/2',
  },
  'super-telephoto': {
    name: 'Super Telephoto',
    focalLength: '400mm',
    prompt: '400mm super telephoto lens',
    characteristics: ['extreme compression', 'distant subject', 'background blur', 'wildlife style'],
    aperture: 'f/2.8',
  },
  'macro': {
    name: 'Macro Lens',
    focalLength: '100mm macro',
    prompt: '100mm macro lens, extreme close-up',
    characteristics: ['extreme detail', 'shallow depth of field', 'intimate perspective', '1:1 magnification'],
    aperture: 'f/2.8',
  },
  'fisheye': {
    name: 'Fisheye',
    focalLength: '8mm',
    prompt: '8mm fisheye lens',
    characteristics: ['extreme distortion', '180 degree view', 'circular perspective', 'creative effect'],
    aperture: 'f/3.5',
  },
  'tilt-shift': {
    name: 'Tilt-Shift',
    focalLength: '45mm TS',
    prompt: 'tilt-shift lens, selective focus',
    characteristics: ['miniature effect', 'selective plane of focus', 'architectural correction', 'dreamy blur'],
    aperture: 'f/2.8',
  },
  'anamorphic': {
    name: 'Anamorphic',
    focalLength: '50mm anamorphic',
    prompt: 'anamorphic lens, 2.39:1 aspect ratio',
    characteristics: ['oval bokeh', 'horizontal lens flares', 'cinematic widescreen', 'blue streak flares'],
    aperture: 'T2',
  },
  'vintage-lens': {
    name: 'Vintage Lens',
    focalLength: '58mm vintage',
    prompt: 'vintage Helios 44-2 lens',
    characteristics: ['swirly bokeh', 'character flaws', 'dreamy rendering', 'bubble bokeh'],
    aperture: 'f/2',
  },
  'soft-focus': {
    name: 'Soft Focus',
    focalLength: '85mm soft focus',
    prompt: 'soft focus portrait lens',
    characteristics: ['ethereal glow', 'dreamy softness', 'romantic look', 'skin smoothing'],
    aperture: 'f/2',
  },
}

// ============================================================================
// Film Stock Configurations
// ============================================================================

const FILM_CONFIGS: Record<FilmStock, {
  name: string
  prompt: string
  characteristics: string[]
  colorProfile: string
}> = {
  'none': {
    name: 'Digital',
    prompt: '',
    characteristics: [],
    colorProfile: '',
  },
  'kodak-portra-400': {
    name: 'Kodak Portra 400',
    prompt: 'Kodak Portra 400 film',
    characteristics: ['warm skin tones', 'fine grain', 'soft pastel colors', 'natural shadows'],
    colorProfile: 'warm and natural color palette, slightly lifted blacks',
  },
  'kodak-portra-800': {
    name: 'Kodak Portra 800',
    prompt: 'Kodak Portra 800 film',
    characteristics: ['higher grain', 'warm tones', 'excellent in low light', 'versatile'],
    colorProfile: 'warm tones with visible but pleasing grain',
  },
  'kodak-ektar-100': {
    name: 'Kodak Ektar 100',
    prompt: 'Kodak Ektar 100 film',
    characteristics: ['vivid colors', 'ultra fine grain', 'high saturation', 'punchy contrast'],
    colorProfile: 'saturated vivid colors, deep blues and rich reds',
  },
  'kodak-gold-200': {
    name: 'Kodak Gold 200',
    prompt: 'Kodak Gold 200 film',
    characteristics: ['golden warm tones', 'consumer film look', 'nostalgic colors'],
    colorProfile: 'golden warm cast, slightly muted shadows',
  },
  'kodak-ultramax-400': {
    name: 'Kodak Ultramax 400',
    prompt: 'Kodak Ultramax 400 film',
    characteristics: ['punchy colors', 'versatile', 'consumer film aesthetic'],
    colorProfile: 'saturated colors with slight cyan shift in shadows',
  },
  'kodak-vision3-500t': {
    name: 'Kodak Vision3 500T',
    prompt: 'Kodak Vision3 500T cinema film',
    characteristics: ['tungsten balanced', 'cinema quality', 'excellent latitude', 'iconic movie look'],
    colorProfile: 'cinematic colors, slight orange/teal palette',
  },
  'fuji-pro-400h': {
    name: 'Fuji Pro 400H',
    prompt: 'Fuji Pro 400H film',
    characteristics: ['soft pastel colors', 'beautiful skin tones', 'fine grain', 'subtle greens'],
    colorProfile: 'soft pastel palette, muted but beautiful colors',
  },
  'fuji-superia-400': {
    name: 'Fuji Superia 400',
    prompt: 'Fuji Superia 400 film',
    characteristics: ['cool tones', 'green shadows', 'everyday film look'],
    colorProfile: 'cooler tones with characteristic green in shadows',
  },
  'fuji-velvia-50': {
    name: 'Fuji Velvia 50',
    prompt: 'Fuji Velvia 50 slide film',
    characteristics: ['extremely saturated', 'high contrast', 'vivid colors', 'landscape photography'],
    colorProfile: 'hyper saturated colors, deep contrast, vivid greens and blues',
  },
  'fuji-provia-100f': {
    name: 'Fuji Provia 100F',
    prompt: 'Fuji Provia 100F slide film',
    characteristics: ['neutral colors', 'fine grain', 'accurate reproduction'],
    colorProfile: 'accurate natural colors with fine grain',
  },
  'ilford-hp5': {
    name: 'Ilford HP5 Plus 400',
    prompt: 'Ilford HP5 Plus 400 black and white film',
    characteristics: ['classic black and white', 'medium contrast', 'versatile grain'],
    colorProfile: 'black and white with rich tonal range',
  },
  'ilford-delta-3200': {
    name: 'Ilford Delta 3200',
    prompt: 'Ilford Delta 3200 black and white film',
    characteristics: ['high ISO', 'pronounced grain', 'dramatic contrast', 'moody'],
    colorProfile: 'high contrast black and white with expressive grain',
  },
  'cinestill-800t': {
    name: 'CineStill 800T',
    prompt: 'CineStill 800T film',
    characteristics: ['tungsten balanced', 'halation glow around lights', 'cinematic colors', 'night photography'],
    colorProfile: 'cinematic with red halation around highlights, teal shadows',
  },
  'lomography-800': {
    name: 'Lomography 800',
    prompt: 'Lomography 800 film',
    characteristics: ['experimental colors', 'high saturation', 'unpredictable', 'artistic'],
    colorProfile: 'vibrant unpredictable colors, creative color shifts',
  },
}

const NEGATIVE_PROMPTS = {
  'z-image': 'blurry, low quality, distorted, deformed, ugly, bad anatomy, watermark, signature, text, camera, camera equipment, photography equipment, lens, tripod',
  'z-image-turbo': 'blurry, low quality, distorted, deformed, ugly, bad anatomy, watermark, camera, camera equipment, photography equipment, lens, tripod',
  'klein': 'camera, camera equipment, photography equipment, lens, tripod', // Add camera exclusions
  'sdxl': 'blurry, bad quality, worst quality, low quality, normal quality, jpeg artifacts, ugly, distorted, deformed, bad anatomy, bad proportions, watermark, signature, text, logo, cropped, out of frame, camera, camera equipment, photography equipment, lens, tripod',
}

// ============================================================================
// Style Packs (enhanced with more detail)
// ============================================================================

const STYLE_PACKS: Record<string, {
  template: string
  modifiers: string[]
  lighting: string
  mood: string
}> = {
  default: {
    template: '{prompt}',
    modifiers: ['cinematic composition', 'professional photography'],
    lighting: 'natural lighting with subtle shadows',
    mood: 'balanced atmosphere',
  },
  cinematic: {
    template: '{prompt}, cinematic film still',
    modifiers: ['movie scene', 'dramatic composition', 'widescreen format', 'depth of field'],
    lighting: 'dramatic cinematic lighting, volumetric light rays, chiaroscuro',
    mood: 'epic and emotional atmosphere',
  },
  artistic: {
    template: '{prompt}, artistic interpretation',
    modifiers: ['painterly style', 'expressive brushwork', 'gallery-worthy', 'fine art'],
    lighting: 'soft diffused lighting, artistic shadows',
    mood: 'contemplative and evocative',
  },
  photorealistic: {
    template: '{prompt}, photorealistic',
    modifiers: ['DSLR photograph', 'RAW photo', 'ultra realistic', '35mm film'],
    lighting: 'natural golden hour lighting, soft shadows, realistic reflections',
    mood: 'authentic and true-to-life',
  },
  abstract: {
    template: '{prompt}, abstract art',
    modifiers: ['geometric shapes', 'bold colors', 'modern art', 'contemporary design'],
    lighting: 'dynamic lighting, color gradients',
    mood: 'experimental and thought-provoking',
  },
  spiderverse: {
    template: '{prompt}, Spider-Verse animation style',
    modifiers: ['comic book aesthetic', 'halftone dots', 'bold outlines', 'cel shading', 'dynamic poses'],
    lighting: 'vibrant neon colors, high contrast, rim lighting',
    mood: 'energetic and action-packed',
  },
  cyberpunk: {
    template: '{prompt}, cyberpunk aesthetic',
    modifiers: ['futuristic cityscape', 'holographic displays', 'chrome and glass', 'tech noir'],
    lighting: 'neon lights, pink and blue color palette, rain reflections, volumetric fog',
    mood: 'dystopian yet beautiful',
  },
  retro: {
    template: '{prompt}, retro 80s style',
    modifiers: ['synthwave aesthetic', 'VHS quality', 'vintage filter', 'nostalgic'],
    lighting: 'sunset colors, purple and orange gradients, grid lines',
    mood: 'nostalgic and dreamy',
  },
  fantasy: {
    template: '{prompt}, fantasy art',
    modifiers: ['magical elements', 'ethereal glow', 'mystical creatures', 'enchanted'],
    lighting: 'magical golden light, fairy dust particles, soft bloom',
    mood: 'whimsical and enchanting',
  },
  minimalist: {
    template: '{prompt}, minimalist design',
    modifiers: ['clean lines', 'negative space', 'simple geometry', 'modern'],
    lighting: 'soft even lighting, subtle shadows',
    mood: 'calm and sophisticated',
  },
  noir: {
    template: '{prompt}, film noir style',
    modifiers: ['black and white', 'high contrast', 'detective mystery', 'moody shadows'],
    lighting: 'harsh directional light, deep shadows, venetian blind shadows',
    mood: 'mysterious and atmospheric',
  },
  anime: {
    template: '{prompt}, anime style',
    modifiers: ['anime aesthetic', 'vibrant colors', 'expressive eyes', 'detailed backgrounds'],
    lighting: 'bright and colorful, soft cel shading, rim light highlights',
    mood: 'dynamic and expressive',
  },
  vaporwave: {
    template: '{prompt}, vaporwave aesthetic',
    modifiers: ['glitch art', 'retro technology', 'Greek statues', 'palm trees'],
    lighting: 'pink and cyan gradients, sunset colors, geometric grids',
    mood: 'surreal and nostalgic',
  },
  horror: {
    template: '{prompt}, horror atmosphere',
    modifiers: ['dark and ominous', 'unsettling', 'gothic elements', 'eerie'],
    lighting: 'low key lighting, harsh shadows, fog, moonlight',
    mood: 'tense and foreboding',
  },
  dreamy: {
    template: '{prompt}, dreamlike quality',
    modifiers: ['soft focus', 'ethereal', 'surreal elements', 'floating particles'],
    lighting: 'soft diffused glow, pastel colors, lens flare',
    mood: 'peaceful and otherworldly',
  },
}

// ============================================================================
// Intensity Modifiers
// ============================================================================

const INTENSITY_LEVELS: Record<number, { adjectives: string[]; strength: string }> = {
  1: {
    adjectives: ['subtle', 'gentle', 'soft', 'delicate', 'understated'],
    strength: 'whisper of',
  },
  2: {
    adjectives: ['mild', 'light', 'modest', 'restrained', 'refined'],
    strength: 'touch of',
  },
  3: {
    adjectives: ['balanced', 'harmonious', 'well-composed', 'elegant'],
    strength: '',
  },
  4: {
    adjectives: ['bold', 'vibrant', 'striking', 'powerful', 'dynamic'],
    strength: 'strong',
  },
  5: {
    adjectives: ['intense', 'dramatic', 'overwhelming', 'extreme', 'breathtaking'],
    strength: 'extreme',
  },
}

// ============================================================================
// Coherence/Consistency Modifiers
// ============================================================================

const COHERENCE_LEVELS: Record<number, { style: string; variation: string }> = {
  1: {
    style: 'eclectic mix of styles',
    variation: 'high variation, experimental',
  },
  2: {
    style: 'loosely unified style',
    variation: 'some variation, creative interpretation',
  },
  3: {
    style: 'cohesive visual style',
    variation: 'balanced composition',
  },
  4: {
    style: 'highly consistent style',
    variation: 'unified aesthetic, consistent elements',
  },
  5: {
    style: 'perfectly uniform style',
    variation: 'strict consistency, precise uniformity',
  },
}

// ============================================================================
// Mood-based Enhancements
// ============================================================================

function getMoodEnhancements(mood: MoodContext): string[] {
  const enhancements: string[] = []

  // Valence (emotional positivity)
  if (mood.valence < 0.3) {
    enhancements.push('melancholic atmosphere', 'somber tones', 'emotional depth')
  } else if (mood.valence < 0.5) {
    enhancements.push('contemplative mood', 'thoughtful atmosphere')
  } else if (mood.valence > 0.7) {
    enhancements.push('joyful atmosphere', 'vibrant energy', 'uplifting mood')
  } else if (mood.valence > 0.5) {
    enhancements.push('positive atmosphere', 'warm feeling')
  }

  // Arousal (energy level)
  if (mood.arousal < 0.3) {
    enhancements.push('calm and peaceful', 'serene', 'tranquil')
  } else if (mood.arousal < 0.5) {
    enhancements.push('relaxed atmosphere', 'gentle movement')
  } else if (mood.arousal > 0.7) {
    enhancements.push('high energy', 'dynamic motion', 'intense action')
  } else if (mood.arousal > 0.5) {
    enhancements.push('energetic', 'lively atmosphere')
  }

  // Tempo-based enhancements
  if (mood.tempo) {
    if (mood.tempo < 80) {
      enhancements.push('slow and flowing')
    } else if (mood.tempo > 140) {
      enhancements.push('fast-paced', 'rhythmic energy')
    } else if (mood.tempo > 120) {
      enhancements.push('upbeat rhythm')
    }
  }

  // Include relevant mood tags
  const relevantTags = mood.tags
    .filter(tag => !['music', 'audio', 'song'].includes(tag.toLowerCase()))
    .slice(0, 3)

  if (relevantTags.length > 0) {
    enhancements.push(...relevantTags.map(tag => `${tag} vibes`))
  }

  return enhancements
}

// ============================================================================
// Main Enhancement Function
// ============================================================================

export function enhancePrompt(options: PromptEnhancementOptions): EnhancedPrompt {
  const {
    basePrompt,
    stylePack,
    intensity,
    coherence,
    model = 'auto',
    mood,
    includeNegative = true,
    camera = 'auto',
    lens = 'auto',
    filmStock = 'none',
  } = options

  // Get style configuration
  const style = STYLE_PACKS[stylePack] || STYLE_PACKS.default
  const intensityConfig = INTENSITY_LEVELS[intensity] || INTENSITY_LEVELS[3]
  const coherenceConfig = COHERENCE_LEVELS[coherence] || COHERENCE_LEVELS[3]
  const cameraConfig = CAMERA_CONFIGS[camera] || CAMERA_CONFIGS['auto']
  const lensConfig = LENS_CONFIGS[lens] || LENS_CONFIGS['auto']
  const filmConfig = FILM_CONFIGS[filmStock] || FILM_CONFIGS['none']

  // Determine actual model for quality boosters
  const actualModel = model === 'auto' ? 'z-image-turbo' : model
  const qualityBoosters = QUALITY_BOOSTERS[actualModel] || QUALITY_BOOSTERS['sdxl']
  const negativePrompt = includeNegative ? (NEGATIVE_PROMPTS[actualModel] || NEGATIVE_PROMPTS['sdxl']) : ''

  // Build the enhanced prompt
  const parts: string[] = []

  // 1. Apply style template
  let styledPrompt = style.template.replace('{prompt}', basePrompt)
  parts.push(styledPrompt)

  // 2. Add camera info (if not auto)
  if (camera !== 'auto' && cameraConfig.prompt) {
    parts.push(cameraConfig.prompt)
    // Add 1-2 camera characteristics based on intensity
    const cameraChars = cameraConfig.characteristics.slice(0, Math.min(2, intensity - 1))
    if (cameraChars.length > 0) {
      parts.push(...cameraChars)
    }
  }

  // 3. Add lens info (if not auto)
  if (lens !== 'auto' && lensConfig.prompt) {
    parts.push(lensConfig.prompt)
    // Add aperture if available and intensity is high enough
    if (lensConfig.aperture && intensity >= 3) {
      parts.push(`${lensConfig.aperture} aperture`)
    }
    // Add lens characteristics based on intensity
    const lensChars = lensConfig.characteristics.slice(0, Math.min(2, intensity - 1))
    if (lensChars.length > 0) {
      parts.push(...lensChars)
    }
  }

  // 4. Add film stock (if not none)
  if (filmStock !== 'none' && filmConfig.prompt) {
    parts.push(filmConfig.prompt)
    parts.push(filmConfig.colorProfile)
    // Add film characteristics based on intensity
    const filmChars = filmConfig.characteristics.slice(0, Math.min(2, intensity - 2))
    if (filmChars.length > 0) {
      parts.push(...filmChars)
    }
  }

  // 5. Add style modifiers
  const selectedModifiers = style.modifiers.slice(0, 2 + Math.floor(intensity / 2))
  parts.push(...selectedModifiers)

  // 6. Add lighting description
  if (intensity >= 3) {
    parts.push(style.lighting)
  }

  // 7. Add mood from style
  if (intensity >= 4) {
    parts.push(style.mood)
  }

  // 8. Add intensity adjectives
  const intensityAdj = intensityConfig.adjectives.slice(0, 2).join(' and ')
  if (intensityConfig.strength) {
    parts.push(`${intensityConfig.strength} ${intensityAdj} elements`)
  }

  // 9. Add coherence style
  if (coherence !== 3) {
    parts.push(coherenceConfig.style)
  }

  // 10. Add mood-based enhancements if available
  if (mood) {
    const moodEnhancements = getMoodEnhancements(mood)
    parts.push(...moodEnhancements.slice(0, 3))
  }

  // 11. Add quality boosters
  const numBoosters = Math.min(qualityBoosters.length, 2 + intensity)
  parts.push(...qualityBoosters.slice(0, numBoosters))

  // Combine all parts
  const positivePrompt = parts.join(', ')

  return {
    positive: positivePrompt,
    negative: negativePrompt,
    model: actualModel,
  }
}

// ============================================================================
// Export Available Options (for UI)
// ============================================================================

export const AVAILABLE_CAMERAS = Object.entries(CAMERA_CONFIGS)
  .filter(([key]) => key !== 'auto')
  .map(([id, config]) => ({ id: id as CameraStyle, name: config.name }))

export const AVAILABLE_LENSES = Object.entries(LENS_CONFIGS)
  .filter(([key]) => key !== 'auto')
  .map(([id, config]) => ({ id: id as LensStyle, name: config.name, focalLength: config.focalLength }))

export const AVAILABLE_FILM_STOCKS = Object.entries(FILM_CONFIGS)
  .filter(([key]) => key !== 'none')
  .map(([id, config]) => ({ id: id as FilmStock, name: config.name }))

export const AVAILABLE_STYLES = Object.entries(STYLE_PACKS)
  .map(([id, config]) => ({ id, name: id.charAt(0).toUpperCase() + id.slice(1) }))

// ============================================================================
// Smart Randomization - Style-based camera/lens/film selection
// ============================================================================

interface StylePreset {
  cameras: CameraStyle[]
  lenses: LensStyle[]
  films: FilmStock[]
}

const STYLE_PRESETS: Record<string, StylePreset> = {
  default: {
    cameras: ['dslr', 'mirrorless'],
    lenses: ['standard', 'portrait', 'wide'],
    films: ['none', 'kodak-portra-400'],
  },
  cinematic: {
    cameras: ['cinema', 'medium-format', 'film-35mm'],
    lenses: ['anamorphic', 'standard', 'wide', 'telephoto'],
    films: ['kodak-vision3-500t', 'cinestill-800t', 'none'],
  },
  artistic: {
    cameras: ['medium-format', 'film-120', 'vintage'],
    lenses: ['standard', 'portrait', 'vintage-lens', 'soft-focus'],
    films: ['kodak-portra-400', 'fuji-pro-400h', 'ilford-hp5'],
  },
  photorealistic: {
    cameras: ['dslr', 'mirrorless', 'medium-format'],
    lenses: ['portrait', 'standard', 'telephoto', 'macro'],
    films: ['none', 'kodak-portra-400', 'kodak-ektar-100'],
  },
  abstract: {
    cameras: ['mirrorless', 'smartphone', 'vintage'],
    lenses: ['fisheye', 'wide', 'tilt-shift', 'macro'],
    films: ['fuji-velvia-50', 'lomography-800', 'none'],
  },
  spiderverse: {
    cameras: ['cinema', 'mirrorless'],
    lenses: ['wide', 'ultra-wide', 'fisheye'],
    films: ['none'],
  },
  cyberpunk: {
    cameras: ['cinema', 'mirrorless', 'smartphone'],
    lenses: ['anamorphic', 'wide', 'ultra-wide'],
    films: ['cinestill-800t', 'kodak-vision3-500t', 'none'],
  },
  retro: {
    cameras: ['vintage', 'film-35mm', 'polaroid', 'disposable'],
    lenses: ['standard', 'vintage-lens', 'wide'],
    films: ['kodak-gold-200', 'kodak-ultramax-400', 'fuji-superia-400'],
  },
  fantasy: {
    cameras: ['medium-format', 'cinema', 'film-120'],
    lenses: ['portrait', 'soft-focus', 'telephoto'],
    films: ['kodak-portra-400', 'fuji-pro-400h', 'none'],
  },
  minimalist: {
    cameras: ['mirrorless', 'medium-format', 'smartphone'],
    lenses: ['standard', 'wide', 'portrait'],
    films: ['none', 'ilford-hp5', 'kodak-portra-400'],
  },
  noir: {
    cameras: ['film-35mm', 'vintage', 'cinema'],
    lenses: ['standard', 'wide', 'portrait'],
    films: ['ilford-hp5', 'ilford-delta-3200'],
  },
  anime: {
    cameras: ['mirrorless', 'cinema'],
    lenses: ['wide', 'standard', 'ultra-wide'],
    films: ['none'],
  },
  vaporwave: {
    cameras: ['vintage', 'polaroid', 'smartphone'],
    lenses: ['wide', 'standard', 'fisheye'],
    films: ['lomography-800', 'cinestill-800t', 'none'],
  },
  horror: {
    cameras: ['film-35mm', 'vintage', 'cinema'],
    lenses: ['wide', 'ultra-wide', 'fisheye'],
    films: ['ilford-delta-3200', 'cinestill-800t', 'kodak-vision3-500t'],
  },
  dreamy: {
    cameras: ['medium-format', 'film-120', 'vintage'],
    lenses: ['soft-focus', 'portrait', 'vintage-lens'],
    films: ['kodak-portra-400', 'fuji-pro-400h', 'kodak-portra-800'],
  },
}

/**
 * Get random element from array
 */
function randomChoice<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

/**
 * Get smart camera/lens/film selection based on style
 */
export function getSmartCameraSettings(stylePack: string): {
  camera: CameraStyle
  lens: LensStyle
  filmStock: FilmStock
} {
  const preset = STYLE_PRESETS[stylePack] || STYLE_PRESETS.default

  return {
    camera: randomChoice(preset.cameras),
    lens: randomChoice(preset.lenses),
    filmStock: randomChoice(preset.films),
  }
}

/**
 * Get curated combinations for a style (for UI display)
 */
export function getStyleCameraOptions(stylePack: string): StylePreset {
  return STYLE_PRESETS[stylePack] || STYLE_PRESETS.default
}

// ============================================================================
// Music-to-Visual Prompt Generator
// ============================================================================

export interface MusicAnalysis {
  tags: Array<{ name: string; score: number }>
  valence: number
  arousal: number
  tempo: number
}

/**
 * Generate a visual prompt from music analysis
 */
export function generatePromptFromMusic(
  analysis: MusicAnalysis,
  stylePack: string = 'cinematic',
  customTheme?: string
): string {
  const prompts: string[] = []

  // Base scene from mood
  if (analysis.valence > 0.6 && analysis.arousal > 0.6) {
    prompts.push('vibrant celebration scene', 'joyful crowd', 'colorful festival')
  } else if (analysis.valence > 0.6 && analysis.arousal < 0.4) {
    prompts.push('peaceful sunset landscape', 'serene nature scene', 'tranquil water reflection')
  } else if (analysis.valence < 0.4 && analysis.arousal > 0.6) {
    prompts.push('intense dramatic scene', 'stormy atmosphere', 'powerful emotion')
  } else if (analysis.valence < 0.4 && analysis.arousal < 0.4) {
    prompts.push('melancholic scene', 'quiet contemplation', 'misty morning')
  } else {
    prompts.push('cinematic landscape', 'atmospheric scene')
  }

  // Add elements based on top tags
  const topTags = analysis.tags
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map(t => t.name.toLowerCase())

  // Map common music tags to visual elements
  const tagToVisual: Record<string, string[]> = {
    'electronic': ['neon lights', 'digital patterns', 'futuristic elements'],
    'rock': ['electric energy', 'dramatic lighting', 'powerful imagery'],
    'pop': ['bright colors', 'modern urban setting', 'stylish atmosphere'],
    'jazz': ['smoky club atmosphere', 'warm amber lighting', 'sophisticated setting'],
    'classical': ['elegant architecture', 'soft golden light', 'timeless beauty'],
    'hip-hop': ['urban landscape', 'street art', 'dynamic movement'],
    'ambient': ['ethereal atmosphere', 'flowing abstract shapes', 'dreamlike quality'],
    'folk': ['natural landscapes', 'rustic elements', 'warm earth tones'],
    'metal': ['dark dramatic lighting', 'intense imagery', 'powerful contrast'],
    'indie': ['artistic composition', 'unique perspective', 'creative framing'],
  }

  for (const tag of topTags) {
    const visuals = tagToVisual[tag]
    if (visuals) {
      prompts.push(visuals[Math.floor(Math.random() * visuals.length)])
    }
  }

  // Add tempo-based motion
  if (analysis.tempo > 140) {
    prompts.push('dynamic motion blur', 'high energy movement')
  } else if (analysis.tempo > 100) {
    prompts.push('rhythmic flow', 'gentle motion')
  } else {
    prompts.push('still moment', 'frozen in time')
  }

  // Add custom theme if provided
  if (customTheme) {
    prompts.unshift(customTheme)
  }

  return prompts.join(', ')
}

// ============================================================================
// Prompt Variation Generator
// ============================================================================

/**
 * Generate variations of a prompt for a sequence of images
 */
export function generatePromptVariations(
  basePrompt: string,
  count: number,
  variationStrength: number = 0.3
): string[] {
  const variations: string[] = [basePrompt]

  const variationElements = [
    // Time of day
    ['at dawn', 'at sunrise', 'in morning light', 'at golden hour', 'at sunset', 'at dusk', 'at night', 'under moonlight'],
    // Weather/atmosphere
    ['on a clear day', 'with light clouds', 'in misty fog', 'with dramatic clouds', 'during light rain', 'with rainbow'],
    // Camera angles
    ['wide shot', 'close-up view', 'aerial view', 'low angle shot', 'dutch angle', 'bird eye view'],
    // Color emphasis
    ['with warm tones', 'with cool tones', 'with vibrant colors', 'with muted palette', 'with high contrast'],
  ]

  for (let i = 1; i < count; i++) {
    const numVariations = Math.ceil(variationStrength * variationElements.length)
    const selectedVariations: string[] = []

    // Randomly select variation elements
    const shuffled = [...variationElements].sort(() => Math.random() - 0.5)
    for (let j = 0; j < numVariations; j++) {
      const category = shuffled[j]
      const element = category[Math.floor(Math.random() * category.length)]
      selectedVariations.push(element)
    }

    variations.push(`${basePrompt}, ${selectedVariations.join(', ')}`)
  }

  return variations
}
