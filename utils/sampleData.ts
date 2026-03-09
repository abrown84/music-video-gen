import { GeneratedImage, MoodTag } from '@/stores/audioStore'

// Sample mood tags for testing
const sampleMoodTags: MoodTag[] = [
  { name: 'energetic', score: 0.85, confidence: 0.9 },
  { name: 'uplifting', score: 0.72, confidence: 0.8 },
  { name: 'dynamic', score: 0.68, confidence: 0.75 },
  { name: 'bright', score: 0.61, confidence: 0.7 },
  { name: 'melancholic', score: 0.78, confidence: 0.85 },
  { name: 'calm', score: 0.82, confidence: 0.88 },
  { name: 'dreamy', score: 0.75, confidence: 0.8 },
  { name: 'mysterious', score: 0.69, confidence: 0.75 },
  { name: 'epic', score: 0.88, confidence: 0.92 },
  { name: 'romantic', score: 0.71, confidence: 0.78 }
]

// Sample generated images for testing
export const sampleGeneratedImages: GeneratedImage[] = [
  {
    id: 'sample-1',
    url: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=400&h=400&fit=crop',
    prompt: 'Create a stunning, high-quality image that captures: energetic, dynamic mood, vibrant colors, urban landscape, cinematic lighting, professional composition, balanced composition, professional quality, award-winning photography',
    moodTags: [sampleMoodTags[0], sampleMoodTags[2], sampleMoodTags[3]],
    aspectRatio: '1:1',
    seed: 12345,
    timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000) // 1 day ago
  },
  {
    id: 'sample-2',
    url: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=400&h=400&fit=crop',
    prompt: 'Create a cinematic masterpiece with: melancholic, calm mood, muted colors, forest scene, dramatic lighting, film noir aesthetic, professional cinematography, film grain, dramatic shadows, cinematic color grading, professional film look',
    moodTags: [sampleMoodTags[4], sampleMoodTags[5], sampleMoodTags[6]],
    aspectRatio: '16:9',
    seed: 23456,
    timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000) // 2 days ago
  },
  {
    id: 'sample-3',
    url: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=400&h=400&fit=crop',
    prompt: 'Create an artistic interpretation featuring: epic, uplifting mood, golden colors, mountain peaks, artistic style, painterly technique, creative vision, artistic interpretation, creative vision, expressive style, gallery-worthy art',
    moodTags: [sampleMoodTags[8], sampleMoodTags[1], sampleMoodTags[3]],
    aspectRatio: '9:16',
    seed: 34567,
    timestamp: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000) // 3 days ago
  },
  {
    id: 'sample-4',
    url: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=400&h=400&fit=crop',
    prompt: 'Create a cyberpunk aesthetic image with: mysterious, dynamic mood, neon colors, futuristic city, neon lighting, futuristic elements, digital art style, high-tech atmosphere, digital glitch effects, holographic elements, futuristic cityscape, neon color schemes, sci-fi atmosphere',
    moodTags: [sampleMoodTags[7], sampleMoodTags[2], sampleMoodTags[3]],
    aspectRatio: '4:5',
    seed: 45678,
    timestamp: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000) // 4 days ago
  },
  {
    id: 'sample-5',
    url: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=400&h=400&fit=crop',
    prompt: 'Create a fantasy art piece featuring: romantic, dreamy mood, pastel colors, enchanted garden, magical elements, ethereal lighting, fantasy art style, mystical atmosphere, magical particle effects, ethereal glow, mystical symbols, fantasy landscape, otherworldly atmosphere',
    moodTags: [sampleMoodTags[9], sampleMoodTags[6], sampleMoodTags[5]],
    aspectRatio: '1:1',
    seed: 56789,
    timestamp: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000) // 5 days ago
  },
  {
    id: 'sample-6',
    url: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=400&h=400&fit=crop',
    prompt: 'Create a minimalist composition with: calm, mysterious mood, monochrome colors, geometric shapes, clean lines, simple shapes, negative space, modern minimalism, clean geometric shapes, limited color palette, sophisticated simplicity, modern design principles, elegant composition',
    moodTags: [sampleMoodTags[5], sampleMoodTags[7], sampleMoodTags[2]],
    aspectRatio: '16:9',
    seed: 67890,
    timestamp: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000) // 6 days ago
  }
]

// Function to add sample data to the store
export function addSampleDataToStore(addGeneratedImage: (image: GeneratedImage) => void) {
  sampleGeneratedImages.forEach(image => {
    addGeneratedImage(image)
  })
}
