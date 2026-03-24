/**
 * AI Processing Service
 * Securely processes voice and facial data using TensorFlow/OpenCV
 * Maintains strict security: decrypt temporarily, process, clear memory
 */

const tf = require('@tensorflow/tfjs');
// const cv = require('@u4/opencv4nodejs'); // TODO: Add OpenCV support with correct package
const fs = require('fs');
const { spawn } = require('child_process');
const path = require('path');
const auditLogger = require('../middleware/auditLogger');
const { encryptData, decryptData } = require('../services/secureFileUpload');

class AIProcessingService {
    constructor() {
        this.models = new Map(); // Cache for loaded models
        this.processingQueue = [];
        this.isProcessing = false;
    }

    /**
     * Load AI models into memory with version control
     */
    async loadModel(modelType, modelPath, version = 'latest') {
        try {
            const modelKey = `${modelType}_${version}`;

            if (this.models.has(modelKey)) {
                return this.models.get(modelKey);
            }

            let model;

            switch (modelType) {
                case 'speech_recognition':
                    model = await this.loadTensorFlowModel(modelPath);
                    break;
                case 'facial_expression_analysis':
                    model = await this.loadOpenCVModel(modelPath);
                    break;
                case 'lip_reading':
                    model = await this.loadTensorFlowModel(modelPath);
                    break;
                case 'articulation_classifier':
                    model = await this.loadTensorFlowModel(modelPath);
                    break;
                default:
                    throw new Error(`Unsupported model type: ${modelType}`);
            }

            // Cache model for future use
            this.models.set(modelKey, model);

            await auditLogger.logEvent(
                null,
                'ai_model_loaded',
                `Model loaded: ${modelType} v${version}`,
                { model_type: modelType, version, model_key: modelKey }
            );

            return model;
        } catch (error) {
            await auditLogger.logThreat(
                null,
                'ai_model_load_failure',
                `Failed to load AI model: ${modelType}`,
                { model_type: modelType, error: error.message }
            );
            throw error;
        }
    }

    /**
     * Load TensorFlow model from encrypted storage
     */
    async loadTensorFlowModel(modelPath) {
        try {
            // Check if model exists
            if (!fs.existsSync(modelPath)) {
                throw new Error(`Model file not found: ${modelPath}`);
            }

            // Load TensorFlow model
            const model = await tf.loadLayersModel(`file://${modelPath}`);

            return {
                framework: 'tensorflow',
                model: model,
                predict: async (inputTensor) => {
                    return model.predict(inputTensor);
                }
            };
        } catch (error) {
            throw new Error(`Failed to load TensorFlow model: ${error.message}`);
        }
    }

    /**
     * Load OpenCV model for facial analysis
     */
    async loadOpenCVModel(modelPath) {
        // OpenCV temporarily disabled - will be re-enabled with proper package
        throw new Error('OpenCV facial analysis temporarily unavailable. Voice analysis still supported.');

        /* TODO: Re-enable when OpenCV package is properly configured
        try {
            // Initialize face detection cascade
            const faceCascade = new cv.CascadeClassifier(cv.HAAR_FRONTALFACE_ALT2);
            
            return {
                framework: 'opencv',
                model: faceCascade,
                detectFaces: (image) => {
                    return faceCascade.detectMultiScale(image);
                }
            };
        } catch (error) {
            throw new Error(`Failed to load OpenCV model: ${error.message}`);
        }
        */
    }

