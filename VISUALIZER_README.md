# 🎵 3D Audio Visualizer

A powerful Three.js-based 3D audio visualizer component that creates real-time visual representations of audio frequency data.

## ✨ Features

### 🎯 Multiple Visualization Modes
- **Bars Mode**: Dynamic 3D bars that respond to audio frequency
- **Waves Mode**: Animated wave patterns that morph with the music
- **Particles Mode**: Floating particles with audio-reactive movement
- **Sphere Mode**: Morphing sphere geometry that pulses with the beat

### 🎛️ Interactive Controls
- **Mode Selection**: Switch between different visualization styles
- **Intensity Control**: Adjust visualization sensitivity (0.1x - 3x)
- **Real-time Updates**: Live frequency analysis and visualization

### 🎥 Visual Effects
- **Dynamic Camera**: Smooth orbital movement around the visualization
- **Color Transitions**: Smooth color changes based on frequency data
- **Lighting System**: Ambient, directional, and point lighting for depth
- **Responsive Design**: Adapts to different screen sizes

## 🚀 Usage

### Basic Implementation

```tsx
import AdvancedAudioVisualizer from '@/components/AdvancedAudioVisualizer'

function MyComponent() {
  const [isPlaying, setIsPlaying] = useState(false)
  const audioRef = useRef<HTMLAudioElement>(null)

  return (
    <AdvancedAudioVisualizer
      audioElement={audioRef.current}
      isPlaying={isPlaying}
      width={500}
      height={400}
    />
  )
}
```

### Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `audioElement` | `HTMLAudioElement \| null` | - | Reference to the audio element |
| `isPlaying` | `boolean` | - | Whether audio is currently playing |
| `width` | `number` | `500` | Width of the visualizer canvas |
| `height` | `number` | `400` | Height of the visualizer canvas |

## 🔧 Technical Details

### Audio Analysis
- Uses Web Audio API for real-time frequency analysis
- FFT size: 256 for high-resolution frequency data
- Smoothing time constant: 0.8 for fluid animations

### Three.js Implementation
- **Scene**: Dark background with professional lighting setup
- **Camera**: Perspective camera with orbital movement
- **Renderer**: WebGL renderer with antialiasing and alpha support
- **Performance**: Optimized with proper cleanup and memory management

### Visualization Algorithms

#### Bars Mode
- 64 individual 3D bars
- Height mapped to frequency data
- Rotation and color animation
- Dynamic scaling based on intensity

#### Waves Mode
- 8 layered wave planes
- Vertex displacement based on frequency
- Wireframe rendering for modern aesthetic
- Opacity changes with audio intensity

#### Particles Mode
- 1000 animated particles
- Position updates based on frequency data
- Color transitions for visual appeal
- Continuous rotation for dynamic movement

#### Sphere Mode
- Morphing sphere geometry
- Radius changes with audio frequency
- Wireframe rendering
- Smooth rotation animations

## 🎨 Customization

### Styling
The visualizer includes custom CSS classes for easy styling:

```css
.visualizer-container {
  @apply relative overflow-hidden rounded-xl;
}

.visualizer-overlay {
  @apply absolute inset-0 flex items-center justify-center bg-black bg-opacity-50 backdrop-blur-sm;
}
```

### Color Schemes
- **Bars**: HSL color cycling with time-based hue shifts
- **Waves**: Layered color variations based on wave index
- **Particles**: RGB color arrays with frequency-based updates
- **Sphere**: Customizable material colors and opacity

## 📱 Responsive Design

- Automatically adjusts to container dimensions
- Handles window resize events
- Maintains aspect ratio across devices
- Touch-friendly controls for mobile devices

## 🔒 Browser Compatibility

- **Modern Browsers**: Full WebGL and Web Audio API support
- **Fallbacks**: Graceful degradation for unsupported features
- **Performance**: Optimized for 60fps animations

## 🚨 Performance Considerations

- **Memory Management**: Proper cleanup of Three.js objects
- **Animation Frames**: Efficient requestAnimationFrame usage
- **Audio Context**: Single instance per component lifecycle
- **Geometry Updates**: Minimal buffer updates for smooth performance

## 🎵 Demo

Visit `/visualizer-demo` to see the visualizer in action with:
- Interactive mode switching
- Real-time intensity control
- Sample audio playback
- Feature showcase and instructions

## 🔮 Future Enhancements

- **Custom Shaders**: GLSL shader support for advanced effects
- **Audio Effects**: Reverb, delay, and filter visualization
- **Export Options**: Screenshot and video recording capabilities
- **Preset Library**: Pre-configured visualization styles
- **VR Support**: WebXR integration for immersive experiences

## 📚 Dependencies

- **Three.js**: 3D graphics library
- **React**: Component framework
- **TypeScript**: Type safety and development experience

## 🛠️ Development

### Building
```bash
npm install three @types/three
npm run dev
```

### Testing
- Test with various audio formats (MP3, WAV, OGG)
- Verify performance on different devices
- Check browser compatibility
- Validate accessibility features

---

*Built with ❤️ using Three.js and React*
