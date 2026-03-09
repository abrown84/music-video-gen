/**
 * ComfyUI Client for Music Video Gen
 * Based on the ComfyUI skill patterns
 * Supports: Z-IMAGE, Flux 2 Klein, SDXL, Hunyuan Video I2V
 */

const COMFYUI_URL = process.env.COMFYUI_URL || 'http://localhost:8188'
const POLL_INTERVAL = 1000 // 1 second
const MAX_POLL_TIME = 300000 // 5 minutes timeout
const VIDEO_POLL_TIME = 600000 // 10 minutes timeout for video generation

// ============================================================================
// Model Types and Configuration
// ============================================================================

export type ModelType = 'z-image' | 'z-image-turbo' | 'klein' | 'sdxl' | 'auto'

interface ModelConfig {
  name: string
  steps: number
  available: boolean
}

const MODEL_CONFIGS: Record<Exclude<ModelType, 'auto'>, ModelConfig> = {
  'z-image': { name: 'Z-IMAGE', steps: 30, available: false },
  'z-image-turbo': { name: 'Z-IMAGE Turbo', steps: 8, available: false },
  'klein': { name: 'Flux 2 Klein', steps: 50, available: false },
  'sdxl': { name: 'SDXL', steps: 25, available: false },
}

// Model priority order (best quality first)
const MODEL_PRIORITY: Exclude<ModelType, 'auto'>[] = [
  'z-image',
  'z-image-turbo',
  'klein',
  'sdxl',
]

// ============================================================================
// Workflow Builders
// ============================================================================

/**
 * Z-IMAGE workflow (S3-DiT architecture)
 * Requires: z_image_bf16.safetensors, qwen_3_4b.safetensors, ae.safetensors
 * Uses: ModelSamplingAuraFlow wrapper, res_multistep sampler
 */
function buildZImageWorkflow(
  prompt: string,
  width: number,
  height: number,
  seed: number,
  turbo: boolean = false
): object {
  const modelFile = turbo ? 'z_image_turbo_bf16.safetensors' : 'z_image_bf16.safetensors'
  const steps = turbo ? 8 : 30

  return {
    // Load UNet
    "1": {
      "class_type": "UNETLoader",
      "inputs": {
        "unet_name": modelFile,
        "weight_dtype": "default"
      }
    },
    // ModelSamplingAuraFlow wrapper (REQUIRED for Z-IMAGE)
    "2": {
      "class_type": "ModelSamplingAuraFlow",
      "inputs": {
        "model": ["1", 0],
        "shift": 3
      }
    },
    // CLIP Loader (Qwen for Z-IMAGE, type=lumina2)
    "3": {
      "class_type": "CLIPLoader",
      "inputs": {
        "clip_name": "qwen_3_4b.safetensors",
        "type": "lumina2"
      }
    },
    // VAE Loader
    "4": {
      "class_type": "VAELoader",
      "inputs": {
        "vae_name": "ae.safetensors"
      }
    },
    // CLIP Text Encode
    "5": {
      "class_type": "CLIPTextEncode",
      "inputs": {
        "text": prompt,
        "clip": ["3", 0]
      }
    },
    // Empty SD3 Latent Image (Z-IMAGE uses SD3 latents)
    "6": {
      "class_type": "EmptySD3LatentImage",
      "inputs": {
        "width": width,
        "height": height,
        "batch_size": 1
      }
    },
    // KSampler with res_multistep
    "7": {
      "class_type": "KSampler",
      "inputs": {
        "seed": seed,
        "steps": steps,
        "cfg": 4,
        "sampler_name": "res_multistep",
        "scheduler": "simple",
        "denoise": 1,
        "model": ["2", 0],
        "positive": ["5", 0],
        "negative": ["5", 0],
        "latent_image": ["6", 0]
      }
    },
    // VAE Decode
    "8": {
      "class_type": "VAEDecode",
      "inputs": {
        "samples": ["7", 0],
        "vae": ["4", 0]
      }
    },
    // Save Image
    "9": {
      "class_type": "SaveImage",
      "inputs": {
        "filename_prefix": "MusicVideoGen",
        "images": ["8", 0]
      }
    }
  }
}

