/**
 * Rule-based Voice Command Parser for KrishiBazaar.
 * Uses deterministic pattern matching (no paid AI APIs).
 * Supports English (en-IN), Hindi (hi-IN), and Kannada (kn-IN) multi-lingual dictionary mapping.
 */

export const SUPPORTED_LANGUAGES = [
  { code: 'en-IN', label: 'English (India)', active: true },
  { code: 'hi-IN', label: 'हिंदी (Hindi)', active: true },
  { code: 'kn-IN', label: 'ಕನ್ನಡ (Kannada)', active: true },
];

const KNOWN_STATES = [
  'andhra pradesh', 'assam', 'bihar', 'chhattisgarh', 'gujarat', 'haryana',
  'himachal pradesh', 'jharkhand', 'karnataka', 'kerala', 'madhya pradesh',
  'maharashtra', 'odisha', 'punjab', 'rajasthan', 'tamil nadu', 'telangana',
  'uttar pradesh', 'uttarakhand', 'west bengal',
];

const CROP_ALIASES = {
  tomato: ['tomato', 'tomatoes', 'tamato', 'tomaato', 'tomoto', 'tometo', 'tamatar', 'टमाटर', 'ಟೊಮೆಟೊ'],
  onion: ['onion', 'onions', 'onyn', 'pyaaz', 'pyaz', 'kanda', 'प्याज', 'ಈರುಳ್ಳಿ'],
  potato: ['potato', 'potatoes', 'potatoe', 'aloo', 'aaloo', 'batata', 'आलू', 'ಆಲೂಗಡ್ಡೆ'],
  wheat: ['wheat', 'gehu', 'gehun', 'godhi', 'गेहूं', 'ಗೋಧಿ'],
  rice: ['rice', 'riice', 'chawal', 'chaaval', 'paddy', 'akki', 'bhat', 'चावल', 'ಅಕ್ಕಿ', 'ಭತ್ತ'],
  ragi: ['ragi', 'finger millet', 'nachni', 'ರಾಗಿ'],
  maize: ['maize', 'corn', 'makka', 'jola', 'मक्का', 'ಮೆಕ್ಕೆಜೋಳ'],
  mango: ['mango', 'mangoes', 'aam', 'mavu', 'आम', 'ಮಾವಿನಹಣ್ಣು'],
  groundnut: ['groundnut', 'groundnuts', 'peanut', 'peanuts', 'mungfali', 'shenga', 'मूंगफली', 'ಶೇಂಗಾ'],
  mustard: ['mustard', 'sarson', 'sasuve', 'सरसों', 'ಸಾಸಿವೆ'],
  turmeric: ['turmeric', 'haldi', 'arishina', 'हल्दी', 'ಅರಿಶಿನ'],
  soybean: ['soybean', 'soyabean', 'soya', 'soya bean', 'सोयाबीन'],
  cotton: ['cotton', 'kapas', 'hatti', 'कपास', 'ಹತ್ತಿ'],
  banana: ['banana', 'bananas', 'kela', 'bale', 'ಬಾಳೆಹಣ್ಣು'],
  chilli: ['chilli', 'chili', 'chillies', 'mirch', 'mirchi', 'ಮೆಣಸಿನಕಾಯಿ'],
  garlic: ['garlic', 'lahsun', 'bellulli', 'ಬೆಳ್ಳುಳ್ಳಿ'],
  ginger: ['ginger', 'adrak', 'shunti', 'ಶುಂಠಿ'],
  carrot: ['carrot', 'carrots', 'gajar', 'ಕ್ಯಾರೆಟ್'],
  radish: ['radish', 'raddish', 'mooli', 'mulangi', 'ಮೂಲಂಗಿ'],
  coconut: ['coconut', 'tender coconut', 'nariyal', 'ತೆಂಗಿನಕಾಯಿ'],
  arecanut: ['arecanut', 'betelnut', 'supari', 'adike', 'ಅಡಿಕೆ'],
  toor: ['toor dal', 'toor', 'tur dal', 'arhar', 'ತೊಗರಿ ಬೇಳೆ'],
};

