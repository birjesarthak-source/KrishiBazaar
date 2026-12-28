/**
 * Localization strings and SpeechSynthesis voice selector for KrishiBazaar Voice Assistant.
 * Supports English (en-IN), Hindi (hi-IN), and Kannada (kn-IN).
 */

export const VOICE_MESSAGES = {
  'en-IN': {
    title: 'Voice Assistant',
    statusReady: 'Ready',
    statusListening: 'Listening',
    statusSpeaking: 'Speaking',
    langLabel: 'Language',
    placeholder: 'Type or tap mic...',
    welcome: 'Hi! Tap the mic or choose a quick action to search crops, check prices, or open analytics.',
    cleared: 'Conversation cleared. Tap the mic or pick a quick action.',
    noSpeech: 'No speech detected. Tap the mic and speak clearly into your microphone.',
    micDenied: 'Microphone permission denied. Click the lock icon in your browser address bar to allow microphone access.',
    noMic: 'No microphone detected. Please check your mic connection and sound settings.',
    networkErr: 'Voice service needs an internet connection (and works best in Chrome or Edge).',
    offlineFallback:
      'Live backend data is unavailable. I can still open the marketplace, analytics, registration, or login pages.',
    genericErr: 'Could not recognize speech. Please try again or type your command.',
    startErr: 'Could not start microphone. Please refresh the page or try again in Chrome/Edge.',
    unsupported: 'Voice recognition is not supported in this browser. Please use Chrome/Edge or type below.',
    unknown: (text) => `Sorry, I did not understand "${text}". Try "Show tomatoes", "Open analytics", or "Price of tomato".`,
    navMarketplace: 'Opening the crop marketplace.',
    navAnalytics: 'Opening the agricultural analytics dashboard.',
    navDemand: 'Opening crop demand analytics.',
    navFarmerReg: 'Opening farmer registration. Please review your details before submitting.',
    navCustomerReg: 'Opening customer registration.',
    navFarmerDash: 'Opening your farmer dashboard.',
    navAddCrop: 'Opening the add crop listing page.',
    navCustomerDash: 'Opening your customer dashboard.',
    navLogin: 'Opening the login page.',
    navHome: 'Navigating to KrishiBazaar home.',
    roleLoginRequired: (role) => `Please sign in as a ${role.toLowerCase()} first to open this section.`,
    roleRestricted: (role) => `This area is only available for ${role.toLowerCase()} accounts.`,
    searching: (crop, state) => `Showing ${crop || 'crops'}${state ? ` in ${state}` : ''} in the marketplace.`,
    priceListing: (crop, avg, unit, count) =>
      `Farmers list ${crop} at ₹${avg}/${unit} on average (${count} listing${count > 1 ? 's' : ''}).`,
    priceMandi: (market, price, unit) =>
      `Reference ${market} mandi rate is ₹${price}/${unit}.`,
    priceNone: (crop) => `No live price records found for ${crop}. Opening marketplace search.`,
    priceErr: (crop) => `Unable to fetch the price for ${crop} right now. Please try again.`,
    topDemand: (crop, enquiries, searches) =>
      `${crop} leads demand with ${enquiries} enquiries and ${searches} searches.`,
    fillPrompt: (field, value) => `Fill "${field}" with "${value}"? Forms are never auto-submitted without your review.`,
    fillSpeak: (field, value) => `Please confirm filling ${field} with ${value}.`,
    fillDone: (field) => `Filled ${field}. Please review before submitting.`,
    confirm: 'Confirm',
    cancel: 'Cancel',
    noVoiceHint: (langLabel) => `No ${langLabel} voice is installed on this device; showing text reply.`,
  },
  'hi-IN': {
    title: 'वॉइस असिस्टेंट',
    statusReady: 'तैयार',
    statusListening: 'सुन रहा हूँ',
    statusSpeaking: 'बोल रहा हूँ',
    langLabel: 'भाषा',
    placeholder: 'लिखें या माइक दबाएं...',
    welcome: 'नमस्ते! फसलें खोजने, दाम जानने या विश्लेषण देखने के लिए माइक दबाएं या नीचे विकल्प चुनें।',
    cleared: 'बातचीत साफ कर दी गई है। माइक दबाएं या नया निर्देश दें।',
    noSpeech: 'कोई आवाज़ नहीं सुनी गई। कृपया माइक दबाकर साफ बोलें।',
    micDenied: 'माइक्रोफ़ोन की अनुमति नहीं मिली। ब्राउज़र एड्रेस बार से माइक को Allow करें।',
    noMic: 'माइक्रोफ़ोन नहीं मिला। कृपया अपने माइक कनेक्शन की जांच करें।',
    networkErr: 'आवाज़ पहचानने के लिए इंटरनेट कनेक्शन आवश्यक है (Chrome या Edge उपयोग करें)।',
    offlineFallback:
      'लाइव बैकएंड डेटा उपलब्ध नहीं है। मैं फिर भी बाज़ार, विश्लेषण, पंजीकरण या लॉगिन पेज खोल सकता हूँ।',
    genericErr: 'आवाज़ समझ नहीं आई। कृपया फिर से कोशिश करें या नीचे लिखें।',
    startErr: 'माइक्रोफ़ोन शुरू नहीं हो सका। पेज रिफ्रेश करके फिर से कोशिश करें।',
    unsupported: 'इस ब्राउज़र में वॉइस सुविधा उपलब्ध नहीं है। कृपया Chrome/Edge उपयोग करें या नीचे लिखें।',
    unknown: (text) => `माफ़ कीजिए, "${text}" समझ नहीं आया। "टमाटर दिखाओ", "टमाटर का दाम" या "बाजार खोलो" कहकर देखें।`,
    navMarketplace: 'फसल बाज़ार खोल रहा हूँ।',
    navAnalytics: 'कृषि विश्लेषण डैशबोर्ड खोल रहा हूँ।',
    navDemand: 'फसल मांग विश्लेषण खोल रहा हूँ।',
    navFarmerReg: 'किसान पंजीकरण पेज खोल रहा हूँ। जमा करने से पहले जानकारी जांच लें।',
    navCustomerReg: 'ग्राहक पंजीकरण पेज खोल रहा हूँ।',
    navFarmerDash: 'आपका किसान डैशबोर्ड खोल रहा हूँ।',
    navAddCrop: 'नई फसल जोड़ने का पेज खोल रहा हूँ।',
    navCustomerDash: 'आपका ग्राहक डैशबोर्ड खोल रहा हूँ।',
    navLogin: 'लॉगिन पेज खोल रहा हूँ।',
    navHome: 'कृषिबाज़ार होम पेज पर जा रहा हूँ।',
    roleLoginRequired: (role) => `कृपया पहले ${role === 'FARMER' ? 'किसान' : 'ग्राहक'} के रूप में लॉगिन करें।`,
    roleRestricted: (role) => `यह अनुभाग केवल ${role === 'FARMER' ? 'किसान' : 'ग्राहक'} खातों के लिए उपलब्ध है।`,
    searching: (crop, state) => `बाज़ार में ${crop || 'फसलें'}${state ? ` (${state})` : ''} दिखा रहा हूँ।`,
    priceListing: (crop, avg, unit, count) =>
      `किसानों ने ${crop} की औसत कीमत ₹${avg} प्रति ${unit} रखी है (${count} लिस्टिंग)।`,
    priceMandi: (market, price, unit) =>
      `संदर्भ मंडी ${market} में भाव ₹${price} प्रति ${unit} है।`,
    priceNone: (crop) => `${crop} के लिए अभी कोई भाव नहीं मिला। बाज़ार खोज खोल रहा हूँ।`,
    priceErr: (crop) => `अभी ${crop} का भाव प्राप्त नहीं हो सका। कृपया पुनः प्रयास करें।`,
    topDemand: (crop, enquiries, searches) =>
      `${crop} की मांग सबसे अधिक है: ${enquiries} पूछताछ और ${searches} खोज।`,
    fillPrompt: (field, value) => `क्या "${field}" में "${value}" भरें? फ़ॉर्म अपने आप जमा नहीं किया जाता।`,
    fillSpeak: (field, value) => `कृपया ${field} में ${value} भरने की पुष्टि करें।`,
    fillDone: (field) => `${field} भर दिया गया है। जमा करने से पहले कृपया जांच लें।`,
    confirm: 'पुष्टि करें',
    cancel: 'रद्द करें',
    noVoiceHint: () => 'इस डिवाइस पर हिंदी आवाज़ उपलब्ध नहीं है; उत्तर टेक्स्ट में दिखाया जा रहा है।',
  },
  'kn-IN': {
    title: 'ಧ್ವನಿ ಸಹಾಯಕ',
    statusReady: 'ಸಿದ್ಧವಾಗಿದೆ',
    statusListening: 'ಆಲಿಸುತ್ತಿದೆ',
    statusSpeaking: 'ಮಾತನಾಡುತ್ತಿದೆ',
    langLabel: 'ಭಾಷೆ',
    placeholder: 'ಬರೆಯಿರಿ ಅಥವಾ ಮೈಕ್ ಒತ್ತಿ...',
    welcome: 'ನಮಸ್ಕಾರ! ಬೆಳೆಗಳನ್ನು ಹುಡುಕಲು, ಬೆಲೆ ತಿಳಿಯಲು ಅಥವಾ ವಿಶ್ಲೇಷಣೆ ನೋಡಲು ಮೈಕ್ ಒತ್ತಿ.',
    cleared: 'ಸಂಭಾಷಣೆಯನ್ನು ತೆರವುಗೊಳಿಸಲಾಗಿದೆ. ಮೈಕ್ ಒತ್ತಿ ಅಥವಾ ಆಯ್ಕೆ ಮಾಡಿ.',
    noSpeech: 'ಯಾವುದೇ ಧ್ವನಿ ಕೇಳಿಸಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮೈಕ್ ಒತ್ತಿ ಸ್ಪಷ್ಟವಾಗಿ ಮಾತನಾಡಿ.',
    micDenied: 'ಮೈಕ್ರೋಫೋನ್ ಅನುಮತಿ ನಿರಾಕರಿಸಲಾಗಿದೆ. ಬ್ರೌಸರ್‌ನಿಂದ ಮೈಕ್ ಅನುಮತಿ ನೀಡಿ.',
    noMic: 'ಮೈಕ್ರೋಫೋನ್ ಪತ್ತೆಯಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ನಿಮ್ಮ ಮೈಕ್ ಸಂಪರ್ಕ ಪರಿಶೀಲಿಸಿ.',
    networkErr: 'ಧ್ವನಿ ಗುರುತಿಸಲು ಇಂಟರ್ನೆಟ್ ಸಂಪರ್ಕ ಬೇಕಾಗುತ್ತದೆ (Chrome ಅಥವಾ Edge ಬಳಸಿ).',
    offlineFallback:
      'ಲೈವ್ ಬ್ಯಾಕೆಂಡ್ ಡೇಟಾ ಲಭ್ಯವಿಲ್ಲ. ನಾನು ಮಾರುಕಟ್ಟೆ, ವಿಶ್ಲೇಷಣೆ, ನೋಂದಣಿ ಅಥವಾ ಲಾಗಿನ್ ಪುಟಗಳನ್ನು ತೆರೆಯಬಹುದು.',
    genericErr: 'ಧ್ವನಿಯನ್ನು ಗುರುತಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ ಅಥವಾ ಬರೆಯಿರಿ.',
    startErr: 'ಮೈಕ್ರೋಫೋನ್ ಪ್ರಾರಂಭಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ಪೇಜ್ ರಿಫ್ರೆಶ್ ಮಾಡಿ.',
    unsupported: 'ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಧ್ವನಿ ಸೇವೆ ಲಭ್ಯವಿಲ್ಲ. Chrome/Edge ಬಳಸಿ ಅಥವಾ ಕೆಳಗೆ ಬರೆಯಿರಿ.',
    unknown: (text) => `ಕ್ಷಮಿಸಿ, "${text}" ಅರ್ಥವಾಗಲಿಲ್ಲ. "ಟೊಮೆಟೊ ತೋರಿಸಿ", "ಟೊಮೆಟೊ ಬೆಲೆ" ಅಥವಾ "ಮಾರುಕಟ್ಟೆ" ಎಂದು ಹೇಳಿ.`,
    navMarketplace: 'ಬೆಳೆ ಮಾರುಕಟ್ಟೆಯನ್ನು ತೆರೆಯುತ್ತಿದ್ದೇನೆ.',
    navAnalytics: 'ಕೃಷಿ ವಿಶ್ಲೇಷಣೆ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ತೆರೆಯುತ್ತಿದ್ದೇನೆ.',
    navDemand: 'ಬೆಳೆ ಬೇಡಿಕೆ ವಿಶ್ಲೇಷಣೆ ತೆರೆಯುತ್ತಿದ್ದೇನೆ.',
    navFarmerReg: 'ರೈತರ ನೋಂದಣಿ ಪುಟವನ್ನು ತೆರೆಯುತ್ತಿದ್ದೇನೆ. ಸಲ್ಲಿಸುವ ಮೊದಲು ವಿವರಗಳನ್ನು ಪರಿಶೀಲಿಸಿ.',
    navCustomerReg: 'ಗ್ರಾಹಕರ ನೋಂದಣಿ ಪುಟವನ್ನು ತೆರೆಯುತ್ತಿದ್ದೇನೆ.',
    navFarmerDash: 'ನಿಮ್ಮ ರೈತ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ತೆರೆಯುತ್ತಿದ್ದೇನೆ.',
    navAddCrop: 'ಹೊಸ ಬೆಳೆ ಸೇರಿಸುವ ಪುಟವನ್ನು ತೆರೆಯುತ್ತಿದ್ದೇನೆ.',
    navCustomerDash: 'ನಿಮ್ಮ ಗ್ರಾಹಕ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ತೆರೆಯುತ್ತಿದ್ದೇನೆ.',
    navLogin: 'ಲಾಗಿನ್ ಪುಟವನ್ನು ತೆರೆಯುತ್ತಿದ್ದೇನೆ.',
    navHome: 'ಕೃಷಿಬಜಾರ್ ಮುಖಪುಟಕ್ಕೆ ಹೋಗುತ್ತಿದ್ದೇನೆ.',
    roleLoginRequired: (role) => `ಈ ವಿಭಾಗವನ್ನು ತೆರೆಯಲು ದಯವಿಟ್ಟು ಮೊದಲು ${role === 'FARMER' ? 'ರೈತರಾಗಿ' : 'ಗ್ರಾಹಕರಾಗಿ'} ಲಾಗಿನ್ ಆಗಿ.`,
    roleRestricted: (role) => `ಈ ವಿಭಾಗವು ಕೇವಲ ${role === 'FARMER' ? 'ರೈತ' : 'ಗ್ರಾಹಕ'} ಖಾತೆಗಳಿಗೆ ಮಾತ್ರ ಲಭ್ಯವಿದೆ.`,
    searching: (crop, state) => `ಮಾರುಕಟ್ಟೆಯಲ್ಲಿ ${crop || 'ಬೆಳೆಗಳು'}${state ? ` (${state})` : ''} ತೋರಿಸುತ್ತಿದ್ದೇನೆ.`,
    priceListing: (crop, avg, unit, count) =>
      `ರೈತರು ${crop} ಗೆ ಸರಾಸರಿ ₹${avg} ಪ್ರತಿ ${unit} ಬೆಲೆ ನೀಡಿದ್ದಾರೆ (${count} ಪಟ್ಟಿ).`,
    priceMandi: (market, price, unit) =>
      `${market} ಮಾರುಕಟ್ಟೆ ದರ ₹${price} ಪ್ರತಿ ${unit} ಆಗಿದೆ.`,
    priceNone: (crop) => `${crop} ಗೆ ಈಗ ಯಾವುದೇ ಬೆಲೆ ಲಭ್ಯವಿಲ್ಲ. ಮಾರುಕಟ್ಟೆ ಹುಡುಕಾಟ ತೆರೆಯುತ್ತಿದ್ದೇನೆ.`,
    priceErr: (crop) => `ಈಗ ${crop} ಬೆಲೆಯನ್ನು ಪಡೆಯಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.`,
    topDemand: (crop, enquiries, searches) =>
      `${crop} ಗೆ ಅತಿ ಹೆಚ್ಚು ಬೇಡಿಕೆ ಇದೆ: ${enquiries} ವಿಚಾರಣೆಗಳು ಮತ್ತು ${searches} ಹುಡುಕಾಟಗಳು.`,
    fillPrompt: (field, value) => `"${field}" ನಲ್ಲಿ "${value}" ಭರ್ತಿ ಮಾಡಬೇಕೇ? ಫಾರ್ಮ್ ಸ್ವಯಂಚಾಲಿತವಾಗಿ ಸಲ್ಲುವುದಿಲ್ಲ.`,
    fillSpeak: (field, value) => `ದಯವಿಟ್ಟು ${field} ನಲ್ಲಿ ${value} ಭರ್ತಿ ಮಾಡಲು ದೃಢೀಕರಿಸಿ.`,
    fillDone: (field) => `${field} ಭರ್ತಿ ಮಾಡಲಾಗಿದೆ. ಸಲ್ಲಿಸುವ ಮೊದಲು ಪರಿಶೀಲಿಸಿ.`,
    confirm: 'ದೃಢೀಕರಿಸಿ',
    cancel: 'ರದ್ದು',
    noVoiceHint: () => 'ಈ ಸಾಧನದಲ್ಲಿ ಕನ್ನಡ ಧ್ವನಿ ಲಭ್ಯವಿಲ್ಲ; ಉತ್ತರವನ್ನು ಪಠ್ಯದಲ್ಲಿ ತೋರಿಸಲಾಗುತ್ತಿದೆ.',
  },
};

