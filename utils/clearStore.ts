export function clearAudioStore() {
  try {
    // Clear the corrupted store data
    localStorage.removeItem('audio-store')
    console.log('Audio store data cleared successfully')
  } catch (error) {
    console.error('Error clearing audio store:', error)
  }
}

