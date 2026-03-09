/**
 * Test script for Hunyuan Video Image-to-Video generation
 * Run with: npx tsx utils/testHunyuanI2V.ts
 */

const COMFYUI_URL = 'http://localhost:8188'

// Test image URL - use an existing generated image
const TEST_IMAGE_URL = 'http://localhost:8188/view?filename=MusicVideoGen_00009_.png&subfolder=&type=output'
const TEST_PROMPT = 'smooth cinematic camera movement, ocean waves gently moving, sun rays through clouds, peaceful sunset atmosphere, high quality video'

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

function buildHunyuanI2VWorkflow(imageName: string, prompt: string, seed: number, numFrames: number = 25) {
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
        "positive": ["7", 0],  // I2V conditioning output
        "negative": ["4", 0],  // Use same prompt for negative (will be ignored)
        "latent_image": ["7", 1],  // I2V latent output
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
        "filename_prefix": "MusicVideoGen_Hunyuan_I2V_test",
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
  console.log('=== Hunyuan Video I2V Test ===\n')

  // Check ComfyUI health
  console.log('1. Checking ComfyUI...')
  try {
    const healthResponse = await fetch(`${COMFYUI_URL}/system_stats`)
    if (!healthResponse.ok) throw new Error('ComfyUI not responding')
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
  const uploadResult = await uploadImage(imageBuffer, `hunyuan_i2v_test_${Date.now()}.png`)
  console.log(`   Uploaded as: ${uploadResult.name}\n`)

  // Build and submit workflow
  console.log('4. Submitting Hunyuan I2V workflow...')
  const seed = Math.floor(Math.random() * 2147483647)
  const workflow = buildHunyuanI2VWorkflow(uploadResult.name, TEST_PROMPT, seed, 25)

  const submitResponse = await fetch(`${COMFYUI_URL}/prompt`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      prompt: workflow,
      client_id: 'hunyuan-i2v-test',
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
  console.log('   (I2V may take 5-10 minutes)\n')

  const startTime = Date.now()
  const maxTime = 15 * 60 * 1000 // 15 minutes

  while (Date.now() - startTime < maxTime) {
    const historyResponse = await fetch(`${COMFYUI_URL}/history/${promptId}`)
    if (historyResponse.ok) {
      const history = await historyResponse.json()
      const promptHistory = history[promptId]

      if (promptHistory) {
        // Check for errors
        if (promptHistory.status?.status_str === 'error') {
          const errorMsg = promptHistory.status?.messages?.find((m: unknown[]) => m[0] === 'execution_error')
          if (errorMsg) {
            console.error('\n=== ERROR ===')
            console.error('Node:', errorMsg[1].node_type)
            console.error('Message:', errorMsg[1].exception_message)
            process.exit(1)
          }
        }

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
