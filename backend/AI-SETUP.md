# AI Module Setup and Installation Guide

## Overview
This guide covers the complete setup for the AI-powered speech therapy analysis module, including TensorFlow, OpenCV, and Python dependencies for voice and facial analysis.

## Prerequisites

### System Requirements
- Node.js 16.0 or higher
- Python 3.8 or higher
- Git for version control
- MariaDB for database
- At least 4GB RAM for AI processing
- 2GB free disk space for AI models

### Python Installation
1. **Install Python 3.8+** from official Python website
2. **Verify installation:**
   ```powershell
   python --version
   pip --version
   ```
3. **Install virtualenv (recommended):**
   ```powershell
   pip install virtualenv
   ```

## Installation Steps

### 1. Install Node.js Dependencies
```powershell
# Navigate to backend directory
cd "d:\AI-Based Speech Therapy\backend"

# Install Node.js packages including AI dependencies
npm install
```

### 2. Setup Python Environment
```powershell
# Create virtual environment (recommended)
python -m venv ai_env

# Activate virtual environment
# Windows:
.\ai_env\Scripts\activate

# Install Python dependencies
npm run ai:setup:windows
# OR manually:
python -m pip install -r python/requirements.txt
```

### 3. Install System Dependencies

#### Windows Prerequisites:
```powershell
# Install Visual C++ Build Tools (required for OpenCV)
# Download from: https://visualstudio.microsoft.com/visual-cpp-build-tools/

# Install cmake (for OpenCV compilation)
pip install cmake

# Install ffmpeg for video processing
# Download from: https://ffmpeg.org/download.html
# Add ffmpeg to PATH environment variable
```

### 4. Database Setup
The AI module requires additional database tables. Run the server once to auto-create them:
```powershell
npm start
```

The following tables will be created:
- `ai_training_data` - Stores AI training metadata
- `ai_processing_results` - Stores analysis results
- `ai_models` - Tracks AI model versions
- Updated `biometric_data` - Enhanced for AI processing

### 5. Create Model Storage Directory
```powershell
# Create directories for AI models
mkdir models\ai_models

# Create temporary processing directory
mkdir temp
```

## Configuration

### Environment Variables
Add these to your `.env` file:

```env
# AI Processing Configuration
AI_PROCESSING_ENABLED=true
AI_MAX_FILE_SIZE=50MB
AI_TEMP_DIR=./temp
AI_MODELS_DIR=./models/ai_models

# TensorFlow Configuration
TF_CPP_MIN_LOG_LEVEL=2
CUDA_VISIBLE_DEVICES=-1  # Use CPU only (set to 0,1,2... for GPU)

# Python Configuration
PYTHON_PATH=python  # or full path to python executable
```

### AI Model Setup (Placeholder Models)
The system includes placeholder AI models. For production, you'll need actual trained models:

1. **Speech Recognition Model**: TensorFlow model for speech analysis
2. **Facial Expression Model**: OpenCV/TensorFlow for facial feature detection
3. **Lip Reading Model**: Specialized model for lip movement analysis

```powershell
# Download pre-trained models (when available)
# Place them in: ./models/ai_models/
# - speech_recognition.json (TensorFlow model)
# - face_detection.xml (OpenCV cascade)
# - lip_reading_model.h5 (Keras model)
```

## Testing the AI Setup

### 1. Test Python Dependencies
```powershell
# Test audio feature extraction
npm run ai:test

# OR manually test Python integration:
python python/extract_audio_features.py python/test_audio.wav
```

### 2. Test API Endpoints
Start the server and test AI endpoints:
```powershell
npm start
```

Test endpoints:
- `POST /api/v1/ai/analyze/voice` - Voice analysis
- `POST /api/v1/ai/analyze/facial` - Facial analysis  
- `POST /api/v1/ai/analyze/video` - Video analysis
- `GET /api/v1/ai/results/:id` - Get analysis results