/**
 * Z-IMAGE GGUF workflow (low VRAM variant)
 * Uses GGUF loaders for reduced memory usage
 */
function buildZImageGGUFWorkflow(
  prompt: string,
  width: number,
  height: number,
  seed: number,
  turbo: boolean = false
): object {
  const modelFile = turbo ? 'z_image_turbo-Q8_0.gguf' : 'z_image-Q8_0.gguf'
  const steps = turbo ? 8 : 30

  return {
    // Load UNet GGUF
    "1": {
      "class_type": "UnetLoaderGGUF",
      "inputs": {
        "unet_name": modelFile
      }
    },
    // ModelSamplingAuraFlow wrapper (REQUIRED)
    "2": {
      "class_type": "ModelSamplingAuraFlow",
      "inputs": {
        "model": ["1", 0],
        "shift": 3
      }
    },
    // CLIP Loader GGUF (Qwen)
    "3": {
      "class_type": "CLIPLoaderGGUF",
      "inputs": {
        "clip_name": "Qwen3-4B-UD-Q6_K_XL.gguf",
        "type": "lumina2"
      }
    },
    // VAE Loader
    "4": {
      "class_type": "VAELoader",
      "inputs": {
        "vae_name": "ae.safetensors"
      }
    },
    // CLIP Text Encode
    "5": {
      "class_type": "CLIPTextEncode",
      "inputs": {
        "text": prompt,
        "clip": ["3", 0]
      }
    },
    // Empty SD3 Latent Image
    "6": {
      "class_type": "EmptySD3LatentImage",
      "inputs": {
        "width": width,
        "height": height,
        "batch_size": 1
      }
    },
    // KSampler
    "7": {
      "class_type": "KSampler",
      "inputs": {
        "seed": seed,
        "steps": steps,
        "cfg": 4,
        "sampler_name": "res_multistep",
        "scheduler": "simple",
        "denoise": 1,
        "model": ["2", 0],
        "positive": ["5", 0],
        "negative": ["5", 0],
        "latent_image": ["6", 0]
      }
    },
    // VAE Decode
    "8": {
      "class_type": "VAEDecode",
      "inputs": {
        "samples": ["7", 0],
        "vae": ["4", 0]
      }
    },
    // Save Image
    "9": {
      "class_type": "SaveImage",
      "inputs": {
        "filename_prefix": "MusicVideoGen",
        "images": ["8", 0]
      }
    }
  }
}

/**
 * Flux 2 Klein workflow (GGUF)
 * Uses: Qwen encoder (flux2 type), Flux2Scheduler, SamplerCustomAdvanced
 */
