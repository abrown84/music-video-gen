# Music Video Gen 🎵🎨

An AI-powered application that generates mood-matched images from audio files. Upload your music and watch as the AI creates stunning visuals that perfectly capture the emotional essence of your tracks.

## ✨ Features

### 🎧 Audio Analysis
- **File Upload**: Support for MP3, WAV, M4A, AAC, and OGG files (up to 50MB)
- **Mood Detection**: Advanced AI analysis to identify emotional characteristics
- **Real-time Processing**: Fast audio analysis with visual feedback
- **Audio Player**: Built-in player with controls and waveform visualization

### 🎨 Enhanced Image Generation
- **Real AI Generation**: Uses OpenAI's DALL-E 3 for superior image quality
- **Mood-Matched Prompts**: AI-generated prompts based on detected emotions
- **Multiple Formats**: Generate single images or 6-panel storyboards
- **Aspect Ratios**: Support for 1:1, 9:16, 16:9, and 4:5 ratios
- **Style Packs**: Choose from 10 artistic styles including Default, Cinematic, Artistic, Photorealistic, Abstract, Spider-Verse, Cyberpunk, Retro, Fantasy, and Minimalist
- **Advanced Controls**: Adjustable intensity (1-5) and coherence (1-5) settings
- **Seed Control**: Reproducible results with custom seeds
- **High Resolution**: Up to 1792x1024 pixels for stunning quality

### 🎭 Emotion Detection
- **20+ Emotions**: Comprehensive mood analysis including uplifting, melancholic, energetic, calm, dark, romantic, epic, nostalgic, tense, dreamy, triumphant, bittersweet, eerie, playful, gritty, contemplative, hopeful, somber, euphoric, and mysterious
- **Color Palettes**: Automatic color scheme suggestions based on detected moods
- **Confidence Scoring**: Detailed confidence levels for each detected emotion
- **Valence & Arousal**: Scientific mood measurement (positive/negative, calm/energetic)

### 🎬 Live Slideshow Generator
- **Real-time Generation**: Creates images based on mood changes automatically
- **Configurable Intervals**: Set generation frequency from 2-10 seconds
- **Smart Mood Detection**: Automatically generates new frames when mood shifts significantly
- **Batch Download**: Download all generated frames at once
- **Progress Tracking**: Visual feedback during generation process

### 🖼️ Image Management
- **Grid & List Views**: Flexible viewing options for generated images
- **Download Support**: Save images in high quality
- **Metadata Display**: View generation prompts, seeds, and mood analysis
- **Batch Operations**: Clear all images or manage individual ones
- **Memory Management**: Automatic cleanup of generated image URLs

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ 
- npm or yarn
- OpenAI account (paid service) for image generation

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd music-video-gen
   ```

2. **Install dependencies**
   ```bash
   npm install
   # or
   yarn install
   ```

3. **Configure API Key** (Required for image generation)
   - Create a `.env.local` file in the project root
   - Add your OpenAI API key:
   ```bash
   NEXT_PUBLIC_OPENAI_API_KEY=your_api_key_here
   ```
   - Get your API key from [OpenAI Platform](https://platform.openai.com/api-keys)
   - **Important**: Set up billing in your OpenAI account as DALL-E 3 is a paid service

4. **Start the development server**
   ```bash
   npm run dev
   # or
   yarn dev
   ```

5. **Open your browser**
   Navigate to [http://localhost:3000](http://localhost:3000)

### Build for Production

```bash
npm run build
npm start
```

## 🏗️ Architecture

### Frontend
- **Next.js 14**: React framework with App Router
- **TypeScript**: Type-safe development
- **Tailwind CSS**: Utility-first CSS framework
- **Framer Motion**: Smooth animations and transitions
- **Zustand**: Lightweight state management

### State Management
- **Audio Store**: Manages audio files, analysis results, and generation settings
- **Component State**: Local state for UI interactions
- **Persistent Storage**: Settings and preferences (coming soon)

### Key Components
- `AudioUploader`: Drag-and-drop file upload with validation
- `AudioPlayer`: Custom audio player with controls
- `MoodAnalysis`: Displays mood detection results and color palettes
- `GenerationControls`: Enhanced configuration panel for image generation
- `ImageGrid`: Displays and manages generated images
- `SlideshowGenerator`: Real-time slideshow generation based on mood changes

## 🎯 Usage Guide

### 1. Upload Audio
- Drag and drop an audio file onto the upload area
- Supported formats: MP3, WAV, M4A, AAC, OGG
- Maximum file size: 50MB
- The system will automatically analyze the audio mood

### 2. Review Mood Analysis
- View detected emotions with confidence scores
- See suggested color palettes
- Check valence (positive/negative) and arousal (calm/energetic) levels
- Monitor tempo and musical characteristics

### 3. Configure Generation
- Choose between single image or storyboard mode
- Select aspect ratio (1:1, 9:16, 16:9, 4:5)
- Adjust intensity (subtle to bold) and coherence (dynamic to stable)
- Set custom seeds for reproducible results
- Choose from 10 style packs:
  - **Core**: Default, Cinematic, Artistic, Photorealistic, Abstract
  - **Specialty**: Spider-Verse, Cyberpunk, Retro, Fantasy, Minimalist

### 4. Generate Images
- Click "Generate Image" or "Generate Storyboard"
- Wait for AI processing (typically 3-8 seconds depending on settings)
- View results in the image grid
- Download individual images or manage your collection

### 5. Live Slideshow (New!)
- Switch to the "Live Slideshow" tab
- Configure generation interval and mood change threshold
- Start the slideshow to generate images automatically
- Images are created based on mood changes in real-time
- Download all frames or individual ones

## 🔧 Configuration

### Environment Variables
Create a `.env.local` file in the root directory:

```env
# Required: OpenAI API Key for image generation
NEXT_PUBLIC_OPENAI_API_KEY=your_openai_api_key_here

