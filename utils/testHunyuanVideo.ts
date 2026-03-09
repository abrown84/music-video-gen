/**
 * Test script for Hunyuan Video generation (T2V and I2V)
 * Run with: npx tsx utils/testHunyuanVideo.ts
 */

const COMFYUI_URL = 'http://localhost:8188'

// Test prompt matching the sunset images
const TEST_PROMPT = 'cinematic ocean sunset scene, golden light reflecting on calm water, dramatic clouds, peaceful atmosphere, high quality video'

function buildHunyuanT2VWorkflow(prompt: string, seed: number, numFrames: number = 25) {
  return {
    "1": {
      "class_type": "UnetLoaderGGUF",
      "inputs": {
        "unet_name": "hunyuan-video-t2v-720p-Q4_K_M.gguf"
      }
    },
    "2": {
      "class_type": "CLIPLoader",
      "inputs": {
        "clip_name": "t5xxl_fp8_e4m3fn.safetensors",
        "type": "sd3"  // Hunyuan uses sd3 type for T5
      }
    },
    "3": {
      "class_type": "VAELoader",
      "inputs": {
        "vae_name": "hunyuan_video_vae_bf16.safetensors"
      }
    },
    "4": {
      "class_type": "CLIPTextEncode",
      "inputs": {
        "clip": ["2", 0],
        "text": prompt
      }
    },
    "5": {
      "class_type": "CLIPTextEncode",
      "inputs": {
        "clip": ["2", 0],
        "text": "low quality, blurry, distorted, watermark"
      }
    },
    "6": {
      "class_type": "EmptyHunyuanLatentVideo",
      "inputs": {
        "width": 848,
        "height": 480,
        "length": numFrames,
        "batch_size": 1
      }
    },
    "7": {
      "class_type": "KSampler",
      "inputs": {
        "model": ["1", 0],
        "positive": ["4", 0],
        "negative": ["5", 0],
        "latent_image": ["6", 0],
        "seed": seed,
        "steps": 30,
        "cfg": 6.0,
        "sampler_name": "euler",
        "scheduler": "normal",
        "denoise": 1.0
      }
    },
    "8": {
      "class_type": "VAEDecode",
      "inputs": {
        "samples": ["7", 0],
        "vae": ["3", 0]
      }
    },
    "9": {
      "class_type": "VHS_VideoCombine",
      "inputs": {
        "images": ["8", 0],
        "frame_rate": 24,
        "loop_count": 0,
        "filename_prefix": "MusicVideoGen_Hunyuan_test",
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
  console.log('=== Hunyuan Video Test (T2V) ===\n')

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

  // Build and submit workflow
  console.log('2. Submitting Hunyuan Video workflow...')
  console.log(`   Prompt: "${TEST_PROMPT.substring(0, 50)}..."`)
  console.log('   Resolution: 848x480, 25 frames\n')

  const seed = Math.floor(Math.random() * 2147483647)
  const workflow = buildHunyuanT2VWorkflow(TEST_PROMPT, seed, 25)

  const submitResponse = await fetch(`${COMFYUI_URL}/prompt`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      prompt: workflow,
      client_id: 'hunyuan-video-test',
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
  console.log('3. Waiting for video generation...')
  console.log('   (Hunyuan at Q4 should take 2-5 minutes)\n')

  const startTime = Date.now()
  const maxTime = 10 * 60 * 1000 // 10 minutes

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