function buildFluxKleinWorkflow(
  prompt: string,
  width: number,
  height: number,
  seed: number
): object {
  return {
    // UNet Loader (GGUF)
    "1": {
      "class_type": "UnetLoaderGGUF",
      "inputs": {
        "unet_name": "flux-2-klein-4b-Q8_0.gguf"
      }
    },
    // CLIP Loader (Qwen for Flux 2)
    "2": {
      "class_type": "CLIPLoader",
      "inputs": {
        "clip_name": "qwen_3_4b.safetensors",
        "type": "flux2"
      }
    },
    // VAE Loader (Flux 2 VAE)
    "3": {
      "class_type": "VAELoader",
      "inputs": {
        "vae_name": "flux2-vae.safetensors"
      }
    },
    // CLIP Text Encode
    "4": {
      "class_type": "CLIPTextEncode",
      "inputs": {
        "text": prompt,
        "clip": ["2", 0]
      }
    },
    // Empty Flux 2 Latent Image
    "5": {
      "class_type": "EmptyFlux2LatentImage",
      "inputs": {
        "width": width,
        "height": height,
        "batch_size": 1
      }
    },
    // KSampler Select
    "6": {
      "class_type": "KSamplerSelect",
      "inputs": {
        "sampler_name": "euler"
      }
    },
    // Flux 2 Scheduler
    "7": {
      "class_type": "Flux2Scheduler",
      "inputs": {
        "steps": 50,
        "width": width,
        "height": height
      }
    },
    // Random Noise
    "8": {
      "class_type": "RandomNoise",
      "inputs": {
        "noise_seed": seed
      }
    },
    // Basic Guider
    "9": {
      "class_type": "BasicGuider",
      "inputs": {
        "model": ["1", 0],
        "conditioning": ["4", 0]
      }
    },
    // Sampler Custom Advanced
    "10": {
      "class_type": "SamplerCustomAdvanced",
      "inputs": {
        "noise": ["8", 0],
        "guider": ["9", 0],
        "sampler": ["6", 0],
        "sigmas": ["7", 0],
        "latent_image": ["5", 0]
      }
    },
    // VAE Decode
    "11": {
      "class_type": "VAEDecode",
      "inputs": {
        "samples": ["10", 0],
        "vae": ["3", 0]
      }
    },
    // Save Image
    "12": {
      "class_type": "SaveImage",
      "inputs": {
        "filename_prefix": "MusicVideoGen",
        "images": ["11", 0]
      }
    }
  }
}

/**
 * SDXL workflow (checkpoint with VAE)
 * Simplest and most compatible option
 */
function buildSDXLWorkflow(
  prompt: string,
  width: number,
  height: number,
  seed: number
): object {
  return {
    // Load Checkpoint (includes VAE)
    "1": {
      "class_type": "CheckpointLoaderSimple",
      "inputs": {
        "ckpt_name": "sd_xl_base_1.0_0.9vae.safetensors"
      }
    },
    // CLIP Text Encode (Positive)
    "2": {
      "class_type": "CLIPTextEncode",
      "inputs": {
        "text": prompt,
        "clip": ["1", 1]
      }
    },
    // CLIP Text Encode (Negative)
    "3": {
      "class_type": "CLIPTextEncode",
      "inputs": {
        "text": "blurry, bad quality, distorted, ugly, deformed, low resolution",
        "clip": ["1", 1]
      }
    },
    // Empty Latent Image
    "4": {
      "class_type": "EmptyLatentImage",
      "inputs": {
        "width": width,
        "height": height,
        "batch_size": 1
      }
    },
    // KSampler
    "5": {
      "class_type": "KSampler",
      "inputs": {
        "seed": seed,
        "steps": 25,
        "cfg": 7,
        "sampler_name": "euler_ancestral",
        "scheduler": "normal",
        "denoise": 1,
        "model": ["1", 0],
        "positive": ["2", 0],
        "negative": ["3", 0],
        "latent_image": ["4", 0]
      }
    },
    // VAE Decode
    "6": {
      "class_type": "VAEDecode",
      "inputs": {
        "samples": ["5", 0],
        "vae": ["1", 2]
      }
    },
    // Save Image
    "7": {
      "class_type": "SaveImage",
      "inputs": {
        "filename_prefix": "MusicVideoGen",
        "images": ["6", 0]
      }
    }
  }
}

// ============================================================================
// API Functions
// ============================================================================

/**
 * Check if ComfyUI is available
 */
export async function checkComfyUIHealth(): Promise<boolean> {
  try {
    const response = await fetch(`${COMFYUI_URL}/system_stats`, {
      method: 'GET',
      signal: AbortSignal.timeout(5000),
    })
    return response.ok
  } catch {
    return false
  }
}

/**
 * Get ComfyUI system status
 */
