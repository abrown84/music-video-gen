import { NextRequest, NextResponse } from 'next/server'
import {
  checkComfyUIHealth,
  generateWithComfyUI,
  detectAvailableModelTypes,
  ModelType,
} from '@/utils/comfyuiClient'
import { enhancePrompt, MoodContext, CameraStyle, LensStyle, FilmStock } from '@/utils/promptEnhancer'

// Aspect ratio to dimensions mapping
const ASPECT_RATIO_DIMENSIONS: Record<string, { width: number; height: number }> = {
  '1:1': { width: 1024, height: 1024 },
  '16:9': { width: 1344, height: 768 },
  '9:16': { width: 768, height: 1344 },
  '4:5': { width: 896, height: 1120 },
}

// DALL-E 3 specific sizes (limited options)
const DALLE3_SIZES: Record<string, string> = {
  '1:1': '1024x1024',
  '16:9': '1792x1024',
  '9:16': '1024x1792',
  '4:5': '1024x1024', // Closest available
}

interface GenerateImageRequest {
  prompt: string
  aspectRatio: string
  seed?: number
  stylePack: string
  intensity: number
  coherence: number
  provider?: 'comfyui' | 'dalle' | 'auto'
  model?: ModelType // ComfyUI model selection
  mood?: MoodContext // Audio mood context
  camera?: CameraStyle // Camera type
  lens?: LensStyle // Lens type
  filmStock?: FilmStock // Film emulation
}

export async function POST(request: NextRequest) {
  try {
    const body: GenerateImageRequest = await request.json()
    const {
      prompt,
      aspectRatio = '1:1',
      seed,
      stylePack = 'default',
      intensity = 3,
      coherence = 3,
      provider = 'auto',
      model = 'auto',
      mood,
      camera = 'auto',
      lens = 'auto',
      filmStock = 'none',
    } = body

    // Validate input
    if (!prompt || prompt.trim().length < 10) {
      return NextResponse.json(
        { success: false, error: 'Prompt must be at least 10 characters' },
        { status: 400 }
      )
    }

    if (!ASPECT_RATIO_DIMENSIONS[aspectRatio]) {
      return NextResponse.json(
        { success: false, error: 'Invalid aspect ratio' },
        { status: 400 }
      )
    }

    // Enhance the prompt using the advanced prompt enhancer
    const enhanced = enhancePrompt({
      basePrompt: prompt,
      stylePack,
      intensity,
      coherence,
      model,
      mood,
      includeNegative: true,
      camera,
      lens,
      filmStock,
    })

    console.log('Enhanced prompt:', enhanced.positive.substring(0, 100) + '...')
    const dimensions = ASPECT_RATIO_DIMENSIONS[aspectRatio]
    const finalSeed = seed ?? Math.floor(Math.random() * 2147483647)

    // Determine which provider to use
    let useComfyUI = provider === 'comfyui'

    if (provider === 'auto') {
      // Try ComfyUI first if available
      useComfyUI = await checkComfyUIHealth()
    }

    if (useComfyUI) {
      // Generate with ComfyUI
      try {
        const result = await generateWithComfyUI(
          enhanced.positive,
          dimensions.width,
          dimensions.height,
          finalSeed,
          model
        )

        return NextResponse.json({
          success: true,
          image: {
            id: `comfyui_${Date.now()}_${result.seed}`,
            url: result.imageUrl,
            prompt: enhanced.positive,
            seed: result.seed,
            timestamp: new Date().toISOString(),
          },
          provider: 'comfyui',
          model: result.model,
        })
      } catch (comfyError) {
        console.error('ComfyUI generation failed:', comfyError)

        // Fall back to DALL-E if auto mode
        if (provider === 'auto') {
          console.log('Falling back to DALL-E...')
        } else {
          return NextResponse.json(
            { success: false, error: `ComfyUI error: ${comfyError instanceof Error ? comfyError.message : 'Unknown error'}` },
            { status: 500 }
          )
        }
      }
    }

    // Generate with DALL-E
    const openaiApiKey = process.env.OPENAI_API_KEY

    if (!openaiApiKey) {
      return NextResponse.json(
        { success: false, error: 'No image generation service available. Configure OPENAI_API_KEY or start ComfyUI.' },
        { status: 503 }
      )
    }

    const dalleResponse = await fetch('https://api.openai.com/v1/images/generations', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openaiApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'dall-e-3',
        prompt: enhanced.positive,
        n: 1,
        size: DALLE3_SIZES[aspectRatio],
        quality: 'standard',
        style: 'vivid',
        response_format: 'url',
      }),
    })

    if (!dalleResponse.ok) {
      const errorData = await dalleResponse.json().catch(() => ({}))
      return NextResponse.json(
        { success: false, error: `DALL-E error: ${errorData.error?.message || dalleResponse.statusText}` },
        { status: dalleResponse.status }
      )
    }

    const dalleData = await dalleResponse.json()
    const imageUrl = dalleData.data[0]?.url

    if (!imageUrl) {
      return NextResponse.json(
        { success: false, error: 'No image URL returned from DALL-E' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      image: {
        id: `dalle3_${Date.now()}_${finalSeed}`,
        url: imageUrl,
        prompt: enhanced.positive,
        seed: finalSeed,
        timestamp: new Date().toISOString(),
      },
      provider: 'dalle',
    })

  } catch (error) {
    console.error('Image generation error:', error)
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}

// GET: Check available models and status
export async function GET() {
  try {
    const isHealthy = await checkComfyUIHealth()

    if (!isHealthy) {
      return NextResponse.json({
        available: false,
        provider: 'none',
        models: [],
        message: 'ComfyUI is not running',
      })
    }

    const availableModels = await detectAvailableModelTypes()

    return NextResponse.json({
      available: true,
      provider: 'comfyui',
      models: availableModels,
      recommended: availableModels[0] || null,
    })
  } catch (error) {
    return NextResponse.json({
      available: false,
      provider: 'none',
      models: [],
      error: error instanceof Error ? error.message : 'Unknown error',
    })
  }
}

