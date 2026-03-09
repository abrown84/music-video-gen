import { NextRequest, NextResponse } from 'next/server'

const COMFYUI_URL = process.env.COMFYUI_URL || 'http://localhost:8188'

// POST: Submit a new prompt to the queue
export async function POST(request: NextRequest) {
  try {
    const { workflow, clientId } = await request.json()

    if (!workflow) {
      return NextResponse.json(
        { success: false, error: 'Workflow is required' },
        { status: 400 }
      )
    }

    // Submit prompt to ComfyUI
    const response = await fetch(`${COMFYUI_URL}/prompt`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        prompt: workflow,
        client_id: clientId || 'music-video-gen',
      }),
    })

    if (!response.ok) {
      const errorText = await response.text()
      return NextResponse.json(
        { success: false, error: `ComfyUI error: ${errorText}` },
        { status: response.status }
      )
    }

    const data = await response.json()

    return NextResponse.json({
      success: true,
      promptId: data.prompt_id,
      number: data.number,
    })

  } catch (error) {
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}

// GET: Check prompt status / get history
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const promptId = searchParams.get('promptId')

    if (promptId) {
      // Get specific prompt history
      const response = await fetch(`${COMFYUI_URL}/history/${promptId}`, {
        method: 'GET',
        signal: AbortSignal.timeout(10000),
      })

      if (!response.ok) {
        return NextResponse.json({
          success: false,
          status: 'unknown',
          error: `Failed to get history: ${response.status}`,
        })
      }

      const history = await response.json()
      const promptHistory = history[promptId]

      if (!promptHistory) {
        // Check if it's still in queue
        const queueResponse = await fetch(`${COMFYUI_URL}/queue`, {
          method: 'GET',
        })

        if (queueResponse.ok) {
          const queueData = await queueResponse.json()
          const isRunning = queueData.queue_running?.some(
            (item: any) => item[1] === promptId
          )
          const isPending = queueData.queue_pending?.some(
            (item: any) => item[1] === promptId
          )

          if (isRunning) {
            return NextResponse.json({
              success: true,
              status: 'running',
              promptId,
            })
          }

          if (isPending) {
            return NextResponse.json({
              success: true,
              status: 'pending',
              promptId,
              position: queueData.queue_pending.findIndex(
                (item: any) => item[1] === promptId
              ),
            })
          }
        }

        return NextResponse.json({
          success: true,
          status: 'pending',
          promptId,
        })
      }

      // Prompt completed - extract outputs
      const outputs = promptHistory.outputs || {}
      const images: { filename: string; subfolder: string; type: string }[] = []

      // Find all image outputs
      for (const nodeId in outputs) {
        const nodeOutput = outputs[nodeId]
        if (nodeOutput.images) {
          images.push(...nodeOutput.images)
        }
      }

      return NextResponse.json({
        success: true,
        status: 'completed',
        promptId,
        images,
        outputs,
      })

    } else {
      // Get queue status
      const response = await fetch(`${COMFYUI_URL}/queue`, {
        method: 'GET',
        signal: AbortSignal.timeout(5000),
      })

      if (!response.ok) {
        return NextResponse.json(
          { success: false, error: 'Failed to get queue status' },
          { status: 500 }
        )
      }

      const queueData = await response.json()

      return NextResponse.json({
        success: true,
        queue: {
          running: queueData.queue_running?.length || 0,
          pending: queueData.queue_pending?.length || 0,
          runningItems: queueData.queue_running?.map((item: any) => item[1]) || [],
          pendingItems: queueData.queue_pending?.map((item: any) => item[1]) || [],
        },
      })
    }

  } catch (error) {
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}

// DELETE: Cancel a prompt or clear queue
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const promptId = searchParams.get('promptId')
    const clearAll = searchParams.get('clearAll') === 'true'

    if (clearAll) {
      // Clear the entire queue
      await fetch(`${COMFYUI_URL}/queue`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clear: true }),
      })

      return NextResponse.json({ success: true, message: 'Queue cleared' })
    }

    if (promptId) {
      // Cancel specific prompt
      await fetch(`${COMFYUI_URL}/queue`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ delete: [promptId] }),
      })

      return NextResponse.json({ success: true, message: `Cancelled prompt ${promptId}` })
    }

    return NextResponse.json(
      { success: false, error: 'Provide promptId or clearAll=true' },
      { status: 400 }
    )

  } catch (error) {
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}