export async function getComfyUIStatus(): Promise<{
  available: boolean
  version?: string
  vram?: { total: number; free: number }
  queue?: { running: number; pending: number }
}> {
  try {
    const [statsResponse, queueResponse] = await Promise.all([
      fetch(`${COMFYUI_URL}/system_stats`, { signal: AbortSignal.timeout(5000) }),
      fetch(`${COMFYUI_URL}/queue`, { signal: AbortSignal.timeout(5000) }),
    ])

    if (!statsResponse.ok) {
      return { available: false }
    }

    const stats = await statsResponse.json()
    const queue = queueResponse.ok ? await queueResponse.json() : null

    return {
      available: true,
      version: stats.system?.comfyui_version,
      vram: stats.system?.devices?.[0] ? {
        total: stats.system.devices[0].vram_total,
        free: stats.system.devices[0].vram_free,
      } : undefined,
      queue: queue ? {
        running: queue.queue_running?.length || 0,
        pending: queue.queue_pending?.length || 0,
      } : undefined,
    }
  } catch {
    return { available: false }
  }
}

/**
 * Get available models by checking object_info endpoints
 */
export async function getAvailableModels(): Promise<{
  unet: string[]
  gguf: string[]
  checkpoints: string[]
  clips: string[]
  vaes: string[]
}> {
  const result = {
    unet: [] as string[],
    gguf: [] as string[],
    checkpoints: [] as string[],
    clips: [] as string[],
    vaes: [] as string[],
  }

  try {
    // Check for GGUF models
    const ggufResponse = await fetch(`${COMFYUI_URL}/object_info/UnetLoaderGGUF`, {
      signal: AbortSignal.timeout(5000),
    })
    if (ggufResponse.ok) {
      const data = await ggufResponse.json()
      result.gguf = data.UnetLoaderGGUF?.input?.required?.unet_name?.[0] || []
      if (typeof result.gguf === 'string') result.gguf = [result.gguf]
    }

    // Check for UNet models (safetensors)
    const unetResponse = await fetch(`${COMFYUI_URL}/object_info/UNETLoader`, {
      signal: AbortSignal.timeout(5000),
    })
    if (unetResponse.ok) {
      const data = await unetResponse.json()
      result.unet = data.UNETLoader?.input?.required?.unet_name?.[0] || []
      if (typeof result.unet === 'string') result.unet = [result.unet]
    }

    // Check for checkpoints
    const ckptResponse = await fetch(`${COMFYUI_URL}/object_info/CheckpointLoaderSimple`, {
      signal: AbortSignal.timeout(5000),
    })
    if (ckptResponse.ok) {
      const data = await ckptResponse.json()
      result.checkpoints = data.CheckpointLoaderSimple?.input?.required?.ckpt_name?.[0] || []
      if (typeof result.checkpoints === 'string') result.checkpoints = [result.checkpoints]
    }

    // Check for CLIP models
    const clipResponse = await fetch(`${COMFYUI_URL}/object_info/CLIPLoader`, {
      signal: AbortSignal.timeout(5000),
    })
    if (clipResponse.ok) {
      const data = await clipResponse.json()
      result.clips = data.CLIPLoader?.input?.required?.clip_name?.[0] || []
      if (typeof result.clips === 'string') result.clips = [result.clips]
    }

    // Check for VAE models
    const vaeResponse = await fetch(`${COMFYUI_URL}/object_info/VAELoader`, {
      signal: AbortSignal.timeout(5000),
    })
    if (vaeResponse.ok) {
      const data = await vaeResponse.json()
      result.vaes = data.VAELoader?.input?.required?.vae_name?.[0] || []
      if (typeof result.vaes === 'string') result.vaes = [result.vaes]
    }
  } catch (error) {
    console.error('Error getting available models:', error)
  }

  return result
}

/**
 * Detect which models are available and usable
 */
