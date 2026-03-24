"""
Audio Feature Extraction for Speech Therapy
Extracts relevant audio features for speech analysis using librosa
"""

import sys
import json
import numpy as np
import librosa
import librosa.display
import warnings

# Suppress warnings for cleaner output
warnings.filterwarnings("ignore")


def extract_audio_features(audio_path):
    """
    Extract comprehensive audio features for speech therapy analysis
    """
    try:
        # Load audio file
        y, sr = librosa.load(audio_path, sr=22050)

        # Basic audio properties
        duration = librosa.duration(y=y, sr=sr)

        # Extract MFCCs (Mel-frequency cepstral coefficients)
        mfccs = librosa.feature.mfcc(y=y, sr=sr, n_mfcc=13)
        mfcc_mean = np.mean(mfccs, axis=1).tolist()
        mfcc_std = np.std(mfccs, axis=1).tolist()

        # Extract spectral features
        spectral_centroids = librosa.feature.spectral_centroid(y=y, sr=sr)[0]
        spectral_rolloff = librosa.feature.spectral_rolloff(y=y, sr=sr)[0]
        spectral_bandwidth = librosa.feature.spectral_bandwidth(y=y, sr=sr)[0]

        # Extract zero crossing rate
        zcr = librosa.feature.zero_crossing_rate(y)[0]

        # Extract chroma features
        chroma = librosa.feature.chroma_stft(y=y, sr=sr)
        chroma_mean = np.mean(chroma, axis=1).tolist()

        # Extract tempo and rhythm features
        tempo, beats = librosa.beat.beat_track(y=y, sr=sr)

        # Extract formant-related features for speech therapy
        # Fundamental frequency (F0)
        f0 = librosa.fft_frequencies(sr=sr)

        # Energy and power features
        rms_energy = librosa.feature.rms(y=y)[0]

        # Voice activity detection features
        frame_length = 2048
        hop_length = 512

        # Calculate pitch features
        pitches, magnitudes = librosa.piptrack(
            y=y, sr=sr, hop_length=hop_length)

        # Extract onset features
        onset_frames = librosa.onset.onset_detect(
            y=y, sr=sr, hop_length=hop_length)
        onset_times = librosa.frames_to_time(
            onset_frames, sr=sr, hop_length=hop_length)

        # Compile all features
        features = {
            'basic_properties': {
                'duration': float(duration),
                'sample_rate': int(sr),
                'audio_length': len(y),
                'tempo': float(tempo) if tempo is not None else 0.0
            },
            'spectral_features': {
                'mfcc_mean': mfcc_mean,
                'mfcc_std': mfcc_std,
                'spectral_centroid_mean': float(np.mean(spectral_centroids)),
                'spectral_centroid_std': float(np.std(spectral_centroids)),
                'spectral_rolloff_mean': float(np.mean(spectral_rolloff)),
                'spectral_rolloff_std': float(np.std(spectral_rolloff)),
                'spectral_bandwidth_mean': float(np.mean(spectral_bandwidth)),
                'spectral_bandwidth_std': float(np.std(spectral_bandwidth)),
                'zero_crossing_rate_mean': float(np.mean(zcr)),
                'zero_crossing_rate_std': float(np.std(zcr))
            },
            'harmonic_features': {
                'chroma_mean': chroma_mean,
                'rms_energy_mean': float(np.mean(rms_energy)),
                'rms_energy_std': float(np.std(rms_energy))
            },
            'rhythm_features': {
                'tempo': float(tempo) if tempo is not None else 0.0,
                'beat_count': len(beats),
                'onset_count': len(onset_frames),
                'onset_times': onset_times.tolist()[:10]  # First 10 onsets
            },
            'speech_specific': {
                'fundamental_frequency_range': [float(f0.min()), float(f0.max())],
                'pitch_variation': float(np.std(pitches[pitches > 0])) if len(pitches[pitches > 0]) > 0 else 0.0,
                'voice_segments': detect_voice_segments(y, sr),
                'silence_ratio': calculate_silence_ratio(y, sr)
            }
        }

        return features

    except Exception as e:
        return {'error': str(e)}


def detect_voice_segments(y, sr, threshold=0.01):
    """
    Detect voice segments in audio for speech therapy analysis
    """
    # Calculate RMS energy
    frame_length = 2048
    hop_length = 512
    rms = librosa.feature.rms(
        y=y, frame_length=frame_length, hop_length=hop_length)[0]

    # Detect voice activity
    voice_frames = rms > threshold

    # Convert to time segments
    times = librosa.frames_to_time(
        np.arange(len(voice_frames)), sr=sr, hop_length=hop_length)

    # Find continuous voice segments
    voice_segments = []
    start_time = None

    for i, is_voice in enumerate(voice_frames):
        if is_voice and start_time is None:
            start_time = times[i]
        elif not is_voice and start_time is not None:
            voice_segments.append([float(start_time), float(times[i])])
            start_time = None

    # Handle case where voice continues to end
    if start_time is not None:
        voice_segments.append([float(start_time), float(times[-1])])

    return voice_segments


def calculate_silence_ratio(y, sr, threshold=0.01):
    """
    Calculate the ratio of silence to voice in the audio
    """
    rms = librosa.feature.rms(y=y)[0]
    silence_frames = np.sum(rms < threshold)
    total_frames = len(rms)

    return float(silence_frames / total_frames) if total_frames > 0 else 1.0


def main():
    if len(sys.argv) != 2:
        print(json.dumps(
            {'error': 'Usage: python extract_audio_features.py <audio_file_path>'}))
        sys.exit(1)

    audio_path = sys.argv[1]
    features = extract_audio_features(audio_path)

    # Output features as JSON
    print(json.dumps(features, indent=2))


if __name__ == '__main__':
    main()