const WORD_ALIASES = {
  show: ['show', 'shw', 'dikhawo', 'dikhao', 'display', 'view', 'check', 'open', 'दिखाओ', 'ತೋರಿಸಿ'],
  find: ['find', 'fnd', 'dhundo', 'khodo', 'locate', 'get', 'need', 'want', 'खोजो', 'ಹುಡುಕಿ'],
  search: ['search', 'serch', 'dhundho', 'look', 'browse', 'filter', 'खोज', 'ಹುಡುಕು'],
  buy: ['buy', 'bai', 'purchase', 'order', 'khareedo', 'खरीद', 'ಖರೀದಿ'],
  open: ['open', 'opn', 'kholo', 'visit', 'go', 'start', 'खोलो', 'ತೆರೆಯಿರಿ'],
  help: ['help', 'guide', 'assist', 'sahaya', 'sahay', 'madad', 'मदद', 'सहायता', 'ಸಹಾಯ'],
  price: ['price', 'pric', 'rate', 'rates', 'cost', 'value', 'mandi', 'bhav', 'dam', 'dham', 'मूल्य', 'दाम', 'ಬೆಲೆ', 'ದರ'],
  marketplace: ['marketplace', 'market place', 'market', 'bazaar', 'bazar', 'bajar', 'bzar', 'shop', 'crops', 'बाजार', 'बजार', 'बाज़ार', 'ಬಜಾರ್', 'ಮಾರುಕಟ್ಟೆ'],
  analytics: ['analytics', 'analytcs', 'analysis', 'insights', 'trend', 'trends', 'chart', 'charts', 'weather', 'rain', 'विश्ಲೇಷಣೆ', 'ವಿಶ್ಲೇಷಣೆ', 'ಹವಾಮಾನ'],
  demand: ['demand', 'demnd', 'maang', 'popular', 'trending', 'मांग', 'ಬೇಡಿಕೆ'],
  farmer: ['farmer', 'farmar', 'grower', 'seller', 'kisan', 'kisaan', 'किसान', 'ರೈತ'],
  customer: ['customer', 'custmer', 'buyer', 'user', 'grahak', 'ग्राहक', 'ಗ್ರಾಹಕ'],
  dashboard: ['dashboard', 'dashbord', 'studio', 'account', 'profile', 'डैशबोर्ड', 'ಡ್ಯಾಶ್ಬೋರ್ಡ್'],
  register: ['register', 'registration', 'ragister', 'signup', 'create', 'enroll', 'join', 'panjikaran', 'पंजीकरण', 'ನೋಂದಣಿ'],
  login: ['login', 'log in', 'signin', 'sign in', 'otp', 'password', 'लॉगिन', 'ಪ್ರವೇಶ'],
  home: ['home', 'ghar', 'main', 'घर', 'ಮನೆ'],
};