export async function detectAvailableModelTypes(): Promise<Exclude<ModelType, 'auto'>[]> {
  const models = await getAvailableModels()
  const available: Exclude<ModelType, 'auto'>[] = []

  // Check for Z-IMAGE (needs UNet + Qwen + ae.safetensors)
  const hasZImage = models.unet.some(m => m.includes('z_image') && !m.includes('turbo'))
  const hasZImageTurbo = models.unet.some(m => m.includes('z_image_turbo'))
  const hasZImageGGUF = models.gguf.some(m => m.includes('z_image') && !m.includes('turbo'))
  const hasZImageTurboGGUF = models.gguf.some(m => m.includes('z_image_turbo'))
  const hasQwen = models.clips.some(m => m.includes('qwen'))
  const hasAE = models.vaes.includes('ae.safetensors')

  if ((hasZImage || hasZImageGGUF) && hasQwen && hasAE) {
    available.push('z-image')
  }
  if ((hasZImageTurbo || hasZImageTurboGGUF) && hasQwen && hasAE) {
    available.push('z-image-turbo')
  }

  // Check for Klein (needs GGUF + Qwen + flux2-vae)
  const hasKlein = models.gguf.some(m => m.includes('klein'))
  const hasFlux2VAE = models.vaes.includes('flux2-vae.safetensors')

  if (hasKlein && hasQwen && hasFlux2VAE) {
    available.push('klein')
  }

  // Check for SDXL (checkpoint with VAE)
  const hasSDXL = models.checkpoints.some(m => m.includes('sd_xl'))

  if (hasSDXL) {
    available.push('sdxl')
  }

  return available
}

/**
 * Select the best available model
 */
export async function selectBestModel(): Promise<Exclude<ModelType, 'auto'> | null> {
  const available = await detectAvailableModelTypes()

  for (const model of MODEL_PRIORITY) {
    if (available.includes(model)) {
      return model
    }
  }

  return null
}

/**
 * Submit a workflow to ComfyUI
 */
export async function submitPrompt(workflow: object): Promise<string> {
  const response = await fetch(`${COMFYUI_URL}/prompt`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      prompt: workflow,
      client_id: 'music-video-gen',
    }),
  })

  if (!response.ok) {
    const errorText = await response.text()
    throw new Error(`Failed to submit prompt: ${errorText}`)
  }

  const data = await response.json()
  return data.prompt_id
}

/**
 * Poll for prompt completion
 */
export async function pollResult(
  promptId: string,
  onProgress?: (step: number, totalSteps: number) => void
): Promise<{ images: Array<{ filename: string; subfolder: string; type: string }> }> {
  const startTime = Date.now()

  while (Date.now() - startTime < MAX_POLL_TIME) {
    // Check history for completion
    const historyResponse = await fetch(`${COMFYUI_URL}/history/${promptId}`)

    if (historyResponse.ok) {
      const history = await historyResponse.json()
      const promptHistory = history[promptId]

      if (promptHistory) {
        // Extract images from outputs
        const images: Array<{ filename: string; subfolder: string; type: string }> = []
        const outputs = promptHistory.outputs || {}

        for (const nodeId in outputs) {
          const nodeOutput = outputs[nodeId]
          if (nodeOutput.images) {
            images.push(...nodeOutput.images)
          }
        }

        if (images.length === 0) {
          throw new Error('No images generated')
        }

        return { images }
      }
    }

    // Check queue for progress
    if (onProgress) {
      try {
        const queueResponse = await fetch(`${COMFYUI_URL}/queue`)
        if (queueResponse.ok) {
          const queue = await queueResponse.json()
          const running = queue.queue_running?.find((item: unknown[]) => item[1] === promptId)
          if (running) {
            // Could extract step info here if available
          }
        }
      } catch {
        // Ignore progress errors
      }
    }

    await new Promise(resolve => setTimeout(resolve, POLL_INTERVAL))
  }

  throw new Error('Generation timed out')
}

/**
 * Get image URL from ComfyUI
 */
export function getImageUrl(
  filename: string,
  subfolder: string = '',
  type: string = 'output'
): string {
  const params = new URLSearchParams({ filename, subfolder, type })
  return `${COMFYUI_URL}/view?${params}`
}

/**
 * Get image as Buffer
 */
export async function getImage(
  filename: string,
  subfolder: string = '',
  type: string = 'output'
): Promise<Buffer> {
  const response = await fetch(getImageUrl(filename, subfolder, type))
  if (!response.ok) {
    throw new Error(`Failed to get image: ${response.statusText}`)
  }
  const arrayBuffer = await response.arrayBuffer()
  return Buffer.from(arrayBuffer)
}