### 3. Test with Sample Files
Create test files:
```powershell
# Create test audio file (you'll need actual audio files)
# Place in: ./python/test_audio.wav

# Create test image file
# Place in: ./python/test_image.jpg

# Create test video file
# Place in: ./python/test_video.mp4
```

## Security Features

### 1. Data Encryption
- All biometric data is encrypted with AES-256-GCM
- Temporary decryption only during processing
- Immediate memory cleanup after processing

### 2. Access Control
- Role-based access (patient/therapist/admin)
- JWT authentication required
- Therapist review required for high-stakes analyses

### 3. Audit Logging
- All AI processing activities logged
- Performance metrics tracked
- Security violations monitored

## API Usage Examples

### Voice Analysis
```javascript
const formData = new FormData();
formData.append('voiceRecording', audioFile);
formData.append('session_id', '123');
formData.append('analysis_type', 'pronunciation');

fetch('/api/v1/ai/analyze/voice', {
    method: 'POST',
    headers: {
        'Authorization': 'Bearer ' + jwt_token
    },
    body: formData
});
```

### Facial Analysis
```javascript
const formData = new FormData();
formData.append('facialImage', imageFile);
formData.append('session_id', '123');
formData.append('analysis_type', 'lip_movement');

fetch('/api/v1/ai/analyze/facial', {
    method: 'POST',
    headers: {
        'Authorization': 'Bearer ' + jwt_token
    },
    body: formData
});
```

## Performance Optimization

### 1. Model Caching
- Models are cached in memory after first load
- Automatic model version management
- Background model updates supported

### 2. Processing Queue
- Asynchronous processing for large files
- Queue management for concurrent requests
- Resource allocation optimization

### 3. Memory Management
- Automatic cleanup of temporary data
- Garbage collection optimization
- Memory usage monitoring

## Troubleshooting

### Common Issues

1. **OpenCV Installation Fails**
   ```powershell
   # Install pre-compiled wheels
   pip install opencv-python-headless
   pip install opencv-contrib-python-headless
   ```

2. **TensorFlow CPU Issues**
   ```powershell
   # Force CPU-only TensorFlow
   pip uninstall tensorflow
   pip install tensorflow-cpu
   ```

3. **FFmpeg Not Found**
   ```powershell
   # Install ffmpeg-python
   pip install ffmpeg-python
   
   # Or install system ffmpeg and add to PATH
   ```

4. **Memory Issues During Processing**
   - Reduce file sizes before processing
   - Enable garbage collection: `node --expose-gc server.js`
   - Increase Node.js memory: `node --max-old-space-size=4096 server.js`

### Debug Mode
Enable detailed logging:
```env
NODE_ENV=development
AI_DEBUG=true
TF_CPP_MIN_LOG_LEVEL=0
```

## Production Deployment

### 1. Model Optimization
- Convert models to optimized formats
- Enable GPU acceleration if available
- Implement model quantization for speed

### 2. Scaling Considerations
- Use Redis for session caching
- Implement horizontal scaling for AI processing
- Consider separate AI processing microservice

### 3. Monitoring
- Track processing times
- Monitor memory usage
- Alert on processing failures

## Security Checklist

- [ ] All biometric data encrypted
- [ ] Temporary files securely deleted
- [ ] Access controls properly configured
- [ ] Audit logging enabled
- [ ] HTTPS configured
- [ ] Rate limiting implemented
- [ ] Input validation in place
- [ ] Error messages don't leak sensitive data

## Next Steps

1. **Install actual AI models** for production use
2. **Calibrate AI thresholds** based on user feedback  
3. **Implement model training pipeline** for continuous improvement
4. **Add real-time processing** for live sessions
5. **Integrate with frontend** for seamless user experience

## Support

For technical support:
1. Check logs in audit_logs table
2. Review Node.js console output
3. Check Python script outputs
4. Monitor system resources
5. Review security architecture documentation