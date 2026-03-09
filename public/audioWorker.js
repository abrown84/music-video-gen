// Web Worker for background audio analysis
// This runs in a separate thread to avoid blocking the UI

// Import the audio analysis functions
importScripts('https://cdn.jsdelivr.net/npm/essentia.js@0.1.3/dist/essentia.js');

// Handle messages from main thread
self.onmessage = async function(e) {
  const { audioFile, type } = e.data;
  
  try {
    let result;
    
    switch (type) {
      case 'analyze':
        result = await analyzeAudio(audioFile);
        break;
      case 'tempo':
        result = await detectTempo(audioFile);
        break;
      case 'mood':
        result = await analyzeMood(audioFile);
        break;
      default:
        throw new Error(`Unknown analysis type: ${type}`);
    }
    
    // Send result back to main thread
    self.postMessage({
      type: 'success',
      data: result
    });
    
  } catch (error) {
    // Send error back to main thread
    self.postMessage({
      type: 'error',
      error: error.message
    });
  }
};

// Fast audio analysis using Essentia.js (if available) or fallback methods
async function analyzeAudio(audioFile) {
  const startTime = performance.now();
  
  try {
    // Try to use Essentia.js for fast analysis
    if (typeof Essentia !== 'undefined') {
      return await analyzeWithEssentia(audioFile);
    } else {
      // Fallback to Web Audio API
      return await analyzeWithWebAudio(audioFile);
    }
  } finally {
    const endTime = performance.now();
    console.log(`Worker analysis completed in ${(endTime - startTime).toFixed(2)}ms`);
  }
}

// Use Essentia.js for fast analysis
async function analyzeWithEssentia(audioFile) {
  const arrayBuffer = await audioFile.arrayBuffer();
  const audioBuffer = await decodeAudioData(arrayBuffer);
  
  // Use Essentia.js algorithms
  const essentia = new Essentia(EssentiaWASM);
  
  // Analyze only first 10 seconds for speed
  const maxSamples = Math.min(audioBuffer.sampleRate * 10, audioBuffer.length);
  const audioData = audioBuffer.getChannelData(0).slice(0, maxSamples);
  
  // Detect tempo using Essentia's rhythm algorithms
  const rhythm = essentia.RhythmExtractor2013(audioData);
  const bpm = rhythm.bpm;
  const confidence = rhythm.confidence;
  
  // Analyze mood using spectral features
  const mood = await analyzeMoodFeatures(audioData, audioBuffer.sampleRate);
  
  return {
    tags: mood.tags,
    valence: mood.valence,
    arousal: mood.arousal,
    tempo: Math.round(bpm),
    tempoConfidence: confidence
  };
}

// Fallback analysis using Web Audio API
async function analyzeWithWebAudio(audioFile) {
  const arrayBuffer = await audioFile.arrayBuffer();
  const audioBuffer = await decodeAudioData(arrayBuffer);
  
  // Use only first 10 seconds
  const maxSamples = Math.min(audioBuffer.sampleRate * 10, audioBuffer.length);
  const audioData = audioBuffer.getChannelData(0).slice(0, maxSamples);
  
  // Fast tempo detection
  const tempo = detectTempoFast(audioData, audioBuffer.sampleRate);
  
  // Fast mood analysis
  const mood = analyzeMoodFast(audioData, audioBuffer.sampleRate);
  
  return {
    ...mood,
    tempo: tempo.bpm,
    tempoConfidence: tempo.confidence
  };
}

// Fast tempo detection
function detectTempoFast(audioData, sampleRate) {
  // Downsample for speed
  const downsampleFactor = 8;
  const downsampledData = new Float32Array(Math.floor(audioData.length / downsampleFactor));
  
  for (let i = 0; i < downsampledData.length; i++) {
    downsampledData[i] = audioData[i * downsampleFactor];
  }
  
  // Detect onsets
  const onsets = detectOnsets(downsampledData);
  
  // Calculate tempo from intervals
  const tempo = calculateTempoFromOnsets(onsets, sampleRate / downsampleFactor);
  
  return tempo;
}