/**
 * Get image as base64 data URL
 */
export async function getImageAsDataUrl(
  filename: string,
  subfolder: string = '',
  type: string = 'output'
): Promise<string> {
  const buffer = await getImage(filename, subfolder, type)
  const base64 = buffer.toString('base64')
  const mimeType = filename.endsWith('.png') ? 'image/png' : 'image/jpeg'
  return `data:${mimeType};base64,${base64}`
}

// ============================================================================
// Main Generation Function
// ============================================================================

export interface GenerationOptions {
  prompt: string
  width: number
  height: number
  seed?: number
  model?: ModelType
  onProgress?: (step: number, totalSteps: number) => void
}

export interface GenerationResult {
  imageUrl: string
  filename: string
  model: Exclude<ModelType, 'auto'>
  seed: number
}

/**
 * Generate an image with ComfyUI
 * Auto-selects the best available model if not specified
 */
export async function generateWithComfyUI(
  prompt: string,
  width: number,
  height: number,
  seed?: number,
  model: ModelType = 'auto'
): Promise<GenerationResult> {
  const finalSeed = seed ?? Math.floor(Math.random() * 2147483647)

  // Select model
  let selectedModel: Exclude<ModelType, 'auto'>

  if (model === 'auto') {
    const best = await selectBestModel()
    if (!best) {
      throw new Error('No compatible models available in ComfyUI')
    }
    selectedModel = best
    console.log(`Auto-selected model: ${MODEL_CONFIGS[selectedModel].name}`)
  } else {
    selectedModel = model
  }

  // Build workflow based on model
  let workflow: object

  switch (selectedModel) {
    case 'z-image':
      // Check if GGUF or safetensors is available
      const models = await getAvailableModels()
      const useGGUF = models.gguf.some(m => m.includes('z_image') && !m.includes('turbo'))
      workflow = useGGUF
        ? buildZImageGGUFWorkflow(prompt, width, height, finalSeed, false)
        : buildZImageWorkflow(prompt, width, height, finalSeed, false)
      break

    case 'z-image-turbo':
      const modelsTurbo = await getAvailableModels()
      const useGGUFTurbo = modelsTurbo.gguf.some(m => m.includes('z_image_turbo'))
      workflow = useGGUFTurbo
        ? buildZImageGGUFWorkflow(prompt, width, height, finalSeed, true)
        : buildZImageWorkflow(prompt, width, height, finalSeed, true)
      break

    case 'klein':
      workflow = buildFluxKleinWorkflow(prompt, width, height, finalSeed)
      break

    case 'sdxl':
      workflow = buildSDXLWorkflow(prompt, width, height, finalSeed)
      break

    default:
      throw new Error(`Unknown model: ${selectedModel}`)
  }

  console.log(`Generating with ${MODEL_CONFIGS[selectedModel].name} (${MODEL_CONFIGS[selectedModel].steps} steps)`)

  // Submit and wait for result
  const promptId = await submitPrompt(workflow)
  console.log(`Submitted prompt: ${promptId}`)

  const result = await pollResult(promptId)
  const firstImage = result.images[0]

  if (!firstImage) {
    throw new Error('No image generated')
  }

  return {
    imageUrl: getImageUrl(firstImage.filename, firstImage.subfolder, firstImage.type),
    filename: firstImage.filename,
    model: selectedModel,
    seed: finalSeed,
  }
}

// ============================================================================
// Video Generation (CogVideoX I2V)
// ============================================================================

/**
 * Upload an image to ComfyUI
 */
export async function uploadImage(
  imageBuffer: Buffer,
  filename: string
): Promise<{ name: string; subfolder: string; type: string }> {
  const formData = new FormData()
  // Convert Buffer to Blob using Uint8Array
  const blob = new Blob([Uint8Array.from(imageBuffer)], { type: 'image/png' })
  formData.append('image', blob, filename)
  formData.append('overwrite', 'true')

  const response = await fetch(`${COMFYUI_URL}/upload/image`, {
    method: 'POST',
    body: formData,
  })

  if (!response.ok) {
    throw new Error(`Failed to upload image: ${response.statusText}`)
  }

  const data = await response.json()
  return {
    name: data.name,
    subfolder: data.subfolder || '',
    type: 'input',
  }
}

