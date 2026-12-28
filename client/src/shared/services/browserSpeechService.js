let transcriberPromise;

export async function transcribeBrowserAudio(audioBlob, languageCode) {
  if (!transcriberPromise) {
    const { pipeline } = await import('@huggingface/transformers');
    transcriberPromise = pipeline('automatic-speech-recognition', 'Xenova/whisper-tiny', {
      dtype: 'q8',
      device: 'wasm',
    });
  }

  const transcriber = await transcriberPromise;
  const { load_audio } = await import('@huggingface/transformers');
  const audioUrl = URL.createObjectURL(audioBlob);
  const language = languageCode.split('-')[0].toLowerCase();
  try {
    const audio = await load_audio(audioUrl, 16000);
    const result = await transcriber(audio, {
      language,
      task: 'transcribe',
      repetition_penalty: 1.2,
      no_repeat_ngram_size: 2,
    });
    return result?.text?.trim() || '';
  } finally {
    URL.revokeObjectURL(audioUrl);
  }
}