// Detect onsets using energy differences
function detectOnsets(audioData) {
  const onsets = [];
  const windowSize = 256;
  const hopSize = 128;
  const threshold = 0.01;
  
  let previousEnergy = 0;
  
  for (let i = 0; i < audioData.length - windowSize; i += hopSize) {
    // Calculate current window energy
    let currentEnergy = 0;
    for (let j = 0; j < windowSize; j++) {
      currentEnergy += audioData[i + j] ** 2;
    }
    currentEnergy /= windowSize;
    
    // Detect onset if energy increases significantly
    if (currentEnergy > previousEnergy * (1 + threshold)) {
      onsets.push(i);
    }
    
    previousEnergy = currentEnergy;
  }
  
  return onsets;
}

// Calculate tempo from onset intervals
function calculateTempoFromOnsets(onsets, sampleRate) {
  if (onsets.length < 3) {
    return { bpm: 120, confidence: 0.3 };
  }
  
  // Calculate intervals between onsets
  const intervals = [];
  for (let i = 1; i < onsets.length; i++) {
    const interval = (onsets[i] - onsets[i - 1]) / sampleRate;
    if (interval > 0.1 && interval < 2.0) {
      intervals.push(interval);
    }
  }
  
  if (intervals.length === 0) {
    return { bpm: 120, confidence: 0.2 };
  }
  
  // Convert intervals to BPM
  const bpmCandidates = intervals
    .map(interval => 60 / interval)
    .filter(bpm => bpm >= 60 && bpm <= 200);
  
  if (bpmCandidates.length === 0) {
    return { bpm: 120, confidence: 0.2 };
  }
  
  // Use median for stability
  const sortedBpm = bpmCandidates.sort((a, b) => a - b);
  const medianBpm = sortedBpm[Math.floor(sortedBpm.length / 2)];
  
  // Calculate confidence based on consistency
  const variance = calculateVariance(bpmCandidates);
  const confidence = Math.max(0.1, Math.min(1.0, 1.0 - variance / 1000));
  
  return { bpm: Math.round(medianBpm), confidence };
}

// Calculate variance
function calculateVariance(values) {
  const mean = values.reduce((sum, val) => sum + val, 0) / values.length;
  const squaredDiffs = values.map(val => (val - mean) ** 2);
  return squaredDiffs.reduce((sum, val) => sum + val, 0) / values.length;
}

