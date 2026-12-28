let generatorPromise;

const LANGUAGE_NAMES = {
  'en-IN': 'English',
  'hi-IN': 'Hindi',
  'kn-IN': 'Kannada',
};

export async function answerOpenQuestion(question, languageCode) {
  if (!generatorPromise) {
    const { pipeline } = await import('@huggingface/transformers');
    generatorPromise = pipeline(
      'text-generation',
      'onnx-community/Qwen3-0.6B-ONNX',
      { dtype: 'q4', device: 'wasm' }
    );
  }

  const generator = await generatorPromise;
  const languageName = LANGUAGE_NAMES[languageCode] || 'English';
  const messages = [
    {
      role: 'system',
      content:
        `You are KrishiBazaar's helpful voice assistant. Answer in ${languageName}. ` +
        'Keep answers short, practical, and accurate. For registration, explain ' +
        'that users choose Farmer to sell crops or Customer to buy crops, then enter ' +
        'the requested details and review before submitting. Never invent account, price, or order data.',
    },
    { role: 'user', content: question },
  ];

  const output = await generator(messages, {
    max_new_tokens: 180,
    do_sample: false,
    return_full_text: false,
  });
  const generated = output?.[0]?.generated_text;
  const answer = Array.isArray(generated)
    ? generated.at(-1)?.content
    : generated;

  return (answer || '')
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .replace(/^\s*(assistant|answer)\s*[:\-]\s*/i, '')
    .trim();
}
