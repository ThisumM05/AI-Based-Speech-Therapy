"""
Whisper-based Pronunciation Scoring for Speech Therapy
-------------------------------------------------------
Usage:
    python score_pronunciation.py <audio_path> <target_phrase...>

Transcribes the audio with OpenAI Whisper (local, offline, free) and
computes a 0-100 accuracy score by comparing the transcript against the
target phrase using Levenshtein distance.  Combines text accuracy with
librosa audio-quality features for a more robust composite score.

Output: JSON to stdout
    {
        "score": 0-100,
        "transcript": "...",
        "target_phrase": "...",
        "text_accuracy": 0-100,
        "speech_ratio": 0-100,
        "pitch_stability": 0-100,
        "issues": [...],
        "engine": "whisper_base"
    }

Install deps once:
    pip install openai-whisper librosa soundfile numpy
"""

import sys
import json
import os
import numpy as np
import warnings
warnings.filterwarnings("ignore")


# ── Levenshtein distance ────────────────────────────────────────────────────
def levenshtein(s1: str, s2: str) -> float:
    """Return normalised edit distance in [0, 1] (0 = identical)."""
    s1 = s1.lower().strip()
    s2 = s2.lower().strip()
    if s1 == s2:
        return 0.0
    if not s1 or not s2:
        return 1.0
    m, n = len(s1), len(s2)
    dp = list(range(n + 1))
    for i in range(1, m + 1):
        prev = dp[:]
        dp[0] = i
        for j in range(1, n + 1):
            if s1[i - 1] == s2[j - 1]:
                dp[j] = prev[j - 1]
            else:
                dp[j] = 1 + min(prev[j], dp[j - 1], prev[j - 1])
    return dp[n] / max(m, n)


# ── Main scoring ────────────────────────────────────────────────────────────
def score_pronunciation(audio_path: str, target_phrase: str) -> dict:
    try:
        import whisper
        import librosa

        # ── 1. Transcription ────────────────────────────────────────────────
        # "base" model = ~140 MB, runs locally in ~3-10 s on CPU
        # Switch to "small" or "medium" for higher accuracy at cost of speed
        model = whisper.load_model("base")
        result = model.transcribe(audio_path, language="en", fp16=False)
        transcript = result.get("text", "").strip()

        # ── 2. Text accuracy (vs target phrase) ─────────────────────────────
        edit_dist = levenshtein(transcript, target_phrase)
        text_accuracy = max(0.0, 1.0 - edit_dist)   # 0-1

        # ── 3. Audio quality features via librosa ───────────────────────────
        y, sr = librosa.load(audio_path, sr=22050)

        # Speech ratio — what fraction of the recording has voice energy
        rms = librosa.feature.rms(y=y)[0]
        silence_ratio = float(np.sum(rms < 0.01) / max(len(rms), 1))
        speech_ratio = max(0.0, 1.0 - silence_ratio)           # 0-1

        # Pitch stability — low std dev relative to range = steady tone
        pitches, mags = librosa.piptrack(y=y, sr=sr, hop_length=512)
        voiced_pitches = pitches[mags > 0.1]
        if len(voiced_pitches) > 5:
            pitch_stability = max(
                0.0, 1.0 - min(1.0, float(np.std(voiced_pitches)) / 300.0))
        else:
            pitch_stability = 0.5                               # neutral if too few frames

        # Energy level — should exceed minimum threshold
        energy_score = min(1.0, float(np.mean(rms)) / 0.05)    # 0-1

        # ── 4. Composite score ───────────────────────────────────────────────
        # Weights:  65% transcription accuracy | 20% speech ratio
        #           10% pitch stability        |  5% energy
        # BUT: If text accuracy is very low, cap the max possible score
        composite = (
            text_accuracy * 0.65 +
            speech_ratio * 0.20 +
            pitch_stability * 0.10 +
            energy_score * 0.05
        )

        # CRITICAL: If pronunciation is terrible, other factors shouldn't compensate
        # If text_accuracy < 30%, max score is 40%
        # If text_accuracy < 50%, max score is 60%
        if text_accuracy < 0.30:
            composite = min(composite, 0.40)
        elif text_accuracy < 0.50:
            composite = min(composite, 0.60)

        score = round(min(100.0, max(0.0, composite * 100)), 1)

        # ── 5. Specific feedback issues ─────────────────────────────────────
        issues = []
        if text_accuracy < 0.50:
            issues.append(
                "pronunciation clarity needs significant improvement")
        elif text_accuracy < 0.80:
            issues.append("some phonemes are unclear")
        if silence_ratio > 0.50:
            issues.append(
                "long pauses detected — try to speak more continuously")
        if pitch_stability < 0.45:
            issues.append(
                "unstable pitch or tone — focus on steady breath support")
        if energy_score < 0.30:
            issues.append("voice too quiet — move closer to the microphone")
        if not transcript:
            issues.append("no speech detected in recording")

        return {
            "score":           score,
            "transcript":      transcript,
            "target_phrase":   target_phrase,
            "text_accuracy":   round(text_accuracy * 100, 1),
            "speech_ratio":    round(speech_ratio * 100, 1),
            "pitch_stability": round(pitch_stability * 100, 1),
            "energy_score":    round(energy_score * 100, 1),
            "issues":          issues,
            "engine":          "whisper_base"
        }

    except ImportError as e:
        return {
            "error": f"Missing dependency: {e}. Run: pip install openai-whisper librosa soundfile numpy",
            "install_hint": "pip install openai-whisper librosa soundfile numpy"
        }
    except Exception as e:
        return {"error": str(e)}


# ── Entry point ─────────────────────────────────────────────────────────────
def main():
    if len(sys.argv) < 3:
        print(json.dumps({
            "error": "Usage: python score_pronunciation.py <audio_path> <target phrase words...>"
        }))
        sys.exit(1)

    audio_path = sys.argv[1]
    target_phrase = " ".join(sys.argv[2:])

    if not os.path.exists(audio_path):
        print(json.dumps({"error": f"Audio file not found: {audio_path}"}))
        sys.exit(1)

    result = score_pronunciation(audio_path, target_phrase)
    print(json.dumps(result, ensure_ascii=True))


if __name__ == "__main__":
    main()
