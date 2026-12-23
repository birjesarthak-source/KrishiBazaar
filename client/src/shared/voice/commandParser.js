/**
 * Rule-based Voice Command Parser for KrishiBazaar.
 * Uses deterministic pattern matching (no paid AI APIs).
 * Designed with an extensible language dictionary so Hindi ('hi-IN') and Kannada ('kn-IN')
 * phrase tables can be added cleanly later.
 */

export const SUPPORTED_LANGUAGES = [
  { code: 'en-IN', label: 'English (India)', active: true },
  { code: 'hi-IN', label: 'Hindi (Planned)', active: false },
  { code: 'kn-IN', label: 'Kannada (Planned)', active: false },
];

const KNOWN_STATES = [
  'andhra pradesh', 'assam', 'bihar', 'chhattisgarh', 'gujarat', 'haryana',
  'himachal pradesh', 'jharkhand', 'karnataka', 'kerala', 'madhya pradesh',
  'maharashtra', 'odisha', 'punjab', 'rajasthan', 'tamil nadu', 'telangana',
  'uttar pradesh', 'uttarakhand', 'west bengal',
];

function cleanCropWord(raw) {
  return raw
    .replace(/\b(sellers|farmers|crops|crop|for|the|me|please|price|of|rate|in|from)\b/gi, '')
    .replace(/[?.!,]/g, '')
    .trim()
    .replace(/es$/i, (m, offset, str) => (str.toLowerCase().endsWith('tomatoes') || str.toLowerCase().endsWith('potatoes') ? '' : m))
    .replace(/s$/i, (m, offset, str) => (str.toLowerCase().endsWith('onions') ? '' : m));
}

export function parseVoiceCommand(transcript) {
  const text = (transcript || '').trim();
  const lower = text.toLowerCase();

  if (!lower) {
    return { intent: 'UNKNOWN', message: 'No speech detected. Please try again.' };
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

  // 2. Voice Price Enquiry: "What is the price of tomatoes?"
  const priceMatch = lower.match(/(?:price|rate|cost)\s+(?:of|for)\s+(.+)/i);
  if (priceMatch && priceMatch[1]) {
    const crop = cleanCropWord(priceMatch[1]);
    return { intent: 'PRICE_LOOKUP', crop };
  }

  // 3. Voice Registration & Form Field Filling
  if (lower.includes('register as a farmer') || lower.includes('farmer registration') || lower.includes('open farmer registration')) {
    return { intent: 'NAVIGATE', path: '/register/farmer', spoken: 'Opening farmer registration. Please review and confirm all details before submitting.' };
  }
  if (lower.includes('register as a customer') || lower.includes('customer registration')) {
    return { intent: 'NAVIGATE', path: '/register/customer', spoken: 'Opening customer registration.' };
  }

  const fillMatch = lower.match(/^(?:fill|set|enter)\s+(name|state|district|village|mobile|email|address)\s+(?:as|to)?\s*(.+)$/i);
  if (fillMatch) {
    return {
      intent: 'FILL_FIELD',
      field: fillMatch[1].toLowerCase(),
      value: text.slice(text.toLowerCase().indexOf(fillMatch[2].toLowerCase())).trim(),
    };
  }

  // 4. Role-gated Dashboard navigation
  if (lower.includes('farmer dashboard') || lower.includes('my crops')) {
    return { intent: 'NAVIGATE_ROLE', requiredRole: 'FARMER', path: '/farmer/dashboard', spoken: 'Opening your farmer dashboard.' };
  }
  if (lower.includes('add crop') || lower.includes('upload crop')) {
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
    return { intent: 'NAVIGATE', path: '/login', spoken: 'Opening login page.' };
  }
  if (lower.includes('home') || lower.includes('about') || lower.includes('contact')) {
    return { intent: 'NAVIGATE', path: '/', spoken: 'Navigating to KrishiBazaar home.' };
  }

  // 6. Voice Crop Search: "Show tomatoes", "Find onion sellers in Karnataka", "Search for rice"
  const stateFound = KNOWN_STATES.find((st) => lower.includes(`in ${st}`));
  let searchPart = lower;
  if (stateFound) {
    searchPart = lower.replace(`in ${stateFound}`, '');
  }
  const searchMatch = searchPart.match(/(?:show|find|search(?:\s+for)?|buy)\s+(.+)/i);
  if (searchMatch && searchMatch[1]) {
    const cropQuery = cleanCropWord(searchMatch[1]);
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
