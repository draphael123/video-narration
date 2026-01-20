# VoiceDub Pro - AI Video Dubbing Application

A modern web application that allows users to upload videos, automatically transcribe the audio, and generate dubbed versions using different voice accents (British, Filipino, American, Australian, Indian, and more).

![VoiceDub Pro](https://via.placeholder.com/800x400/0a1929/ff3366?text=VoiceDub+Pro)

## ✨ Features

### Core Features
- **Video Upload**: Support for MP4, MOV, AVI, WebM, MKV formats (up to 500MB)
- **URL Import**: Import videos from YouTube, Vimeo, or direct video links
- **AI Transcription**: Automatic speech-to-text with editable transcript
- **Multiple Voice Accents**: American, British, Australian, Filipino, Indian, and more
- **AI Voice Generation**: High-quality text-to-speech with multiple providers
- **Batch Processing**: Process multiple videos at once
- **Real-time Progress**: Live progress updates during dubbing

### Enhanced Features (New!)
- 🎛️ **Speed & Pitch Control**: Adjust voice speed (0.5x-2.0x) and pitch (-20 to +20)
- 🎯 **Segment-Level Voice Selection**: Different voices for different parts of your video
- 📊 **Audio Waveform Visualization**: Visual representation of audio in transcript
- 🔄 **Drag-to-Reorder**: Reorder transcript segments with drag and drop
- 🎤 **Custom Voice Preview**: Preview voices with your own text
- 💾 **Progress Persistence**: Auto-save progress to resume later
- ⌨️ **Keyboard Shortcuts**: Power-user keyboard navigation
- 🚀 **Batch Processing**: Process multiple videos simultaneously
- 🔒 **Input Validation**: Secure input handling with Zod
- ⏱️ **Rate Limiting**: API protection against abuse
- 🧹 **Auto Cleanup**: Automatic temporary file cleanup
- 🧪 **Unit Tests**: Comprehensive test coverage

## 🛠️ Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript (Strict Mode)
- **Styling**: Tailwind CSS
- **Animation**: Framer Motion
- **Video Processing**: FFmpeg (fluent-ffmpeg)
- **Drag & Drop**: @dnd-kit
- **Audio Visualization**: wavesurfer.js
- **Validation**: Zod
- **Notifications**: Sonner
- **Testing**: Jest + React Testing Library
- **Icons**: Lucide React

## 📋 Prerequisites

1. **Node.js** (v18 or higher)
2. **FFmpeg** installed on your system:
   - **Windows**: Download from [ffmpeg.org](https://ffmpeg.org/download.html) and add to PATH
   - **macOS**: `brew install ffmpeg`
   - **Linux**: `sudo apt-get install ffmpeg`

3. **API Keys** for your chosen providers (see Configuration)

## 🚀 Installation

```bash
# Clone the repository
git clone <repository-url>
cd video-dubbing-tool

# Install dependencies
npm install

# Create environment file
cp env.example .env.local

# Create temporary storage directories
mkdir -p tmp/videos tmp/audio tmp/output

# Start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## ⚙️ Configuration

### Environment Variables

Create a `.env.local` file:

```env
# Speech-to-Text (OpenAI Whisper recommended)
STT_PROVIDER=openai
STT_API_KEY=sk-your-openai-api-key

# Text-to-Speech (ElevenLabs recommended)
TTS_PROVIDER=elevenlabs
ELEVENLABS_API_KEY=your-elevenlabs-api-key

# Storage
TEMP_STORAGE_PATH=./tmp
MAX_FILE_SIZE_MB=500

# Optional: YouTube download
YOUTUBE_DOWNLOAD_ENABLED=true
```

### Supported Providers

**Speech-to-Text:**
- OpenAI Whisper (recommended)
- Google Cloud Speech-to-Text
- AssemblyAI

**Text-to-Speech:**
- ElevenLabs (recommended)
- PlayHT
- Amazon Polly
- Google Cloud TTS
- Azure Speech

## 📁 Project Structure

```
src/
├── app/                    # Next.js pages & API routes
│   ├── api/
│   │   ├── upload/         # Video upload
│   │   ├── transcribe/     # Audio transcription
│   │   ├── generate-dub/   # Dubbing job creation
│   │   ├── job-status/     # Job status polling
│   │   ├── voices/         # Voice listing
│   │   ├── preview-voice/  # Voice preview generation
│   │   └── download/       # Video download
│   └── page.tsx            # Main application
│
├── components/
│   ├── VideoUploader.tsx       # File upload & URL import
│   ├── VideoPreview.tsx        # Video player
│   ├── TranscriptEditor.tsx    # Basic transcript editor
│   ├── DraggableTranscript.tsx # Advanced editor with drag-drop
│   ├── VoiceSelector.tsx       # Voice selection
│   ├── VoicePreview.tsx        # Custom text voice preview
│   ├── SpeedPitchControl.tsx   # Voice settings
│   ├── WaveformVisualizer.tsx  # Audio visualization
│   ├── ProcessingStatus.tsx    # Job progress
│   ├── BatchUploader.tsx       # Batch processing
│   ├── StepIndicator.tsx       # Progress steps
│   ├── ErrorBoundary.tsx       # Error handling
│   ├── ToastProvider.tsx       # Notifications
│   └── KeyboardShortcutsHelp.tsx
│
├── services/
│   ├── speechToText/       # STT provider abstraction
│   ├── textToSpeech/       # TTS provider abstraction
│   ├── videoProcessor/     # FFmpeg operations
│   └── videoDownloader/    # URL video download
│
├── hooks/
│   ├── useKeyboardShortcuts.ts
│   ├── useBeforeUnload.ts
│   └── useLocalStorage.ts
│
├── lib/
│   ├── utils.ts            # Utility functions
│   ├── validation.ts       # Zod schemas
│   ├── rate-limit.ts       # Rate limiting
│   ├── queue.ts            # Job queue
│   ├── storage.ts          # File storage
│   └── cleanup.ts          # Temp file cleanup
│
├── types/
│   └── index.ts            # TypeScript definitions
│
└── __tests__/              # Unit tests
```

## ⌨️ Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `Space` / `K` | Play/Pause video |
| `←` / `J` | Seek backward 10s |
| `→` / `L` | Seek forward 10s |
| `M` | Mute/Unmute |
| `F` | Toggle fullscreen |
| `Alt + →` | Next step |
| `Alt + ←` | Previous step |
| `?` | Show shortcuts help |

## 🧪 Testing

```bash
# Run tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage
```

## 📜 Scripts

```bash
npm run dev          # Start development server
npm run build        # Build for production
npm run start        # Start production server
npm run lint         # Run linting
npm run test         # Run tests
npm run cleanup      # Manually clean temp files
```

## 🔧 Adding New Providers

### Adding a New TTS Provider

1. Create a new file in `src/services/textToSpeech/`:

```typescript
// src/services/textToSpeech/new-provider.ts
import { ITextToSpeechService, VoiceOption, VoiceAccent } from '@/types';

export class NewProviderService implements ITextToSpeechService {
  async generateSpeech(text: string, voiceId: string): Promise<Buffer> {
    // Implementation
  }
  
  async getVoices(): Promise<VoiceOption[]> {
    // Implementation
  }
  
  async getVoicesByAccent(accent: VoiceAccent): Promise<VoiceOption[]> {
    // Implementation
  }
}
```

2. Register in `src/services/textToSpeech/index.ts`

## 🚀 Production Deployment

### Considerations

1. **Storage**: Replace local storage with cloud (AWS S3, GCS)
2. **Queue**: Use Redis/Bull for distributed processing
3. **Database**: Add database for job persistence
4. **CDN**: Serve videos through a CDN
5. **Rate Limiting**: Configure based on your needs
6. **Monitoring**: Add logging (Sentry, DataDog)

### Build & Deploy

```bash
npm run build
npm start
```

## 📊 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/upload` | Upload video file |
| POST | `/api/import-url` | Import video from URL |
| POST | `/api/transcribe` | Transcribe video audio |
| GET | `/api/voices` | Get available voices |
| POST | `/api/preview-voice` | Generate voice preview |
| POST | `/api/generate-dub` | Start dubbing job |
| GET | `/api/job-status/[jobId]` | Get job status |
| GET | `/api/download/[videoId]` | Download dubbed video |
| GET | `/api/video/[videoId]` | Stream original video |

## ⚠️ Known Limitations

- Maximum file size: 500MB (configurable)
- YouTube download may be rate-limited
- Some TTS providers require additional SDK installation
- In-memory job queue loses state on restart

## 📄 License

MIT License - See LICENSE file for details

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Open a Pull Request

## 💬 Support

For issues and questions, please open a GitHub issue.
