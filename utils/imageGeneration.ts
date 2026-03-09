import { GeneratedImage, MoodTag } from '@/stores/audioStore'
import { CameraStyle, LensStyle, FilmStock, MoodContext } from '@/utils/promptEnhancer'

// Configuration for image generation
const IMAGE_GENERATION_CONFIG = {
  timeout: 120000, // 2 minutes for ComfyUI
  maxRetries: 2,
}

// Provider type
export type ImageProvider = 'auto' | 'comfyui' | 'dalle'

// Camera settings type for passing to API
export interface CameraSettings {
  camera?: CameraStyle
  lens?: LensStyle
  filmStock?: FilmStock
  mood?: MoodContext
}

// Style pack templates (used for display purposes - actual enhancement happens server-side)
export const STYLE_PACKS = [
  { id: 'default', name: 'Default', description: 'Balanced cinematic style' },
  { id: 'cinematic', name: 'Cinematic', description: 'Film noir aesthetic' },
  { id: 'artistic', name: 'Artistic', description: 'Painterly technique' },
  { id: 'photorealistic', name: 'Photorealistic', description: 'Ultra-detailed photography' },
  { id: 'abstract', name: 'Abstract', description: 'Modern geometric art' },
  { id: 'spiderverse', name: 'Spider-Verse', description: 'Comic book style' },
  { id: 'cyberpunk', name: 'Cyberpunk', description: 'Neon futuristic' },
  { id: 'retro', name: 'Retro', description: '80s vintage aesthetic' },
  { id: 'fantasy', name: 'Fantasy', description: 'Magical ethereal' },
  { id: 'minimalist', name: 'Minimalist', description: 'Clean simple shapes' },
] as const

// Aspect ratio options
export const ASPECT_RATIOS = [
  { id: '1:1', name: 'Square (1:1)', width: 1024, height: 1024 },
  { id: '16:9', name: 'Landscape (16:9)', width: 1344, height: 768 },
  { id: '9:16', name: 'Portrait (9:16)', width: 768, height: 1344 },
  { id: '4:5', name: 'Social (4:5)', width: 896, height: 1120 },
] as const

/**
 * Generate an image using the API route (ComfyUI or DALL-E)
 */
export async function generateImage(
  prompt: string,
  aspectRatio: string,
  seed: number | null = null,
  stylePack: string = 'default',
  intensity: number = 3,
  coherence: number = 3,
  provider: ImageProvider = 'auto',
  cameraSettings?: CameraSettings
): Promise<GeneratedImage> {
  try {
    // Validate parameters
    const validation = validateGenerationParams(prompt, aspectRatio)
    if (!validation.valid) {
      throw new Error(`Invalid parameters: ${validation.errors.join(', ')}`)
    }

    console.log('Generating image:', {
      prompt: prompt.substring(0, 50) + '...',
      aspectRatio,
      stylePack,
      intensity,
      coherence,
      provider,
      camera: cameraSettings?.camera || 'auto',
      lens: cameraSettings?.lens || 'auto',
      filmStock: cameraSettings?.filmStock || 'none',
    })

    // Call the API route
    const response = await fetch('/api/generate-image', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        prompt,
        aspectRatio,
        seed,
        stylePack,
        intensity,
        coherence,
        provider,
        mood: cameraSettings?.mood,
        camera: cameraSettings?.camera || 'auto',
        lens: cameraSettings?.lens || 'auto',
        filmStock: cameraSettings?.filmStock || 'none',
      }),
      signal: AbortSignal.timeout(IMAGE_GENERATION_CONFIG.timeout),
    })

    const data = await response.json()

    if (!response.ok || !data.success) {
      throw new Error(data.error || `Generation failed: ${response.statusText}`)
    }

    // Create generated image object
    const generatedImage: GeneratedImage = {
      id: data.image.id,
      url: data.image.url,
      prompt: data.image.prompt,
      moodTags: [], // Will be populated from the store
      aspectRatio,
      seed: data.image.seed,
      timestamp: new Date(data.image.timestamp),
    }

    console.log(`Image generated successfully using ${data.provider}`)
    return generatedImage

  } catch (error) {
    console.error('Image generation failed:', error)

    // Fall back to mock image for development/demo
    console.warn('Falling back to mock generation')
    return generateMockImage(prompt, aspectRatio, seed)
  }
}

/**
 * Check the status of image generation services
 */
export async function checkImageGenerationStatus(): Promise<{
  available: boolean
  estimatedTime: number
  queueLength: number
  apiStatus: string
  provider: string
}> {
  try {
    // Check ComfyUI first
    const comfyResponse = await fetch('/api/comfyui/status', {
      method: 'GET',
      signal: AbortSignal.timeout(5000),
    })

    if (comfyResponse.ok) {
      const comfyData = await comfyResponse.json()

      if (comfyData.available) {
        return {
          available: true,
          estimatedTime: 30, // ComfyUI typically takes 20-60 seconds
          queueLength: comfyData.queue?.pending || 0,
          apiStatus: `ComfyUI online - ${comfyData.queue?.running || 0} running, ${comfyData.queue?.pending || 0} pending`,
          provider: 'comfyui',
        }
      }
    }

    // If ComfyUI is not available, assume DALL-E might be configured
    return {
      available: true,
      estimatedTime: 10,
      queueLength: 0,
      apiStatus: 'DALL-E ready (ComfyUI offline)',
      provider: 'dalle',
    }

  } catch (error) {
    return {
      available: false,
      estimatedTime: 0,
      queueLength: 0,
      apiStatus: `Connection error: ${error instanceof Error ? error.message : 'Unknown error'}`,
      provider: 'none',
    }
  }
}