    /**
     * Main AI processing function - maintains security principles
     */
    async processSecurely(encryptedData, dataType, userId, sessionId) {
        let decryptedData = null;
        let tempFilePath = null;

        try {
            await auditLogger.logEvent(
                userId,
                'ai_processing_start',
                `Starting AI processing for ${dataType}`,
                { data_type: dataType, session_id: sessionId }
            );

            // Step 1: Decrypt data temporarily
            decryptedData = await decryptData(encryptedData);

            // Step 2: Create temporary file for processing
            tempFilePath = await this.createTempFile(decryptedData, dataType);

            // Step 3: Process based on data type
            let processingResult;

            switch (dataType) {
                case 'voice_recording':
                    processingResult = await this.processVoiceRecording(tempFilePath, userId);
                    break;
                case 'facial_image':
                    processingResult = await this.processFacialImage(tempFilePath, userId);
                    break;
                case 'video_session':
                    processingResult = await this.processVideoSession(tempFilePath, userId);
                    break;
                default:
                    throw new Error(`Unsupported data type: ${dataType}`);
            }

            // Step 4: Generate structured feedback
            const feedback = await this.generateTherapyFeedback(processingResult, dataType);

            await auditLogger.logEvent(
                userId,
                'ai_processing_complete',
                `AI processing completed for ${dataType}`,
                {
                    data_type: dataType,
                    session_id: sessionId,
                    confidence_score: processingResult.confidence,
                    feedback_generated: feedback.recommendations.length
                }
            );

            return {
                analysis_results: processingResult,
                feedback: feedback,
                processing_metadata: {
                    processing_time: processingResult.processing_time,
                    confidence_score: processingResult.confidence,
                    model_version: processingResult.model_version
                }
            };

        } catch (error) {
            await auditLogger.logThreat(
                userId,
                'ai_processing_error',
                `AI processing failed: ${error.message}`,
                {
                    data_type: dataType,
                    session_id: sessionId,
                    error: error.message
                }
            );
            throw error;
        } finally {
            // Step 5: CRITICAL - Clear all temporary data from memory
            await this.secureCleanup(decryptedData, tempFilePath);
        }
    }

    /**
     * Process voice recordings for speech analysis
     */
    async processVoiceRecording(audioPath, userId) {
        try {
            const startTime = Date.now();

            // Load speech recognition model
            const speechModel = await this.loadModel('speech_recognition',
                path.join(__dirname, '../models/ai_models/speech_recognition.json'));

            // Extract audio features
            const audioFeatures = await this.extractAudioFeatures(audioPath);

            // Perform speech recognition and analysis
            const speechAnalysis = await this.analyzeSpeech(audioFeatures, speechModel);

            // Detect articulation issues
            const articulationAnalysis = await this.analyzeArticulation(audioFeatures);

            // Calculate phoneme accuracy
            const phonemeAccuracy = await this.calculatePhonemeAccuracy(speechAnalysis);

            return {
                type: 'voice_analysis',
                confidence: speechAnalysis.confidence,
                processing_time: Date.now() - startTime,
                model_version: 'speech_v1.2.0',
                results: {
                    speech_recognition: speechAnalysis,
                    articulation: articulationAnalysis,
                    phoneme_accuracy: phonemeAccuracy,
                    overall_score: this.calculateOverallSpeechScore(speechAnalysis, articulationAnalysis)
                }
            };
        } catch (error) {
            throw new Error(`Voice processing failed: ${error.message}`);
        }
    }

    /**
     * Process facial images for expression and lip movement analysis
     */
    async processFacialImage(imagePath, userId) {
        // OpenCV temporarily disabled - will be re-enabled with proper package
        throw new Error('Facial image processing temporarily unavailable. Voice analysis still supported.');

        /* TODO: Re-enable when OpenCV package is properly configured
        try {
            const startTime = Date.now();
            
            // Load image using OpenCV
            const image = cv.imread(imagePath);
            
            // Load facial analysis model
            const faceModel = await this.loadModel('facial_expression_analysis', 
                path.join(__dirname, '../models/ai_models/face_detection.xml'));
            
            // Detect faces
            const faces = faceModel.detectFaces(image.bgrToGray());
            
            if (faces.length === 0) {
                throw new Error('No face detected in image');
            }

            // Analyze facial expressions
            const expressionAnalysis = await this.analyzeFacialExpressions(image, faces);
            
            // Analyze lip movements and mouth shape
            const lipAnalysis = await this.analyzeLipMovements(image, faces);
            
            // Detect facial landmarks for therapy feedback
            const landmarkAnalysis = await this.analyzeFacialLandmarks(image, faces);
            
            return {
                type: 'facial_analysis',
                confidence: Math.min(expressionAnalysis.confidence, lipAnalysis.confidence),
                processing_time: Date.now() - startTime,
                model_version: 'facial_v1.1.0',
                results: {
                    faces_detected: faces.length,
                    expressions: expressionAnalysis,
                    lip_analysis: lipAnalysis,
                    landmarks: landmarkAnalysis,
                    therapy_metrics: this.calculateFacialTherapyMetrics(expressionAnalysis, lipAnalysis)
                }
            };
        } catch (error) {
            throw new Error(`Facial processing failed: ${error.message}`);
        }
        */
    }