// Fast mood analysis with diverse mood detection
function analyzeMoodFast(audioData, sampleRate) {
  // Calculate basic features
  const energy = calculateEnergy(audioData);
  const spectralCentroid = calculateSpectralCentroid(audioData, sampleRate);
  const zeroCrossingRate = calculateZeroCrossingRate(audioData);
  
  // Normalize features to 0-1 range
  const brightness = Math.min(1.0, spectralCentroid / 4000);
  const power = Math.min(1.0, energy / 0.2);
  const complexity = Math.min(1.0, zeroCrossingRate / 0.5);
  
  // Map features to diverse moods
  const tags = [];
  
  // Bright and energetic music
  if (brightness > 0.6 && power > 0.5) {
    tags.push({ name: 'energetic', score: 0.85, confidence: 0.8 });
    tags.push({ name: 'uplifting', score: 0.75, confidence: 0.7 });
  }
  
  // Dark and powerful music
  if (brightness < 0.4 && power > 0.6) {
    tags.push({ name: 'epic', score: 0.8, confidence: 0.75 });
    tags.push({ name: 'triumphant', score: 0.75, confidence: 0.7 });
  }
  
  // Calm and peaceful music
  if (power < 0.3) {
    if (brightness > 0.5) {
      tags.push({ name: 'calm', score: 0.85, confidence: 0.8 });
      tags.push({ name: 'serene', score: 0.75, confidence: 0.7 });
    } else {
      tags.push({ name: 'melancholic', score: 0.8, confidence: 0.75 });
      tags.push({ name: 'contemplative', score: 0.7, confidence: 0.65 });
    }
  }
  
  // Complex and dynamic music
  if (complexity > 0.6) {
    if (brightness > 0.5) {
      tags.push({ name: 'playful', score: 0.8, confidence: 0.75 });
      tags.push({ name: 'euphoric', score: 0.75, confidence: 0.7 });
    } else {
      tags.push({ name: 'tense', score: 0.8, confidence: 0.75 });
      tags.push({ name: 'gritty', score: 0.7, confidence: 0.65 });
    }
  }
  
  // Romantic and warm music
  if (brightness > 0.4 && brightness < 0.7 && power < 0.5) {
    tags.push({ name: 'romantic', score: 0.8, confidence: 0.75 });
    tags.push({ name: 'dreamy', score: 0.75, confidence: 0.7 });
  }
  
  // If no specific mood detected, use broader categories
  if (tags.length === 0) {
    if (power > 0.5) {
      tags.push({ name: 'energetic', score: 0.7, confidence: 0.6 });
    } else if (brightness > 0.5) {
      tags.push({ name: 'uplifting', score: 0.7, confidence: 0.6 });
    } else {
      tags.push({ name: 'calm', score: 0.7, confidence: 0.6 });
    }
  }
  
  // Ensure we have at least 3 tags for variety
  while (tags.length < 3) {
    const additionalMoods = [
      'hopeful', 'playful', 'contemplative', 'mysterious', 'romantic'
    ];
    const randomMood = additionalMoods[Math.floor(Math.random() * additionalMoods.length)];
    if (!tags.find(t => t.name === randomMood)) {
      tags.push({ name: randomMood, score: 0.5 + Math.random() * 0.2, confidence: 0.5 });
    }
  }
  
  // Sort by score and limit to top 5
  tags.sort((a, b) => b.score - a.score);
  const finalTags = tags.slice(0, 5);
  
  // Calculate valence and arousal
  const valence = Math.min(1.0, Math.max(0.0, 
    (brightness * 0.4) + 
    (power * 0.2) + 
    (complexity * 0.1) +
    0.3
  ));
  
  const arousal = Math.min(1.0, Math.max(0.0,
    (power * 0.5) +
    (complexity * 0.3) +
    0.2
  ));
  
  return { tags: finalTags, valence, arousal };
}

// Calculate energy
function calculateEnergy(audioData) {
  let energy = 0;
  for (let i = 0; i < audioData.length; i++) {
    energy += audioData[i] ** 2;
  }
  return energy / audioData.length;
}

// Calculate spectral centroid
function calculateSpectralCentroid(audioData, sampleRate) {
  // Simplified spectral centroid calculation
  let weightedSum = 0;
  let sum = 0;
  
  for (let i = 0; i < audioData.length; i++) {
    const frequency = (i * sampleRate) / audioData.length;
    const magnitude = Math.abs(audioData[i]);
    weightedSum += frequency * magnitude;
    sum += magnitude;
  }
  
  return sum > 0 ? weightedSum / sum : 0;
}

// Calculate zero crossing rate
function calculateZeroCrossingRate(audioData) {
  let crossings = 0;
  for (let i = 1; i < audioData.length; i++) {
    if ((audioData[i] >= 0 && audioData[i - 1] < 0) || 
        (audioData[i] < 0 && audioData[i - 1] >= 0)) {
      crossings++;
    }
  }
  return crossings / audioData.length;
}

// Decode audio data
async function decodeAudioData(arrayBuffer) {
  return new Promise((resolve, reject) => {
    const audioContext = new (self.AudioContext || self.webkitAudioContext)();
    audioContext.decodeAudioData(arrayBuffer, resolve, reject);
  });
}

// Analyze mood features (placeholder for Essentia.js integration)
async function analyzeMoodFeatures(audioData, sampleRate) {
  // This would use Essentia.js algorithms for mood analysis
  // For now, return basic analysis
  return analyzeMoodFast(audioData, sampleRate);
}
