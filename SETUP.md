# Setup Guide for Image Generation

## Prerequisites

To use the enhanced image generation functionality, you'll need:

1. **Node.js 18+** and **npm** or **yarn**
2. An **OpenAI account** (paid service)
3. An **OpenAI API key** (requires billing setup)

## Getting Your API Key

1. Go to [OpenAI Platform](https://platform.openai.com/) and create an account
2. Navigate to [API Keys](https://platform.openai.com/api-keys)
3. Click "Create new secret key" and give it a name (e.g., "Music Video Gen")
4. Copy the generated key
5. **Important**: Set up billing in your OpenAI account as DALL-E 3 is a paid service

## Configuration

1. Create a `.env.local` file in your project root:

```bash
# Image Generation API Configuration
NEXT_PUBLIC_OPENAI_API_KEY=your_openai_api_key_here
```

2. Replace `your_openai_api_key_here` with your actual API key

3. Restart your development server:

```bash
npm run dev
# or
yarn dev
```

## Features

### Enhanced Image Generation with DALL-E 3
- **Real AI Generation**: Uses OpenAI's DALL-E 3 for superior image quality
- **Style Packs**: Choose from 10 artistic styles including Default, Cinematic, Artistic, Photorealistic, Abstract, Spider-Verse, Cyberpunk, Retro, Fantasy, and Minimalist
- **Intensity Control**: Adjust image quality and detail level (1-5)
- **Coherence Control**: Control how closely images follow prompts (1-5)
- **Seed Control**: Use specific seeds for consistent results
- **Multiple Aspect Ratios**: 1:1, 9:16, 16:9, 4:5
- **High Resolution**: Up to 1792x1024 pixels for stunning quality

### Live Slideshow Generator
- **Real-time Generation**: Creates images based on mood changes
- **Configurable Intervals**: Set generation frequency (2-10 seconds)
- **Mood Change Detection**: Automatically generates new frames when mood shifts
- **Batch Download**: Download all generated frames at once

### Fallback System
- If the API is unavailable, falls back to enhanced mock generation
- Graceful error handling with user-friendly messages
- Automatic retry mechanisms

## Usage

1. **Upload Audio**: Upload an MP3, WAV, M4A, or other audio file
2. **Wait for Analysis**: Let the system analyze the mood of your music
3. **Generate Images**: Use either single image or storyboard mode
4. **Live Slideshow**: Switch to the Live Slideshow tab for real-time generation

## Troubleshooting

### API Key Issues
- Ensure your API key is correct and has billing enabled
- Check that the `.env.local` file is in the project root
- Restart the development server after adding the environment variable
- Verify your OpenAI account has sufficient credits

### Generation Failures
- The system will automatically fall back to mock generation if the API fails
- Check the browser console for detailed error messages
- Ensure your internet connection is stable
- Check your OpenAI usage and billing status

### Performance Issues
- Image generation typically takes 5-10 seconds with DALL-E 3
- Higher intensity settings may take longer but produce better quality
- The system includes progress indicators and status updates
- Rate limiting is built-in to respect OpenAI's API limits

## API Costs & Limits

- **DALL-E 3 Standard**: $0.040 per image (1024x1024)
- **DALL-E 3 HD**: $0.080 per image (higher quality)
- **Rate Limits**: 50 requests per minute
- **Image Quality**: Up to 1792x1024 pixels
- **Supported Formats**: PNG output

## Advanced Configuration

You can customize the generation behavior by modifying the settings in the UI:

- **Intensity**: Higher values (4-5) produce more detailed images but may cost more
- **Coherence**: Higher values (4-5) make images more consistent with prompts
- **Style Packs**: Each pack includes optimized prompts for DALL-E 3
- **Seed Values**: Use specific seeds for reproducible results
- **Quality**: Choose between 'standard' and 'hd' (HD costs more but looks better)

### Available Style Packs

#### **Core Styles**
- **Default**: Balanced, professional quality with award-winning photography aesthetic
- **Cinematic**: Film-like appearance with dramatic lighting and film grain
- **Artistic**: Creative interpretation with painterly technique and expressive style
- **Photorealistic**: Ultra-detailed, sharp focus with realistic lighting
- **Abstract**: Modern abstract art with geometric elements and contemporary design

#### **Specialty Styles**
- **Spider-Verse**: Comic book style with bold outlines, vibrant colors, and dynamic composition
- **Cyberpunk**: Futuristic aesthetic with neon lighting, digital effects, and sci-fi atmosphere
- **Retro**: 80s vintage style with retro color palette and nostalgic atmosphere
- **Fantasy**: Magical elements with ethereal lighting and mystical atmosphere
- **Minimalist**: Clean, simple design with limited color palette and sophisticated simplicity

## Support

If you encounter issues:
1. Check the browser console for error messages
2. Verify your API key configuration and billing status
3. Ensure you have sufficient API credits remaining
4. Check the [OpenAI Status Page](https://status.openai.com/)
5. Review OpenAI's [API documentation](https://platform.openai.com/docs/api-reference/images)

## Why DALL-E 3?

DALL-E 3 offers several advantages over other image generation services:

- **Superior Quality**: Consistently high-quality, professional-looking images
- **Better Prompt Understanding**: More accurate interpretation of complex prompts
- **Style Consistency**: Better adherence to artistic styles and mood requirements
- **Professional Results**: Images suitable for commercial and artistic use
- **Reliable API**: Stable, well-documented API with excellent uptime