    /**
     * Process video sessions for comprehensive analysis
     */
    async processVideoSession(videoPath, userId) {
        try {
            const startTime = Date.now();

            // Extract frames from video
            const frames = await this.extractVideoFrames(videoPath);

            // Process each frame for facial analysis
            const frameAnalyses = [];
            for (const frame of frames) {
                const frameAnalysis = await this.processFacialImage(frame.path, userId);
                frameAnalyses.push({
                    timestamp: frame.timestamp,
                    analysis: frameAnalysis
                });
            }

            // Extract audio track for speech analysis
            const audioPath = await this.extractAudioFromVideo(videoPath);
            const speechAnalysis = await this.processVoiceRecording(audioPath, userId);

            // Combine analyses for comprehensive feedback
            const combinedAnalysis = this.combineVideoAnalyses(frameAnalyses, speechAnalysis);

            return {
                type: 'video_analysis',
                confidence: combinedAnalysis.confidence,
                processing_time: Date.now() - startTime,
                model_version: 'video_v1.0.0',
                results: {
                    frame_count: frames.length,
                    speech_analysis: speechAnalysis,
                    facial_progression: frameAnalyses,
                    combined_metrics: combinedAnalysis
                }
            };
        } catch (error) {
            throw new Error(`Video processing failed: ${error.message}`);
        }
    }

    /**
     * Generate therapy-specific feedback based on AI analysis
     */
    async generateTherapyFeedback(analysisResult, dataType) {
        const feedback = {
            overall_score: 0,
            progress_indicators: [],
            recommendations: [],
            areas_for_improvement: [],
            achievements: [],
            next_session_focus: []
        };

        try {
            switch (dataType) {
                case 'voice_recording':
                    feedback.overall_score = analysisResult.results.overall_score;

                    // Speech-specific feedback
                    if (analysisResult.results.phoneme_accuracy < 0.8) {
                        feedback.areas_for_improvement.push('Phoneme pronunciation clarity');
                        feedback.recommendations.push('Practice individual phoneme sounds');
                    }

                    if (analysisResult.results.articulation.clarity_score > 0.8) {
                        feedback.achievements.push('Excellent articulation clarity');
                    }
                    break;

                case 'facial_image':
                    feedback.overall_score = analysisResult.results.therapy_metrics.overall_score;

                    // Facial therapy feedback
                    if (analysisResult.results.lip_analysis.mouth_opening < 0.6) {
                        feedback.areas_for_improvement.push('Mouth opening for vowel sounds');
                        feedback.recommendations.push('Practice exaggerated mouth movements');
                    }
                    break;

                case 'video_session':
                    feedback.overall_score = analysisResult.results.combined_metrics.overall_score;

                    // Combined feedback
                    feedback.progress_indicators = [
                        'Speech clarity progression tracked',
                        'Facial movement coordination analyzed'
                    ];
                    break;
            }

            // Generate personalized recommendations
            feedback.next_session_focus = this.generateNextSessionFocus(analysisResult);

            return feedback;
        } catch (error) {
            throw new Error(`Feedback generation failed: ${error.message}`);
        }
    }

    /**
     * Extract audio features for speech analysis
     */
    async extractAudioFeatures(audioPath) {
        return new Promise((resolve, reject) => {
            const python = spawn('python', [
                path.join(__dirname, '../python/extract_audio_features.py'),
                audioPath
            ]);

            let output = '';
            python.stdout.on('data', (data) => {
                output += data.toString();
            });

            python.stderr.on('data', (data) => {
                console.error(`Audio feature extraction error: ${data}`);
            });

            python.on('close', (code) => {
                if (code !== 0) {
                    reject(new Error('Audio feature extraction failed'));
                } else {
                    try {
                        resolve(JSON.parse(output));
                    } catch (error) {
                        reject(new Error('Failed to parse audio features'));
                    }
                }
            });
        });
    }

    /**
     * Create temporary file for processing
     */
    async createTempFile(decryptedData, dataType) {
        const tempDir = path.join(__dirname, '../temp');
        if (!fs.existsSync(tempDir)) {
            fs.mkdirSync(tempDir, { recursive: true });
        }

        const timestamp = Date.now();
        const extension = this.getFileExtension(dataType);
        const tempFilePath = path.join(tempDir, `temp_${timestamp}${extension}`);

        fs.writeFileSync(tempFilePath, decryptedData);
        return tempFilePath;
    }