/**
 * Generate multiple images for storyboard
 */
export async function generateStoryboard(
  prompts: string[],
  aspectRatio: string,
  baseSeed: number | null = null,
  stylePack: string = 'default',
  intensity: number = 3,
  coherence: number = 3,
  provider: ImageProvider = 'auto',
  cameraSettings?: CameraSettings
): Promise<GeneratedImage[]> {
  const baseSeedValue = baseSeed || Math.floor(Math.random() * 1000000)
  const images: GeneratedImage[] = []

  // Generate images sequentially to avoid overwhelming the API
  for (let i = 0; i < prompts.length; i++) {
    try {
      const seed = baseSeedValue + i
      const image = await generateImage(
        prompts[i],
        aspectRatio,
        seed,
        stylePack,
        intensity,
        coherence,
        provider,
        cameraSettings
      )
      images.push(image)

      // Add delay between requests
      if (i < prompts.length - 1) {
        await new Promise(resolve => setTimeout(resolve, 500))
      }
    } catch (error) {
      console.error(`Failed to generate image ${i}:`, error)
      // Add a placeholder for failed images
      images.push(generateMockImage(prompts[i], aspectRatio, baseSeedValue + i))
    }
  }

  return images
}

/**
 * Generate slideshow frames with visual consistency
 */
export async function generateSlideshowFrame(
  prompt: string,
  aspectRatio: string,
  previousSeed: number | null = null,
  stylePack: string = 'default',
  intensity: number = 3,
  coherence: number = 3,
  provider: ImageProvider = 'auto',
  cameraSettings?: CameraSettings
): Promise<GeneratedImage> {
  // For slideshow, use related seed for some consistency
  const seed = previousSeed
    ? previousSeed + Math.floor(Math.random() * 100)
    : Math.floor(Math.random() * 1000000)

  return generateImage(prompt, aspectRatio, seed, stylePack, intensity, coherence, provider, cameraSettings)
}

/**
 * Batch generation with progress tracking
 */
export async function generateBatch(
  prompts: string[],
  aspectRatio: string,
  stylePack: string = 'default',
  intensity: number = 3,
  coherence: number = 3,
  provider: ImageProvider = 'auto',
  onProgress?: (completed: number, total: number, currentImage?: GeneratedImage) => void,
  cameraSettings?: CameraSettings
): Promise<GeneratedImage[]> {
  const images: GeneratedImage[] = []

  for (let i = 0; i < prompts.length; i++) {
    try {
      const image = await generateImage(
        prompts[i],
        aspectRatio,
        null,
        stylePack,
        intensity,
        coherence,
        provider,
        cameraSettings
      )
      images.push(image)

      if (onProgress) {
        onProgress(i + 1, prompts.length, image)
      }

      // Add delay between requests
      if (i < prompts.length - 1) {
        await new Promise(resolve => setTimeout(resolve, 500))
      }
    } catch (error) {
      console.error(`Failed to generate image ${i + 1}:`, error)
    }
  }

  return images
}

/**
 * Generate a mock image for development/fallback
 */
function generateMockImage(
  prompt: string,
  aspectRatio: string,
  seed: number | null = null
): GeneratedImage {
  const finalSeed = seed || Math.floor(Math.random() * 1000000)
  const dimensions = getImageDimensions(aspectRatio)

  return {
    id: `mock_${Date.now()}_${finalSeed}`,
    url: `https://picsum.photos/${dimensions.width}/${dimensions.height}?random=${finalSeed}`,
    prompt,
    moodTags: [],
    aspectRatio,
    seed: finalSeed,
    timestamp: new Date(),
  }
}

/**
 * Validate generation parameters
 */
export function validateGenerationParams(prompt: string, aspectRatio: string): {
  valid: boolean
  errors: string[]
} {
  const errors: string[] = []

  if (!prompt || prompt.trim().length < 10) {
    errors.push('Prompt must be at least 10 characters long')
  }

  if (!['1:1', '9:16', '16:9', '4:5'].includes(aspectRatio)) {
    errors.push('Invalid aspect ratio')
  }

  return {
    valid: errors.length === 0,
    errors,
  }
}

/**
 * Get image dimensions for aspect ratio
 */
export function getImageDimensions(aspectRatio: string): { width: number; height: number } {
  const ratio = ASPECT_RATIOS.find(r => r.id === aspectRatio)
  if (ratio) {
    return { width: ratio.width, height: ratio.height }
  }
  return { width: 1024, height: 1024 }
}

/**
 * Get DALL-E 3 compatible dimensions
 */
export function getDalle3Dimensions(aspectRatio: string): {
  width: number
  height: number
  size: string
} {
  switch (aspectRatio) {
    case '1:1':
      return { width: 1024, height: 1024, size: '1024x1024' }
    case '9:16':
      return { width: 1024, height: 1792, size: '1024x1792' }
    case '16:9':
      return { width: 1792, height: 1024, size: '1792x1024' }
    case '4:5':
      return { width: 1024, height: 1280, size: '1024x1024' }
    default:
      return { width: 1024, height: 1024, size: '1024x1024' }
  }
}

/**
 * Download a generated image
 */
export function downloadImage(image: GeneratedImage): void {
  try {
    const link = document.createElement('a')
    link.href = image.url
    link.download = `music-video-gen-${image.id}.png`
    link.target = '_blank'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  } catch (error) {
    console.error('Download failed:', error)
    window.open(image.url, '_blank')
  }
}

/**
 * Clean up blob URLs to prevent memory leaks
 */
export function cleanupImageUrl(imageUrl: string): void {
  if (imageUrl.startsWith('blob:')) {
    URL.revokeObjectURL(imageUrl)
  }
}
