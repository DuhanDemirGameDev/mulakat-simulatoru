"""Konuşma kütüphaneleri bu bilgisayarda yalnız kurulu değil, gerçekten çalışıyor mu?"""

import librosa
import numpy as np

SAMPLE_RATE = 16_000
TONE = (0.3 * np.sin(2 * np.pi * 200 * np.arange(SAMPLE_RATE) / SAMPLE_RATE)).astype(np.float32)


def test_librosa_measures_rms() -> None:
    rms = librosa.feature.rms(y=TONE)
    # Sinüsün RMS değeri genlik / karekök(2)
    assert np.isclose(np.median(rms), 0.3 / np.sqrt(2), atol=0.01)


def test_librosa_measures_pitch() -> None:
    pitch, voiced, _ = librosa.pyin(TONE, fmin=65, fmax=400, sr=SAMPLE_RATE)
    assert np.isclose(np.median(pitch[voiced]), 200, atol=2)


def test_azure_speech_native_library_loads() -> None:
    import azure.cognitiveservices.speech as speech

    # Yerel nesne oluşur, ağ isteği yapılmaz.
    config = speech.SpeechConfig(subscription="0" * 32, region="westeurope")
    config.speech_recognition_language = "tr-TR"
    assert config.speech_recognition_language == "tr-TR"
