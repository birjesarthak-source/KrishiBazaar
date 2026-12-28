/**
 * Centralized language configuration for the KrishiBazaar Multilingual Voice Assistant.
 * Supports English (India), Hindi (Devanagari), and Kannada.
 */
export const VOICE_LANGUAGES = [
  {
    code: 'en-IN',
    shortLabel: 'EN',
    label: 'English',
    nativeLabel: 'English (India)',
    fallbackLocales: ['en-IN', 'en-GB', 'en-US', 'en'],
    speechRate: 0.94,
    samplePrompts: [
      "Show today's tomato price",
      'List available crops',
      'Open analytics dashboard',
    ],
    labels: {
      title: 'Krishi Voice Assistant',
      subtitle: 'Speak or type in English, Hindi, or Kannada',
      placeholder: 'Ask about crop prices, listings, or navigation...',
      listening: 'Listening… speak now',
      processing: 'Checking live KrishiBazaar data…',
      speaking: 'Speaking response…',
      idle: 'Tap mic or type a command',
      error: 'Could not complete request',
      send: 'Send',
      stopSpeaking: 'Stop',
      retry: 'Retry',
      clearChat: 'Clear',
      playAudio: 'Play',
      micPermissionDenied:
        'Microphone permission denied. Please allow microphone access in your browser settings and try again.',
      unsupportedBrowser:
        'Voice recognition is not supported in this browser. Please use Chrome/Edge or type your message below.',
      noVoiceInstalled:
        'No browser voice is installed for this language. Text response is shown; enable the optional voice-ai-service for neural audio.',
      networkError:
        'Unable to reach KrishiBazaar server. Check that the backend is running and try again.',
      emptyChat:
        'Ask for live mandi prices, available Karnataka crops, or navigate dashboards using voice or text.',
      settings: 'Voice Settings',
      voiceLabel: 'Spoken voice',
      rateLabel: 'Speed',
      autoSpeak: 'Auto-speak replies',
      close: 'Close',
    },
  },
  {
    code: 'hi-IN',
    shortLabel: 'हिं',
    label: 'Hindi',
    nativeLabel: 'हिन्दी (भारत)',
    fallbackLocales: ['hi-IN', 'hi'],
    speechRate: 0.92,
    samplePrompts: [
      'आज टमाटर का भाव बताओ',
      'प्याज की कीमत क्या है',
      'उपलब्ध फसलें दिखाओ',
    ],
    labels: {
      title: 'कृषि वॉइस सहायक',
      subtitle: 'हिन्दी, अंग्रेज़ी या कन्नड़ में बोलें या लिखें',
      placeholder: 'फसल के भाव, लिस्टिंग या डैशबोर्ड के बारे में पूछें...',
      listening: 'सुन रहे हैं… कृपया बोलें',
      processing: 'ताज़ा कृषि बाज़ार डेटा जाँच रहे हैं…',
      speaking: 'उत्तर सुनाया जा रहा है…',
      idle: 'माइक दबाएँ या संदेश लिखें',
      error: 'अनुरोध पूरा नहीं हो सका',
      send: 'भेजें',
      stopSpeaking: 'रोकें',
      retry: 'पुनः प्रयास',
      clearChat: 'साफ़ करें',
      playAudio: 'सुनें',
      micPermissionDenied:
        'माइक्रोफ़ोन की अनुमति नहीं मिली। ब्राउज़र सेटिंग में माइक्रोफ़ोन सक्षम करें और दोबारा प्रयास करें।',
      unsupportedBrowser:
        'इस ब्राउज़र में वॉइस पहचान उपलब्ध नहीं है। कृपया Chrome/Edge का उपयोग करें या नीचे लिखें।',
      noVoiceInstalled:
        'इस भाषा के लिए ब्राउज़र में वॉइस उपलब्ध नहीं है। लिखित उत्तर दिखाया गया है; न्यूरल ऑडियो के लिए voice-ai-service चालू करें।',
      networkError:
        'सर्वर से संपर्क नहीं हो पा रहा है। कृपया जाँचें कि बैकएंड चालू है।',
      emptyChat:
        'बोलकर या लिखकर आज के मंडी भाव, उपलब्ध फसलें या डैशबोर्ड नेविगेशन पूछें।',
      settings: 'वॉइस सेटिंग्स',
      voiceLabel: 'आवाज़ चुनें',
      rateLabel: 'गति',
      autoSpeak: 'उत्तर स्वतः बोलें',
      close: 'बंद करें',
    },
  },
  {
    code: 'kn-IN',
    shortLabel: 'ಕನ್ನಡ',
    label: 'Kannada',
    nativeLabel: 'ಕನ್ನಡ (ಭಾರತ)',
    fallbackLocales: ['kn-IN', 'kn'],
    speechRate: 0.9,
    samplePrompts: [
      'ಇಂದಿನ ಟೊಮೇಟೊ ಬೆಲೆ ಎಷ್ಟು?',
      'ಈರುಳ್ಳಿ ಬೆಲೆ ತಿಳಿಸಿ',
      'ಲಭ್ಯವಿರುವ ಬೆಳೆಗಳನ್ನು ತೋರಿಸಿ',
    ],
    labels: {
      title: 'ಕೃಷಿ ಧ್ವನಿ ಸಹಾಯಕ',
      subtitle: 'ಕನ್ನಡ, ಹಿಂದಿ ಅಥವಾ ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ಮಾತನಾಡಿ ಅಥವಾ ಟೈಪ್ ಮಾಡಿ',
      placeholder: 'ಬೆಳೆ ಬೆಲೆ, ಲಿಸ್ಟಿಂಗ್ ಅಥವಾ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ಬಗ್ಗೆ ಕೇಳಿ...',
      listening: 'ಆಲಿಸುತ್ತಿದೆ… ಈಗ ಮಾತನಾಡಿ',
      processing: 'ಕೃಷಿಬಜಾರ್ ನೈಜ ಡೇಟಾ ಪರಿಶೀಲಿಸುತ್ತಿದೆ…',
      speaking: 'ಉತ್ತರ ಓದಲಾಗುತ್ತಿದೆ…',
      idle: 'ಮೈಕ್ ಒತ್ತಿ ಅಥವಾ ಸಂದೇಶ ಟೈಪ್ ಮಾಡಿ',
      error: 'ವಿನಂತಿಯನ್ನು ಪೂರ್ಣಗೊಳಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ',
      send: 'ಕಳುಹಿಸಿ',
      stopSpeaking: 'ನಿಲ್ಲಿಸಿ',
      retry: 'ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ',
      clearChat: 'ತೆರವುಗೊಳಿಸಿ',
      playAudio: 'ಕೇಳಿ',
      micPermissionDenied:
        'ಮೈಕ್ರೋಫೋನ್ ಅನುಮತಿ ನಿರಾಕರಿಸಲಾಗಿದೆ. ಬ್ರೌಸರ್ ಸೆಟ್ಟಿಂಗ್ಸ್‌ನಲ್ಲಿ ಮೈಕ್ರೋಫೋನ್ ಅನುಮತಿಸಿ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
      unsupportedBrowser:
        'ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಧ್ವನಿ ಗುರುತಿಸುವಿಕೆ ಲಭ್ಯವಿಲ್ಲ. ದಯವಿಟ್ಟು Chrome/Edge ಬಳಸಿ ಅಥವಾ ಕೆಳಗೆ ಟೈಪ್ ಮಾಡಿ.',
      noVoiceInstalled:
        'ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಕನ್ನಡ ಧ್ವನಿ ಇನ್‌ಸ್ಟಾಲ್ ಆಗಿಲ್ಲ. ಕನ್ನಡ ಪಠ್ಯ ಉತ್ತರ ತೋರಿಸಲಾಗಿದೆ; ನೈಜ ಕನ್ನಡ ಧ್ವನಿಗಾಗಿ ಐಚ್ಛಿಕ voice-ai-service (edge-tts) ಚಾಲನೆ ಮಾಡಿ.',
      networkError:
        'ಕೃಷಿಬಜಾರ್ ಸರ್ವರ್ ಸಂಪರ್ಕಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ಬ್ಯಾಕೆಂಡ್ ಚಾಲನೆಯಲ್ಲಿದೆಯೇ ಎಂದು ಪರಿಶೀಲಿಸಿ.',
      emptyChat:
        'ಧ್ವನಿ ಅಥವಾ ಪಠ್ಯದ ಮೂಲಕ ಇಂದಿನ ಮಂಡಿ ಬೆಲೆ, ಲಭ್ಯವಿರುವ ಬೆಳೆಗಳು ಅಥವಾ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ಮಾಹಿತಿ ಕೇಳಿ.',
      settings: 'ಧ್ವನಿ ಸೆಟ್ಟಿಂಗ್ಸ್',
      voiceLabel: 'ಧ್ವನಿ ಆಯ್ಕೆ',
      rateLabel: 'ವೇಗ',
      autoSpeak: 'ಉತ್ತರವನ್ನು ತಾನೇ ಓದಿ',
      close: 'ಮುಚ್ಚಿ',
    },
  },
];

export const DEFAULT_VOICE_LANGUAGE = 'en-IN';

export function getVoiceLanguage(code) {
  return (
    VOICE_LANGUAGES.find((l) => l.code === code) ||
    VOICE_LANGUAGES.find((l) => l.code === DEFAULT_VOICE_LANGUAGE)
  );
}
