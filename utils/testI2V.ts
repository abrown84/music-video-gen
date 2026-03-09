/**
 * Test script for CogVideoX Image-to-Video generation
 * Run with: npx tsx utils/testI2V.ts
 */

const COMFYUI_URL = 'http://localhost:8188'

// Test image URL
const TEST_IMAGE_URL = 'http://localhost:8188/view?filename=MusicVideoGen_00009_.png&subfolder=&type=output'
const TEST_PROMPT = 'smooth cinematic camera movement, ocean waves gently moving, sun rays through clouds, peaceful sunset atmosphere'

async function uploadImage(imageBuffer: Buffer, filename: string) {
  const formData = new FormData()
  const blob = new Blob([new Uint8Array([...imageBuffer])], { type: 'image/png' })
  formData.append('image', blob, filename)
  formData.append('overwrite', 'true')

  const response = await fetch(`${COMFYUI_URL}/upload/image`, {
    method: 'POST',
    body: formData,
  })

  if (!response.ok) {
    throw new Error(`Failed to upload image: ${response.statusText}`)
  }

  return response.json()
}

function buildI2VWorkflow(imageName: string, prompt: string, seed: number) {
  return {
    "1": {
      "class_type": "DownloadAndLoadCogVideoModel",
      "inputs": {
        "model": "THUDM/CogVideoX-5b-I2V",
        "precision": "bf16",
        "fp8_transformer": "disabled",
        "compile": "disabled",
        "enable_sequential_cpu_offload": false
      }
    },
    "2": {
      "class_type": "CLIPLoader",
      "inputs": {
        "clip_name": "t5xxl_fp8_e4m3fn.safetensors",
        "type": "sd3"
      }
    },
    "3": {
      "class_type": "CogVideoTextEncode",
      "inputs": {
        "clip": ["2", 0],
        "prompt": prompt,
        "strength": 1,
        "force_offload": true
      }
    },
    "4": {
      "class_type": "CogVideoTextEncode",
      "inputs": {
        "clip": ["2", 0],
        "prompt": "low quality, blurry, watermark, text, distorted, glitchy, static",
        "strength": 1,
        "force_offload": true
      }
    },
    "5": {
      "class_type": "LoadImage",
      "inputs": {
        "image": imageName
      }
    },
    "6": {
      "class_type": "ImageScale",
      "inputs": {
        "image": ["5", 0],
        "upscale_method": "lanczos",
        "width": 720,
        "height": 480,
        "crop": "center"
      }
    },
    "7": {
      "class_type": "CogVideoImageEncode",
      "inputs": {
        "pipeline": ["1", 0],
        "image": ["6", 0],
        "enable_vae_tiling": true
      }
    },
    "8": {
      "class_type": "CogVideoSampler",
      "inputs": {
        "pipeline": ["1", 0],
        "positive": ["3", 0],
        "negative": ["4", 0],
        "image_cond_latents": ["7", 0],
        "height": 480,
        "width": 720,
        "num_frames": 25,
        "steps": 20,
        "cfg": 6,
        "seed": seed,
        "scheduler": "CogVideoXDPMScheduler",
        "denoise_strength": 1
      }
    },
    "9": {
      "class_type": "CogVideoDecode",
      "inputs": {
        "pipeline": ["8", 0],
        "samples": ["8", 1],
        "enable_vae_tiling": true,
        "tile_sample_min_height": 240,
        "tile_sample_min_width": 360,
        "tile_overlap_factor_height": 0.2,
        "tile_overlap_factor_width": 0.2,
        "auto_tile_size": true
      }
    },
    "10": {
      "class_type": "VHS_VideoCombine",
      "inputs": {
        "images": ["9", 0],
        "frame_rate": 8,
        "loop_count": 0,
        "filename_prefix": "MusicVideoGen_I2V_test",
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

async function main() {
  console.log('=== CogVideoX I2V Test ===\n')

  // Check ComfyUI health
  console.log('1. Checking ComfyUI...')
  try {
    const healthResponse = await fetch(`${COMFYUI_URL}/system_stats`)
    if (!healthResponse.ok) {
      throw new Error('ComfyUI not responding')
    }
    console.log('   ComfyUI is running!\n')
  } catch (e) {
    console.error('   ERROR: ComfyUI is not running at', COMFYUI_URL)
    process.exit(1)
  }

  // Download test image
  console.log('2. Downloading test image...')
  const imageResponse = await fetch(TEST_IMAGE_URL)
  if (!imageResponse.ok) {
    console.error('   ERROR: Failed to download image')
    process.exit(1)
  }
  const imageBuffer = Buffer.from(await imageResponse.arrayBuffer())
  console.log(`   Downloaded ${imageBuffer.length} bytes\n`)

  // Upload to ComfyUI
  console.log('3. Uploading to ComfyUI...')
  const uploadResult = await uploadImage(imageBuffer, `i2v_test_${Date.now()}.png`)
  console.log(`   Uploaded as: ${uploadResult.name}\n`)

  // Build and submit workflow
  console.log('4. Submitting I2V workflow...')
  const seed = Math.floor(Math.random() * 2147483647)
  const workflow = buildI2VWorkflow(uploadResult.name, TEST_PROMPT, seed)

  const submitResponse = await fetch(`${COMFYUI_URL}/prompt`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      prompt: workflow,
      client_id: 'i2v-test',
    }),
  })

  if (!submitResponse.ok) {
    const errorText = await submitResponse.text()
    console.error('   ERROR submitting workflow:', errorText)
    process.exit(1)
  }

  const submitData = await submitResponse.json()
  const promptId = submitData.prompt_id
  console.log(`   Prompt ID: ${promptId}`)
  console.log(`   Seed: ${seed}\n`)

  // Poll for completion
  console.log('5. Waiting for video generation...')
  console.log('   (This may take 2-5 minutes)\n')

  const startTime = Date.now()
  const maxTime = 10 * 60 * 1000 // 10 minutes

  while (Date.now() - startTime < maxTime) {
    // Check history
    const historyResponse = await fetch(`${COMFYUI_URL}/history/${promptId}`)
    if (historyResponse.ok) {
      const history = await historyResponse.json()
      const promptHistory = history[promptId]

      if (promptHistory) {
        // Extract video output
        const outputs = promptHistory.outputs || {}
        for (const nodeId in outputs) {
          const nodeOutput = outputs[nodeId]
          if (nodeOutput.gifs && nodeOutput.gifs.length > 0) {
            const video = nodeOutput.gifs[0]
            const elapsed = ((Date.now() - startTime) / 1000).toFixed(1)
            console.log(`\n=== SUCCESS! ===`)
            console.log(`Time: ${elapsed}s`)
            console.log(`Video: ${video.filename}`)
            console.log(`URL: ${COMFYUI_URL}/view?filename=${video.filename}&subfolder=${video.subfolder || ''}&type=${video.type || 'output'}`)
            process.exit(0)
          }
        }
      }
    }

    // Check queue status
    const queueResponse = await fetch(`${COMFYUI_URL}/queue`)
    if (queueResponse.ok) {
      const queue = await queueResponse.json()
      const isRunning = queue.queue_running?.some((item: unknown[]) => item[1] === promptId)
      const isPending = queue.queue_pending?.some((item: unknown[]) => item[1] === promptId)

      const elapsed = ((Date.now() - startTime) / 1000).toFixed(0)
      if (isRunning) {
        process.stdout.write(`\r   Status: Generating... (${elapsed}s)    `)
      } else if (isPending) {
        process.stdout.write(`\r   Status: Queued... (${elapsed}s)    `)
      }
    }

    await new Promise(resolve => setTimeout(resolve, 2000))
  }

  console.error('\n   ERROR: Timed out waiting for video generation')
  process.exit(1)
}

main().catch(console.error)
