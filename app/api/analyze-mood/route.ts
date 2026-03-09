import { NextRequest, NextResponse } from 'next/server'

interface SpectralFeatures {
  tempo: number
  tempoConfidence: number
  energy: number
  brightness: number
  dynamics: number
  complexity: number
  duration: number
  fileName: string
}

interface MoodAnalysis {
  tags: { name: string; score: number; confidence: number }[]
  valence: number
  arousal: number
  description: string
  visualPrompt: string
}

const OLLAMA_URL = 'http://localhost:11434/api/generate'
const MODEL = 'qwen2.5:7b' // Fast and capable

export async function POST(request: NextRequest) {
  try {
    const features: SpectralFeatures = await request.json()

    // Build a prompt for the LLM to analyze the audio characteristics
    const prompt = buildAnalysisPrompt(features)

    // Call Ollama
    const response = await fetch(OLLAMA_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: MODEL,
        prompt,
        stream: false,
        options: {
          temperature: 0.7,
          num_predict: 500,
        },
      }),
    })

    if (!response.ok) {
      throw new Error(`Ollama error: ${response.statusText}`)
    }

    const data = await response.json()
    const analysis = parseAnalysisResponse(data.response, features)

    return NextResponse.json({ success: true, analysis })
  } catch (error) {
    console.error('Mood analysis error:', error)

    // Return fallback analysis if Ollama fails
    return NextResponse.json({
      success: true,
      analysis: getFallbackAnalysis(),
      fallback: true,
    })
  }
}

function buildAnalysisPrompt(features: SpectralFeatures): string {
  const tempoDesc = features.tempo > 140 ? 'very fast' :
                    features.tempo > 120 ? 'upbeat' :
                    features.tempo > 90 ? 'moderate' :
                    features.tempo > 70 ? 'slow' : 'very slow'

  const energyDesc = features.energy > 0.7 ? 'high energy' :
                     features.energy > 0.4 ? 'moderate energy' : 'low energy'

  const brightnessDesc = features.brightness > 0.6 ? 'bright and shimmering' :
                         features.brightness > 0.4 ? 'balanced' : 'dark and deep'

  const dynamicsDesc = features.dynamics > 0.6 ? 'highly dynamic with big changes' :
                       features.dynamics > 0.3 ? 'moderately dynamic' : 'steady and consistent'

  return `You are a music mood analyst. Analyze this audio based on its acoustic features and provide a mood analysis.

AUDIO CHARACTERISTICS:
- Tempo: ${features.tempo} BPM (${tempoDesc})
- Energy Level: ${(features.energy * 100).toFixed(0)}% (${energyDesc})
- Brightness: ${(features.brightness * 100).toFixed(0)}% (${brightnessDesc})
- Dynamics: ${(features.dynamics * 100).toFixed(0)}% (${dynamicsDesc})
- Complexity: ${(features.complexity * 100).toFixed(0)}%
- Duration: ${features.duration.toFixed(1)} seconds
- File: ${features.fileName}

Respond in this EXACT JSON format (no other text):
{
  "moods": ["mood1", "mood2", "mood3", "mood4", "mood5"],
  "valence": 0.0-1.0,
  "arousal": 0.0-1.0,
  "description": "A 1-2 sentence evocative description of how this music feels",
  "visualPrompt": "A detailed visual scene prompt (30-50 words) for AI image generation that captures the mood - describe a landscape, lighting, colors, and atmosphere"
}

Choose moods from: uplifting, melancholic, energetic, calm, dark, romantic, epic, nostalgic, tense, dreamy, triumphant, bittersweet, eerie, playful, gritty, contemplative, hopeful, somber, euphoric, mysterious, ethereal, haunting, anthemic, intimate, fierce

valence = emotional positivity (0=negative, 1=positive)
arousal = energy/intensity (0=calm, 1=intense)

Respond ONLY with the JSON, no explanation.`
}

function parseAnalysisResponse(response: string, features: SpectralFeatures): MoodAnalysis {
  try {
    // Try to extract JSON from the response
    const jsonMatch = response.match(/\{[\s\S]*\}/)
    if (!jsonMatch) {
      throw new Error('No JSON found in response')
    }

    const parsed = JSON.parse(jsonMatch[0])

    // Validate and normalize the response
    const moods = Array.isArray(parsed.moods) ? parsed.moods.slice(0, 5) : ['calm', 'contemplative']
    const valence = typeof parsed.valence === 'number' ? Math.min(1, Math.max(0, parsed.valence)) : 0.5
    const arousal = typeof parsed.arousal === 'number' ? Math.min(1, Math.max(0, parsed.arousal)) : 0.5

    // Convert moods to tags with scores
    const tags = moods.map((mood: string, index: number) => ({
      name: mood.toLowerCase().trim(),
      score: 0.9 - (index * 0.1), // Descending scores
      confidence: 0.8,
    }))

    return {
      tags,
      valence,
      arousal,
      description: parsed.description || 'An evocative musical piece',
      visualPrompt: parsed.visualPrompt || generateFallbackPrompt(tags, features),
    }
  } catch (error) {
    console.error('Failed to parse Ollama response:', error, response)
    return getFallbackAnalysis()
  }
}

function generateFallbackPrompt(
  tags: { name: string }[],
  features: SpectralFeatures
): string {
  const primaryMood = tags[0]?.name || 'contemplative'
  const brightness = features.brightness > 0.5 ? 'golden sunlight' : 'moody shadows'
  const energy = features.energy > 0.5 ? 'dynamic clouds' : 'still waters'

  return `A ${primaryMood} landscape scene with ${brightness}, ${energy}, cinematic atmosphere, nature photography, high detail`
}

function getFallbackAnalysis(): MoodAnalysis {
  return {
    tags: [
      { name: 'contemplative', score: 0.8, confidence: 0.6 },
      { name: 'atmospheric', score: 0.7, confidence: 0.5 },
      { name: 'dreamy', score: 0.6, confidence: 0.5 },
    ],
    valence: 0.5,
    arousal: 0.5,
    description: 'An atmospheric musical piece with contemplative undertones',
    visualPrompt: 'A serene landscape at twilight, soft clouds drifting over distant mountains, golden hour lighting, cinematic atmosphere, nature photography',
  }
}