    /**
     * Get appropriate file extension for data type
     */
    getFileExtension(dataType) {
        switch (dataType) {
            case 'voice_recording': return '.wav';
            case 'facial_image': return '.jpg';
            case 'video_session': return '.mp4';
            default: return '.bin';
        }
    }

    /**
     * CRITICAL - Secure cleanup of temporary data
     */
    async secureCleanup(decryptedData, tempFilePath) {
        try {
            // Clear decrypted data from memory (overwrite with zeros)
            if (decryptedData && Buffer.isBuffer(decryptedData)) {
                decryptedData.fill(0);
            }

            // Delete temporary file securely
            if (tempFilePath && fs.existsSync(tempFilePath)) {
                // Overwrite file content before deletion
                const fileSize = fs.statSync(tempFilePath).size;
                const zeros = Buffer.alloc(fileSize, 0);
                fs.writeFileSync(tempFilePath, zeros);
                fs.unlinkSync(tempFilePath);
            }

            // Force garbage collection if available
            if (global.gc) {
                global.gc();
            }

        } catch (error) {
            await auditLogger.logThreat(
                null,
                'secure_cleanup_failure',
                'Failed to securely clean up temporary AI processing data',
                { error: error.message, temp_file: tempFilePath }
            );
        }
    }

    /**
     * Analyze speech for therapy purposes
     */
    async analyzeSpeech(audioFeatures, model) {
        // Placeholder for actual TensorFlow speech analysis
        return {
            transcription: 'Sample transcription',
            confidence: 0.85,
            clarity_score: 0.78,
            pronunciation_errors: [],
            speaking_rate: 145 // words per minute
        };
    }

    /**
     * Analyze articulation patterns
     */
    async analyzeArticulation(audioFeatures) {
        // Placeholder for articulation analysis
        return {
            clarity_score: 0.82,
            articulation_errors: [],
            phoneme_substitutions: {},
            overall_intelligibility: 0.85
        };
    }

    /**
     * Calculate phoneme accuracy
     */
    async calculatePhonemeAccuracy(speechAnalysis) {
        // Placeholder for phoneme accuracy calculation
        return {
            overall_accuracy: 0.83,
            individual_phonemes: {},
            most_problematic: ['th', 'r', 's'],
            strengths: ['m', 'p', 'b']
        };
    }

    /**
     * Calculate overall speech score
     */
    calculateOverallSpeechScore(speechAnalysis, articulationAnalysis) {
        return (speechAnalysis.clarity_score + articulationAnalysis.clarity_score) / 2;
    }

    /**
     * Analyze facial expressions
     */
    async analyzeFacialExpressions(image, faces) {
        // Placeholder for facial expression analysis
        return {
            confidence: 0.88,
            expressions: {
                neutral: 0.6,
                happy: 0.3,
                focused: 0.1
            },
            expression_changes: []
        };
    }

    /**
     * Analyze lip movements
     */
    async analyzeLipMovements(image, faces) {
        // Placeholder for lip movement analysis
        return {
            confidence: 0.85,
            mouth_opening: 0.7,
            lip_shape: 'rounded',
            movement_quality: 'good',
            synchronization_score: 0.82
        };
    }

    /**
     * Analyze facial landmarks
     */
    async analyzeFacialLandmarks(image, faces) {
        // Placeholder for facial landmark analysis
        return {
            landmarks_detected: 68,
            key_points: {},
            symmetry_score: 0.89,
            movement_range: 'adequate'
        };
    }

    /**
     * Calculate facial therapy metrics
     */
    calculateFacialTherapyMetrics(expressionAnalysis, lipAnalysis) {
        return {
            overall_score: (expressionAnalysis.confidence + lipAnalysis.confidence) / 2,
            facial_control: 0.85,
            muscle_coordination: 0.78,
            therapeutic_progress: 'positive'
        };
    }

    /**
     * Generate focus areas for next session
     */
    generateNextSessionFocus(analysisResult) {
        const focus = [];

        // Add specific focus areas based on analysis results
        if (analysisResult.confidence < 0.7) {
            focus.push('Continue basic exercises');
        } else if (analysisResult.confidence > 0.9) {
            focus.push('Advance to complex patterns');
        } else {
            focus.push('Refine current techniques');
        }

        return focus;
    }
}

module.exports = new AIProcessingService();