/**
 * Build Hunyuan Video I2V workflow
 * Generates a video clip from an input image using Hunyuan Video
 */
export function buildHunyuanI2VWorkflow(
  imageName: string,
  prompt: string,
  numFrames: number = 72, // 3 seconds at 24fps
  seed: number = 0
): object {
  return {
    // Load GGUF model
    "1": {
      "class_type": "UnetLoaderGGUF",
      "inputs": {
        "unet_name": "hunyuan-video-t2v-720p-Q4_K_M.gguf"
      }
    },
    // Load CLIP
    "2": {
      "class_type": "CLIPLoader",
      "inputs": {
        "clip_name": "t5xxl_fp8_e4m3fn.safetensors",
        "type": "sd3"
      }
    },
    // Load VAE
    "3": {
      "class_type": "VAELoader",
      "inputs": {
        "vae_name": "hunyuan_video_vae_bf16.safetensors"
      }
    },
    // Positive conditioning
    "4": {
      "class_type": "CLIPTextEncode",
      "inputs": {
        "clip": ["2", 0],
        "text": prompt
      }
    },
    // Load input image
    "5": {
      "class_type": "LoadImage",
      "inputs": {
        "image": imageName
      }
    },
    // Scale image to Hunyuan dimensions (848x480)
    "6": {
      "class_type": "ImageScale",
      "inputs": {
        "image": ["5", 0],
        "upscale_method": "lanczos",
        "width": 848,
        "height": 480,
        "crop": "center"
      }
    },
    // Create I2V conditioning and latent
    "7": {
      "class_type": "HunyuanImageToVideo",
      "inputs": {
        "positive": ["4", 0],
        "vae": ["3", 0],
        "width": 848,
        "height": 480,
        "length": numFrames,
        "batch_size": 1,
        "guidance_type": "v1 (concat)",
        "start_image": ["6", 0]
      }
    },
    // Sample
    "8": {
      "class_type": "KSampler",
      "inputs": {
        "model": ["1", 0],
        "positive": ["7", 0],
        "negative": ["4", 0],
        "latent_image": ["7", 1],
        "seed": seed,
        "steps": 30,
        "cfg": 6.0,
        "sampler_name": "euler",
        "scheduler": "normal",
        "denoise": 1.0
      }
    },
    // Decode
    "9": {
      "class_type": "VAEDecode",
      "inputs": {
        "samples": ["8", 0],
        "vae": ["3", 0]
      }
    },
    // Combine to video
    "10": {
      "class_type": "VHS_VideoCombine",
      "inputs": {
        "images": ["9", 0],
        "frame_rate": 24,
        "loop_count": 0,
        "filename_prefix": "MusicVideoGen_clip",
        "format": "video/h264-mp4",
        "pix_fmt": "yuv420p",
        "crf": 19,
        "save_metadata": true,
        "pingpong": false,
        "save_output": true
      }
    }
  }
}

/**
 * Poll for video generation completion
 */