export function getVoiceMessages(lang) {
  return VOICE_MESSAGES[lang] || VOICE_MESSAGES['en-IN'];
}

/**
 * Selects the best matching browser SpeechSynthesisVoice for the requested BCP-47 language code.
 */
export function pickBestVoice(langCode) {
  if (!('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices() || [];
  if (!voices.length) return null;

  const target = langCode.toLowerCase();
  const prefix = target.split('-')[0];

  // 1. Exact locale match (prefer Google / Microsoft natural voices when available)
  const exact = voices.filter((v) => v.lang.toLowerCase() === target);
  if (exact.length) {
    return (
      exact.find((v) => /google|natural|microsoft/i.test(v.name)) || exact[0]
    );
  }

  // 2. Language prefix match (e.g. hi-IN -> hi)
  const byPrefix = voices.filter((v) => v.lang.toLowerCase().startsWith(prefix));
  if (byPrefix.length) {
    return (
      byPrefix.find((v) => /google|natural|microsoft/i.test(v.name)) || byPrefix[0]
    );
  }

  return null;
}

/**
 * Returns the localized navigation response key for a given route path.
 */
export function getNavResponseKey(path) {
  if (path === '/marketplace') return 'navMarketplace';
  if (path === '/analytics') return 'navAnalytics';
  if (path === '/analytics?tab=demand') return 'navDemand';
  if (path === '/register/farmer') return 'navFarmerReg';
  if (path === '/register/customer') return 'navCustomerReg';
  if (path === '/farmer/dashboard') return 'navFarmerDash';
  if (path === '/farmer/add-crop') return 'navAddCrop';
  if (path === '/customer/dashboard') return 'navCustomerDash';
  if (path === '/login') return 'navLogin';
  return 'navHome';
}
