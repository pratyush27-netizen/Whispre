import json
import os
import sys

import whisper
from whisper.tokenizer import LANGUAGES


def main():
    if len(sys.argv) < 2:
        print(json.dumps({"error": "Missing audio file path."}))
        sys.exit(1)

    audio_path = sys.argv[1]
    model_name = os.environ.get("WHISPER_MODEL", "tiny")
    should_translate = os.environ.get("WHISPER_TRANSLATE_TO_ENGLISH", "true").lower() == "true"

    try:
        model = whisper.load_model(model_name)
        result = model.transcribe(audio_path, fp16=False, task="transcribe")
        transcript = (result.get("text") or "").strip()
        language_code = result.get("language") or "unknown"
        language_name = LANGUAGES.get(language_code, language_code).title()
        translation = ""

        if should_translate and transcript and language_code != "en":
            translated_result = model.transcribe(
                audio_path,
                fp16=False,
                task="translate",
                language=language_code,
            )
            translation = (translated_result.get("text") or "").strip()

        print(
            json.dumps(
                {
                    "transcript": transcript,
                    "languageCode": language_code,
                    "languageName": language_name,
                    "translation": translation,
                },
                ensure_ascii=False,
            )
        )
    except Exception as error:
        print(json.dumps({"error": str(error)}))
        sys.exit(1)


if __name__ == "__main__":
    main()