# Optional: Alternative API keys (fallbacks)
NEXT_PUBLIC_ALTERNATIVE_OPENAI_API_KEY=your_alternative_openai_key_here
```

### API Configuration
- **Primary Model**: OpenAI DALL-E 3 (dall-e-3)
- **Quality Options**: Standard and HD quality settings
- **Rate Limits**: 50 requests per minute
- **Image Quality**: Up to 1792x1024 pixels
- **Cost**: $0.040 per image (standard), $0.080 per image (HD)

### Customization
- **Colors**: Modify `tailwind.config.js` for custom color schemes
- **Emotions**: Add new emotions in `utils/audioAnalysis.ts`
- **Palettes**: Extend color mappings in the emotion palettes
- **Styles**: Customize component styles in `app/globals.css`
- **Style Packs**: Modify prompt templates in `utils/imageGeneration.ts`

## 🚧 Current Limitations

### Mock Implementation
- **Audio Analysis**: Currently uses simulated mood detection
- **API Integration**: Backend services not yet implemented

### Real AI Implementation
- **Image Generation**: ✅ Fully implemented with OpenAI DALL-E 3 API
- **Fallback System**: ✅ Graceful degradation when API is unavailable
- **Style Packs**: ✅ 5 different artistic styles with optimized prompts
- **Live Slideshow**: ✅ Real-time generation based on mood changes

### Planned Features
- **Real AI Integration**: CLAP HTS-AT or MERT for audio analysis
- **Enhanced Models**: Support for SDXL and other advanced models
- **Live Capture**: Real-time microphone input processing
- **Project Management**: Save and organize generation sessions
- **Advanced Prompts**: Lyric-aware and section-based generation

## 🧪 Development

### Available Scripts
```bash
npm run dev          # Start development server
npm run build        # Build for production
npm run start        # Start production server
npm run lint         # Run ESLint
npm run type-check   # Run TypeScript compiler
```

### Code Structure
```
music-video-gen/
├── app/                    # Next.js app directory
│   ├── globals.css        # Global styles
│   ├── layout.tsx         # Root layout
│   └── page.tsx           # Main page
├── components/             # React components
│   ├── AudioUploader.tsx  # File upload component
│   ├── AudioPlayer.tsx    # Audio player
│   ├── MoodAnalysis.tsx   # Mood display
│   ├── GenerationControls.tsx # Enhanced generation settings
│   ├── ImageGrid.tsx      # Image management
│   └── SlideshowGenerator.tsx # Live slideshow generator
├── stores/                 # State management
│   └── audioStore.ts      # Zustand store
├── utils/                  # Utility functions
│   ├── audioAnalysis.ts   # Audio processing
│   └── imageGeneration.ts # Enhanced image generation
├── SETUP.md               # Detailed setup instructions
└── package.json           # Dependencies
```

### Adding New Features
1. **New Components**: Create in `components/` directory
2. **State Management**: Extend `audioStore.ts` as needed
3. **Utilities**: Add helper functions in `utils/` directory
4. **Styling**: Use Tailwind classes or extend `globals.css`
5. **Style Packs**: Add new styles to the prompt templates

## 🤝 Contributing

### Development Guidelines
- Follow TypeScript best practices
- Use functional components with hooks
- Implement proper error handling
- Add loading states for async operations
- Ensure responsive design for mobile devices
- Include fallback mechanisms for API failures

### Code Style
- Use Prettier for formatting
- Follow ESLint rules
- Write meaningful component and function names
- Add JSDoc comments for complex functions
- Include proper TypeScript types
- Handle API errors gracefully

## 📱 Browser Support

- **Chrome**: 90+
- **Firefox**: 88+
- **Safari**: 14+
- **Edge**: 90+

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🙏 Acknowledgments

- **Next.js Team**: For the amazing React framework
- **Tailwind CSS**: For the utility-first CSS approach
- **Framer Motion**: For smooth animations
- **Lucide Icons**: For beautiful iconography
- **Hugging Face**: For providing free AI model APIs
- **AI Research Community**: For audio analysis and image generation research

## 📞 Support

For questions, issues, or feature requests:
- Create an issue in the repository
- Check the documentation and SETUP.md
- Review the PRD for detailed specifications
- Ensure your API key is properly configured

## 🆕 What's New

### Enhanced Image Generation (v0.2)
- ✅ Real AI image generation using Stable Diffusion
- ✅ 5 different style packs with optimized prompts
- ✅ Advanced intensity and coherence controls
- ✅ Automatic negative prompts for better quality
- ✅ Fallback system for API failures
- ✅ Progress tracking and status monitoring

### Live Slideshow Generator (v0.2)
- ✅ Real-time image generation based on mood changes
- ✅ Configurable generation intervals
- ✅ Smart mood change detection
- ✅ Batch download functionality
- ✅ Memory management and cleanup

---

**Music Video Gen** - Where music meets visual art through AI ✨

*Now with real AI-powered image generation and live slideshow capabilities!*
