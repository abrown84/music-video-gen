import { GeneratedImage, MoodTag } from '@/stores/audioStore'

// Test utility to verify timestamp persistence works correctly
export function testTimestampPersistence() {
  // Create a test image with a Date object
  const testImage: GeneratedImage = {
    id: 'test-1',
    url: 'https://example.com/test.jpg',
    prompt: 'Test prompt',
    moodTags: [
      { name: 'test', score: 0.5, confidence: 0.8 }
    ],
    aspectRatio: '1:1',
    seed: 12345,
    timestamp: new Date('2025-01-15T10:30:00Z')
  }

  console.log('Original timestamp:', testImage.timestamp)
  console.log('Original timestamp type:', typeof testImage.timestamp)
  console.log('Original timestamp instanceof Date:', testImage.timestamp instanceof Date)

  // Simulate serialization (what happens when saving to localStorage)
  const serialized = JSON.stringify({
    ...testImage,
    timestamp: testImage.timestamp.toISOString()
  })

  console.log('Serialized timestamp:', serialized)

  // Simulate deserialization (what happens when loading from localStorage)
  const parsed = JSON.parse(serialized)
  const restoredImage: GeneratedImage = {
    ...parsed,
    timestamp: new Date(parsed.timestamp)
  }

  console.log('Restored timestamp:', restoredImage.timestamp)
  console.log('Restored timestamp type:', typeof restoredImage.timestamp)
  console.log('Restored timestamp instanceof Date:', restoredImage.timestamp instanceof Date)
  console.log('Can call getTime():', typeof restoredImage.timestamp.getTime === 'function')

  return {
    original: testImage,
    serialized,
    restored: restoredImage,
    success: restoredImage.timestamp instanceof Date && typeof restoredImage.timestamp.getTime === 'function'
  }
}