export async function pollVideoResult(
  promptId: string,
  onProgress?: (status: string) => void
): Promise<{ videos: Array<{ filename: string; subfolder: string; type: string; format: string }> }> {
  const startTime = Date.now()

  while (Date.now() - startTime < VIDEO_POLL_TIME) {
    // Check history for completion
    const historyResponse = await fetch(`${COMFYUI_URL}/history/${promptId}`)

    if (historyResponse.ok) {
      const history = await historyResponse.json()
      const promptHistory = history[promptId]

      if (promptHistory) {
        // Extract videos from outputs (VHS_VideoCombine outputs gifs/videos)
        const videos: Array<{ filename: string; subfolder: string; type: string; format: string }> = []
        const outputs = promptHistory.outputs || {}

        for (const nodeId in outputs) {
          const nodeOutput = outputs[nodeId]
          // VHS_VideoCombine outputs gifs array
          if (nodeOutput.gifs) {
            videos.push(...nodeOutput.gifs.map((g: { filename: string; subfolder: string; type: string; format: string }) => ({
              filename: g.filename,
              subfolder: g.subfolder || '',
              type: g.type || 'output',
              format: g.format || 'video/h264-mp4'
            })))
          }
        }

        if (videos.length === 0) {
          throw new Error('No video generated')
        }

        return { videos }
      }
    }

    // Check queue for progress
    if (onProgress) {
      try {
        const queueResponse = await fetch(`${COMFYUI_URL}/queue`)
        if (queueResponse.ok) {
          const queue = await queueResponse.json()
          const isRunning = queue.queue_running?.some((item: unknown[]) => item[1] === promptId)
          const isPending = queue.queue_pending?.some((item: unknown[]) => item[1] === promptId)

          if (isRunning) {
            onProgress('generating')
          } else if (isPending) {
            onProgress('queued')
          }
        }
      } catch {
        // Ignore progress errors
      }
    }

    await new Promise(resolve => setTimeout(resolve, POLL_INTERVAL * 2)) // Poll less frequently for video
  }

  throw new Error('Video generation timed out')
}

/**
 * Get video URL from ComfyUI
 */
export function getVideoUrl(
  filename: string,
  subfolder: string = '',
  type: string = 'output'
): string {
  const params = new URLSearchParams({ filename, subfolder, type })
  return `${COMFYUI_URL}/view?${params}`
}

/**
 * Generate a video clip from an image using Hunyuan Video I2V
 */
export async function generateVideoClip(
  imageUrl: string,
  prompt: string,
  options: {
    numFrames?: number
    seed?: number
    onProgress?: (status: string) => void
  } = {}
): Promise<{
  videoUrl: string
  filename: string
  seed: number
}> {
  const {
    numFrames = 72, // 3 seconds at 24fps
    seed = Math.floor(Math.random() * 2147483647),
    onProgress,
  } = options

  // Download the image
  onProgress?.('downloading image')
  const imageResponse = await fetch(imageUrl)
  if (!imageResponse.ok) {
    throw new Error(`Failed to download image: ${imageResponse.statusText}`)
  }
  const imageBuffer = Buffer.from(await imageResponse.arrayBuffer())

  // Upload to ComfyUI
  onProgress?.('uploading to ComfyUI')
  const uploadedImage = await uploadImage(imageBuffer, `i2v_input_${Date.now()}.png`)

  // Build and submit workflow
  onProgress?.('submitting workflow')
  const workflow = buildHunyuanI2VWorkflow(
    uploadedImage.name,
    prompt,
    numFrames,
    seed
  )

  const promptId = await submitPrompt(workflow)
  console.log(`Submitted Hunyuan I2V prompt: ${promptId}`)

  // Poll for result
  const result = await pollVideoResult(promptId, onProgress)
  const firstVideo = result.videos[0]

  if (!firstVideo) {
    throw new Error('No video generated')
  }

  return {
    videoUrl: getVideoUrl(firstVideo.filename, firstVideo.subfolder, firstVideo.type),
    filename: firstVideo.filename,
    seed,
  }
}

// ============================================================================
// Queue Management
// ============================================================================

/**
 * Cancel a running prompt
 */
export async function cancelPrompt(promptId: string): Promise<void> {
  await fetch(`${COMFYUI_URL}/queue`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ delete: [promptId] }),
  })
}

/**
 * Clear the entire queue
 */
export async function clearQueue(): Promise<void> {
  await fetch(`${COMFYUI_URL}/queue`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ clear: true }),
  })
}

/**
 * Interrupt current generation
 */
export async function interruptGeneration(): Promise<void> {
  await fetch(`${COMFYUI_URL}/interrupt`, {
    method: 'POST',
  })
}
