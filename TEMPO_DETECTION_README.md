# Tempo Detection Implementation

This document explains how real-time tempo detection has been implemented in the Music Video Gen application.

## Overview

The application now includes real tempo detection using the Web Audio API and advanced signal processing algorithms, replacing the previous mock data approach.

## How It Works

### 1. Audio Processing Pipeline

1. **File Upload**: Audio files are uploaded through the AudioUploader component
2. **Audio Decoding**: Files are converted to ArrayBuffer and decoded using Web Audio API
3. **Signal Processing**: Audio data undergoes several processing steps:
   - Downsampling for performance
   - High-pass filtering to focus on percussive elements
   - Onset detection to identify beat patterns
   - Autocorrelation analysis to find repeating patterns

### 2. Tempo Detection Algorithms

#### Primary Method: Autocorrelation
- Analyzes the audio signal for repeating patterns
- Identifies peaks in the autocorrelation function
- Converts time intervals to BPM values
- Uses histogram analysis to find the most common BPM

#### Fallback Method: Spectral Analysis
- Analyzes energy changes over time
- Identifies peaks in energy (potential beats)
- Calculates intervals between peaks
- Uses median BPM for stability

#### Final Fallback
- Estimates BPM based on file duration
- Provides low confidence indication

### 3. Confidence Scoring

The system provides confidence scores based on:
- Consistency of detected BPM values
- Strength of autocorrelation peaks
- Quality of onset detection
- Algorithm fallback level used

## Technical Implementation

### Core Classes

- **TempoDetector**: Main class handling audio analysis
- **Web Audio API**: For audio decoding and processing
- **Signal Processing**: Custom algorithms for beat detection

### Key Methods

- `detectTempo(audioFile)`: Main entry point for tempo detection
- `autocorrelationTempoDetection()`: Primary algorithm
- `spectralTempoDetection()`: Fallback algorithm
- `detectOnsets()`: Beat onset detection
- `highPassFilter()`: Audio filtering

### Error Handling

- Graceful fallback to simpler algorithms
- Comprehensive error logging
- User-friendly error messages
- Confidence indicators for accuracy

## Usage

### In Components

```typescript
import { TempoDetector } from '@/utils/tempoDetection'

const tempoDetector = new TempoDetector()
const { bpm, confidence } = await tempoDetector.detectTempo(audioFile)
tempoDetector.destroy() // Clean up resources
```

### In Audio Analysis

The tempo detection is automatically integrated into the audio mood analysis pipeline:

```typescript
import { analyzeAudioMood } from '@/utils/audioAnalysis'

const analysis = await analyzeAudioMood(audioFile)
// Returns: { tags, valence, arousal, tempo, tempoConfidence }
```

## Display Features

### Tempo Card
- Shows detected BPM with confidence percentage
- Color-coded confidence indicators
- Musical terminology (Lento, Adagio, Allegro, etc.)
- Warning for low confidence results

### Confidence Colors
- Green: High confidence (≥80%)
- Yellow: Medium confidence (60-79%)
- Orange: Low confidence (40-59%)
- Red: Very low confidence (<40%)

## Testing

Use the test page at `/test` to:
- Upload audio files
- Test tempo detection independently
- View confidence scores
- Debug algorithm performance

## Performance Considerations

- Audio files are downsampled for faster processing
- Processing happens asynchronously
- Resources are properly cleaned up
- Fallback algorithms ensure reasonable performance

## Browser Compatibility

- Requires Web Audio API support
- Works in all modern browsers
- Graceful degradation for older browsers
- Mobile-friendly implementation

## Future Improvements

1. **Machine Learning Integration**: Replace mock mood analysis with real AI models
2. **Real-time Analysis**: Live tempo detection during playback
3. **Advanced Algorithms**: Implement more sophisticated beat tracking
4. **Genre-specific Detection**: Optimize algorithms for different music styles
5. **GPU Acceleration**: Use WebGL for faster signal processing

## Troubleshooting

### Common Issues

1. **Low Confidence Scores**
   - Check audio quality and length
   - Ensure file format is supported
   - Try different audio files

2. **Inaccurate BPM**
   - Complex rhythms may confuse the algorithm
   - Very short or long files may have lower accuracy
   - Check confidence score for reliability

3. **Processing Errors**
   - Verify file size (max 50MB)
   - Check browser console for error details
   - Ensure Web Audio API is supported

### Debug Information

Enable console logging to see:
- Algorithm selection process
- Processing steps and timing
- Confidence calculation details
- Fallback method usage