function editDistance(a, b) {
  const rows = a.length + 1;
  const cols = b.length + 1;
  const matrix = Array.from({ length: rows }, () => Array(cols).fill(0));
  for (let i = 0; i < rows; i++) matrix[i][0] = i;
  for (let j = 0; j < cols; j++) matrix[0][j] = j;
  for (let i = 1; i < rows; i++) {
    for (let j = 1; j < cols; j++) {
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,
        matrix[i][j - 1] + 1,
        matrix[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    }
  }
  return matrix[a.length][b.length];
}

function fuzzyCanonical(word, candidates) {
  const normalized = word.toLowerCase().normalize('NFKC');
  const exact = candidates.find((candidate) => candidate.toLowerCase() === normalized);
  if (exact) return exact;

  if (normalized.length < 4) return normalized;
  let best = normalized;
  let bestDistance = Infinity;
  candidates.forEach((candidate) => {
    const distance = editDistance(normalized, candidate.toLowerCase());
    const maxDistance = normalized.length >= 7 ? 2 : 1;
    if (distance <= maxDistance && distance < bestDistance) {
      best = candidate;
      bestDistance = distance;
    }
  });
  return best;
}

function fuzzyAliasCanonical(word, aliasEntries) {
  const normalized = word.toLowerCase().normalize('NFKC');
  let bestCanonical = normalized;
  let bestDistance = Infinity;
  aliasEntries.forEach(([alias, canonical]) => {
    const distance = editDistance(normalized, alias.toLowerCase());
    const maxDistance = normalized.length >= 7 ? 2 : normalized.length >= 5 ? 2 : 1;
    if (distance <= maxDistance && distance < bestDistance) {
      bestCanonical = canonical;
      bestDistance = distance;
    }
  });
  return bestCanonical;
}

function normalizeSpeech(text) {
  const lower = text
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[?.!,;:"'()[\]{}]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const aliasEntries = Object.entries(WORD_ALIASES).flatMap(([canonical, aliases]) =>
    aliases.map((alias) => [alias, canonical])
  );
  const aliasMap = new Map(aliasEntries);
  const canonicalWords = Object.keys(WORD_ALIASES);

  return lower
    .split(' ')
    .map((word) => {
      const alias = aliasMap.get(word);
      if (alias) return alias;
      const fuzzyAlias = fuzzyAliasCanonical(word, aliasEntries);
      if (fuzzyAlias !== word) return fuzzyAlias;
      return fuzzyCanonical(word, canonicalWords);
    })
    .join(' ');
}

function cleanCropWord(raw) {
  return raw
    .replace(/\b(sellers|farmers|crops|crop|for|the|me|please|price|of|rate|in|from)\b/gi, '')
    .replace(/[?.!,]/g, '')
    .trim()
    .replace(/es$/i, (m, offset, str) => (str.toLowerCase().endsWith('tomatoes') || str.toLowerCase().endsWith('potatoes') ? '' : m))
    .replace(/s$/i, (m, offset, str) => (str.toLowerCase().endsWith('onions') ? '' : m));
}

function canonicalizeCrop(raw) {
  const clean = cleanCropWord(raw).toLowerCase();
  const entries = Object.entries(CROP_ALIASES);
  const exact = entries.find(([, aliases]) =>
    aliases.some((alias) => alias.toLowerCase() === clean)
  );
  if (exact) return exact[0];

  let best = clean;
  let bestDistance = Infinity;
  entries.forEach(([canonical, aliases]) => {
    aliases.forEach((alias) => {
      const distance = editDistance(clean, alias.toLowerCase());
      const maxDistance = clean.length >= 5 ? 2 : 1;
      if (distance <= maxDistance && distance < bestDistance) {
        best = canonical;
        bestDistance = distance;
      }
    });
  });
  return best;
}

function canonicalizeState(raw) {
  const clean = raw.toLowerCase().trim();
  const exact = KNOWN_STATES.find((state) => state === clean);
  if (exact) return exact;

  let best = '';
  let bestDistance = Infinity;
  KNOWN_STATES.forEach((state) => {
    const distance = editDistance(clean, state);
    const maxDistance = clean.length >= 7 ? 2 : 1;
    if (distance <= maxDistance && distance < bestDistance) {
      best = state;
      bestDistance = distance;
    }
  });
  return best;
}

const HINDI_MAP = {
  'टमाटर': 'tomato',
  'प्याज': 'onion',
  'आलू': 'potato',
  'गेहूं': 'wheat',
  'चावल': 'rice',
  'धान': 'rice',
  'मक्का': 'maize',
  'गन्ना': 'sugarcane',
  'कपास': 'cotton',
  'केला': 'banana',
  'आम': 'mango',
  'मिर्च': 'chilli',
  'लहसुन': 'garlic',
  'अदरक': 'ginger',
  'बाजार': 'marketplace',
  'बाज़ार': 'marketplace',
  'मंडी': 'marketplace',
  'मूल्य': 'price',
  'दाम': 'price',
  'भाव': 'price',
  'कीमत': 'price',
  'रेट': 'price',
  'विश्लेषण': 'analytics',
  'मांग': 'demand',
  'दिखाओ': 'show',
  'दिखाएं': 'show',
  'खोलो': 'show',
  'खोजो': 'search',
  'किसान': 'farmer',
  'ग्राहक': 'customer',
  'डैशबोर्ड': 'dashboard',
  'लॉगिन': 'login',
  'होम': 'home',
  'महाराष्ट्र': 'in maharashtra',
  'कर्नाटक': 'in karnataka',
  'पंजाब': 'in punjab',
  'गुजरात': 'in gujarat',
};

const KANNADA_MAP = {
  'ಟೊಮೆಟೊ': 'tomato',
  'ಈರುಳ್ಳಿ': 'onion',
  'ಆಲೂಗಡ್ಡೆ': 'potato',
  'ಗೋಧಿ': 'wheat',
  'ಅಕ್ಕಿ': 'rice',
  'ಭತ್ತ': 'rice',
  'ಮೆಕ್ಕೆಜೋಳ': 'maize',
  'ಕಬ್ಬು': 'sugarcane',
  'ಹತ್ತಿ': 'cotton',
  'ಬಾಳೆಹಣ್ಣು': 'banana',
  'ಮಾವು': 'mango',
  'ಮೆಣಸಿನಕಾಯಿ': 'chilli',
  'ಬೆಳ್ಳುಳ್ಳಿ': 'garlic',
  'ಶುಂಠಿ': 'ginger',
  'ಮಾರುಕಟ್ಟೆ': 'marketplace',
  'ಬೆಲೆ': 'price',
  'ದರ': 'price',
  'ವಿಶ್ಲೇಷಣೆ': 'analytics',
  'ಬೇಡಿಕೆ': 'demand',
  'ತೋರಿಸಿ': 'show',
  'ತೆರೆಯಿರಿ': 'show',
  'ಹುಡುಕಿ': 'search',
  'ರೈತ': 'farmer',
  'ಗ್ರಾಹಕ': 'customer',
  'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್': 'dashboard',
  'ಲಾಗಿನ್': 'login',
  'ಮುಖಪುಟ': 'home',
  'ಕರ್ನಾಟಕ': 'in karnataka',
  'ಮಹಾರಾಷ್ಟ್ರ': 'in maharashtra',
};

export function parseVoiceCommand(transcript) {
  const text = (transcript || '').trim();
  let translatedText = text;
  
  Object.keys(HINDI_MAP).forEach((k) => {
    if (translatedText.includes(k)) {
      translatedText = translatedText.replace(new RegExp(k, 'g'), HINDI_MAP[k]);
    }
  });
  Object.keys(KANNADA_MAP).forEach((k) => {
    if (translatedText.includes(k)) {
      translatedText = translatedText.replace(new RegExp(k, 'g'), KANNADA_MAP[k]);
    }
  });

  const lower = normalizeSpeech(translatedText);

  if (!lower) {
    return { intent: 'UNKNOWN', message: 'No speech detected. Please try again.' };
  }

  if (
    lower.includes('register') &&
    (lower.includes('help') || lower.includes('how') || lower.includes('guide') || lower.includes('sahaya'))
  ) {
    const requiredRole = lower.includes('farmer')
      ? 'FARMER'
      : lower.includes('customer')
      ? 'CUSTOMER'
      : null;
    return { intent: 'REGISTRATION_HELP', requiredRole };
  }

  // 1. Voice Analytics queries
  if (lower.includes('highest') && (lower.includes('enquir') || lower.includes('demand') || lower.includes('request'))) {
    return { intent: 'ANALYTICS_TOP_DEMAND' };
  }
  if (lower.includes('crop demand') || lower.includes('show demand')) {
    return { intent: 'NAVIGATE', path: '/analytics?tab=demand', spoken: 'Opening crop demand analytics.' };
  }
  if (lower.includes('analytics') || lower.includes('market trend') || lower.includes('supply')) {
    return { intent: 'NAVIGATE', path: '/analytics', spoken: 'Opening the agricultural analytics dashboard.' };
  }

  // 2. Voice Price Enquiry: "What is the price of tomatoes?" or "tomato price"
  const priceMatch =
    lower.match(/(?:price|rate|cost)\s+(?:of|for)\s+(.+)/i) ||
    lower.match(/(.+?)\s+(?:price|rate|cost)$/i);
  if (priceMatch && priceMatch[1]) {
    const crop = canonicalizeCrop(priceMatch[1]);
    if (crop) {
      return { intent: 'PRICE_LOOKUP', crop };
    }
  }

  // 3. Voice Registration & Sign-In + Form Field Filling
  if (lower.includes('register farmer') || lower.includes('farmer register') || lower.includes('register as a farmer') || lower.includes('open farmer registration')) {
    return { intent: 'NAVIGATE', path: '/register/farmer', spoken: 'Opening farmer registration. Tell me your name, mobile, email, state, district, village, or address to fill the form.' };
  }
  if (lower.includes('register customer') || lower.includes('customer register') || lower.includes('register as a customer')) {
    return { intent: 'NAVIGATE', path: '/register/customer', spoken: 'Opening customer registration.' };
  }

  const fillMatch =
    lower.match(/^(?:fill|set|enter)\s+(name|state|district|village|mobile|phone|email|address)\s+(?:as|to)?\s*(.+)$/i) ||
    lower.match(/^(?:my )?(name|state|district|village|mobile|phone|email|address)\s+is\s+(.+)$/i);
  if (fillMatch) {
    const f = fillMatch[1].toLowerCase() === 'phone' ? 'mobile' : fillMatch[1].toLowerCase();
    return {
      intent: 'FILL_FIELD',
      field: f,
      value: fillMatch[2].trim(),
    };
  }

  // 4. Role-gated Dashboard navigation
  if (lower.includes('farmer dashboard') || lower.includes('my crops')) {
    return { intent: 'NAVIGATE_ROLE', requiredRole: 'FARMER', path: '/farmer/dashboard', spoken: 'Opening your farmer dashboard.' };
  }
  if (lower.includes('add crop') || lower.includes('upload crop') || lower.includes('sell crop')) {
    return { intent: 'NAVIGATE_ROLE', requiredRole: 'FARMER', path: '/farmer/add-crop', spoken: 'Opening the add crop listing page.' };
  }
  if (lower.includes('customer dashboard') || lower.includes('my orders') || lower.includes('my enquiries')) {
    return { intent: 'NAVIGATE_ROLE', requiredRole: 'CUSTOMER', path: '/customer/dashboard', spoken: 'Opening your customer dashboard.' };
  }

  // 5. General Navigation
  if (lower.includes('marketplace') || lower.includes('browse crops')) {
    return { intent: 'NAVIGATE', path: '/marketplace', spoken: 'Opening the crop marketplace.' };
  }
  if (lower.includes('login') || lower.includes('sign in')) {
    return { intent: 'NAVIGATE', path: '/login', spoken: 'Opening sign-in page.' };
  }
  if (lower.includes('home') || lower.includes('about') || lower.includes('contact')) {
    return { intent: 'NAVIGATE', path: '/', spoken: 'Navigating to KrishiBazaar home.' };
  }

  // 6. Voice Crop Search: "Show tomatoes", "Find onion sellers in Karnataka", "Search for rice"
  const stateMatch = lower.match(/(?:in|from)\s+(.+)$/i);
  const stateFound = stateMatch ? canonicalizeState(stateMatch[1]) : '';
  let searchPart = lower;
  if (stateFound) {
    searchPart = lower.replace(new RegExp(`(?:in|from)\\s+${stateMatch[1]}$`, 'i'), '');
  }
  const searchMatch =
    searchPart.match(/(?:show|find|search(?:\s+for)?|buy)\s+(.+)/i) ||
    searchPart.match(/(.+?)\s+(?:show|find|search|buy)$/i);
  if (searchMatch && searchMatch[1]) {
    const cropQuery = canonicalizeCrop(searchMatch[1]);
    return {
      intent: 'SEARCH_CROP',
      query: cropQuery,
      state: stateFound ? stateFound.replace(/\b\w/g, (c) => c.toUpperCase()) : '',
    };
  }

  return {
    intent: 'UNKNOWN',
    message: `Sorry, I did not understand "${text}". Try "Show tomatoes", "Open analytics dashboard", or "What is the price of tomatoes?".`,
  };
}
