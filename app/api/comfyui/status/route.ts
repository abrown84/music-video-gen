import { NextResponse } from 'next/server'

const COMFYUI_URL = process.env.COMFYUI_URL || 'http://localhost:8188'

export async function GET() {
  try {
    // Check ComfyUI system stats endpoint
    const response = await fetch(`${COMFYUI_URL}/system_stats`, {
      method: 'GET',
      signal: AbortSignal.timeout(5000),
    })

    if (!response.ok) {
      return NextResponse.json({
        available: false,
        status: 'error',
        message: `ComfyUI returned status ${response.status}`,
        url: COMFYUI_URL,
      })
    }

    const stats = await response.json()

    // Also check the queue status
    const queueResponse = await fetch(`${COMFYUI_URL}/queue`, {
      method: 'GET',
      signal: AbortSignal.timeout(5000),
    })

    let queueInfo = { running: 0, pending: 0 }
    if (queueResponse.ok) {
      const queueData = await queueResponse.json()
      queueInfo = {
        running: queueData.queue_running?.length || 0,
        pending: queueData.queue_pending?.length || 0,
      }
    }

    return NextResponse.json({
      available: true,
      status: 'online',
      url: COMFYUI_URL,
      system: {
        devices: stats.devices || [],
        vram: stats.devices?.[0]?.vram_total || 0,
        vramFree: stats.devices?.[0]?.vram_free || 0,
      },
      queue: queueInfo,
    })

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error'

    return NextResponse.json({
      available: false,
      status: 'offline',
      message: errorMessage.includes('ECONNREFUSED')
        ? 'ComfyUI is not running. Start it with run_nvidia_gpu.bat'
        : errorMessage,
      url: COMFYUI_URL,
    })
  }
}
