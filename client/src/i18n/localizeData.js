// Localized display helpers for dynamic database crop names, districts, states, units, and market signals.

const CROP_MAP_KN = {
  // Active Marketplace & Core Crops
  'tomato': 'ಟೊಮೆಟೊ',
  'red onion': 'ಕೆಂಪು ಈರುಳ್ಳಿ',
  'onion': 'ಈರುಳ್ಳಿ',
  'ragi': 'ರಾಗಿ',
  'ragi (finger millet)': 'ರಾಗಿ (ಫಿಂಗರ್ ಮಿಲೆಟ್)',
  'ragi(finger millet)': 'ರಾಗಿ',
  'sona masoori paddy': 'ಸೋನಾ ಮಸೂರಿ ಭತ್ತ',
  'paddy(common)': 'ಭತ್ತ',
  'rice': 'ಅಕ್ಕಿ',
  'basmati rice': 'ಬಾಸ್ಮತಿ ಅಕ್ಕಿ',
  'toor dal (red gram)': 'ತೊಗರಿ ಬೇಳೆ',
  'toor dal': 'ತೊಗರಿ ಬೇಳೆ',
  'red gram split/arhar dal/tur dal': 'ತೊಗರಿ ಬೇಳೆ',
  'red gram/arhar/tur(whole)': 'ತೊಗರಿ ಕಾಳು',
  'thogrikai': 'ತೊಗರಿಕಾಯಿ',
  'bengal gram': 'ಕಡಲೆ ಕಾಳು',
  'bengal gram(gram)(whole)': 'ಕಡಲೆ ಕಾಳು',
  'bengal gram dal(chana dal)': 'ಕಡಲೆ ಬೇಳೆ',
  'groundnut': 'ಶೇಂಗಾ (ಕಡಲೆಕಾಯಿ)',
  'ground nut seed': 'ಶೇಂಗಾ ಬೀಜ',
  'fresh ginger': 'ಹಸಿ ಶುಂಠಿ',
  'ginger(green)': 'ಹಸಿ ಶುಂಠಿ',
  'ginger(dry)': 'ಒಣ ಶುಂಠಿ (ಸುಂಠಿ)',
  'sunflower seeds': 'ಸೂರ್ಯಕಾಂತಿ ಬೀಜ',
  'sunflower/sunflower seed': 'ಸೂರ್ಯಕಾಂತಿ ಬೀಜ',
  'tender coconut': 'ಎಳನೀರು',
  'coconut': 'ತೆಂಗಿನಕಾಯಿ',
  'copra': 'ಕೊಬ್ಬರಿ',
  'byadgi red chilli': 'ಬ್ಯಾಡಗಿ ಕೆಂಪು ಮೆಣಸಿನಕಾಯಿ',
  'green chilli': 'ಹಸಿರು ಮೆಣಸಿನಕಾಯಿ',
  'chili red': 'ಕೆಂಪು ಮೆಣಸಿನಕಾಯಿ',
  'dry chillies': 'ಒಣ ಮೆಣಸಿನಕಾಯಿ',
  'chilly capsicum': 'ದೊಣ್ಣೆ ಮೆಣಸಿನಕಾಯಿ',
  'capsicum': 'ಕ್ಯಾಪ್ಸಿಕಂ (ದೊಣ್ಣೆ ಮೆಣಸು)',
  'maize': 'ಮೆಕ್ಕೆಜೋಳ',
  'blue grapes': 'ನೀಲಿ ದ್ರಾಕ್ಷಿ',
  'grapes': 'ದ್ರಾಕ್ಷಿ',
  'dry grapes': 'ಒಣದ್ರಾಕ್ಷಿ',
  'nanjangud banana': 'ನಂಜನಗೂಡು ರಸಬಾಳೆ',
  'banana': 'ಬಾಳೆಹಣ್ಣು',
  'banana - green': 'ಬಾಳೆಕಾಯಿ',
  'french beans': 'ಫ್ರೆಂಚ್ ಬೀನ್ಸ್',
  'beans': 'ಬೀನ್ಸ್ (ಹುರುಳಿಕಾಯಿ)',
  'bunch beans': 'ಗೊಂಚಲು ಬೀನ್ಸ್',
  'carrot': 'ಕ್ಯಾರೆಟ್',
  'potato': 'ಆಲೂಗಡ್ಡೆ',
  'sweet potato': 'ಗೆಣಸು',
  'wheat': 'ಗೋಧಿ',
  'alphonso mango': 'ಅಲ್ಫಾನ್ಸೊ ಮಾವು',
  'mango': 'ಮಾವು',
  'turmeric': 'ಅರಿಶಿನ',

  // Additional AGMARKNET Commodities
  'alasande gram': 'ಅಲಸಂದೆ ಕಾಳು',
  'alsandikai': 'ಅಲಸಂದೆ ಕಾಯಿ',
  'cowpea(lobia/karamani)': 'ಅಲಸಂದೆ ಕಾಳು',
  'cowpea(veg)': 'ಅಲಸಂದೆ ಕಾಯಿ',
  'apple': 'ಸೇಬು',
  'arecanut(betelnut/supari)': 'ಅಡಿಕೆ',
  'avare dal': 'ಅವರೆ ಬೇಳೆ',
  'chapparad avare': 'ಚಪ್ಪರದ ಅವರೆ',
  'green avare(w)': 'ಹಸಿ ಅವರೆ',
  'bajra(pearl millet/cumbu)': 'ಸಜ್ಜೆ',
  'beetroot': 'ಬೀಟ್‌ರೂಟ್',
  'betal leaves': 'ವೀಳ್ಯದೆಲೆ',
  'bitter gourd': 'ಹಾಗಲಕಾಯಿ',
  'black gram dal(urd dal)': 'ಉದ್ದಿನ ಬೇಳೆ',
  'black gram(urd beans)(whole)': 'ಉದ್ದಿನ ಕಾಳು',
  'black pepper': 'ಕಾಳುಮೆಣಸು',
  'borehannu': 'ಬೋರೆಹಣ್ಣು',
  'bottle gourd': 'ಸೋರೆಕಾಯಿ',
  'brinjal': 'ಬದನೆಕಾಯಿ',
  'cabbage': 'ಎಲೆಕೋಸು',
  'cauliflower': 'ಹೂಕೋಸು',
  'chennangi dal': 'ಚೆನ್ನಂಗಿ ಬೇಳೆ',
  'chikoos(sapota)': 'ಸಪೋಟ',
  'coriander(leaves)': 'ಕೊತ್ತಂಬರಿ ಸೊಪ್ಪು',
  'corriander seed': 'ಕೊತ್ತಂಬರಿ ಬೀಜ (ಧನಿಯಾ)',
  'cotton': 'ಹತ್ತಿ',
  'lint': 'ಹತ್ತಿ ನಾರು',
  'cucumbar(kheera)': 'ಸೌತೆಕಾಯಿ',
  'drumstick': 'ನುಗ್ಗೆಕಾಯಿ',
  'elephant yam(suran)/amorphophallus': 'ಸುವರ್ಣಗೆಡ್ಡೆ',
  'foxtail millet(navane)': 'ನವಣೆ',
  'garlic': 'ಬೆಳ್ಳುಳ್ಳಿ',
  'green gram dal(moong dal)': 'ಹೆಸರು ಬೇಳೆ',
  'green gram(moong)(whole)': 'ಹೆಸರು ಕಾಳು',
  'green peas': 'ಹಸಿ ಬಟಾಣಿ',
  'peas wet': 'ಹಸಿ ಬಟಾಣಿ',
  'guava': 'ಸೀಬೆಹಣ್ಣು (ಪೇರಳೆ)',
  'gur(jaggery)': 'ಬೆಲ್ಲ',
  'gurellu': 'ಹುಚ್ಚೆಳ್ಳು (ಗುರೆಳ್ಳು)',
  'jowar(sorghum)': 'ಜೋಳ',
  'karbuja(musk melon)': 'ಕರಬೂಜ ಹಣ್ಣು',
  'knool khol': 'ನವಿಲುಕೋಸು',
  'kulthi(horse gram)': 'ಹುರುಳಿ ಕಾಳು',
  'ladies finger': 'ಬೆಂಡೆಕಾಯಿ',
  'lime': 'ನಿಂಬೆಹಣ್ಣು',
  'mousambi(sweet lime)': 'ಮೂಸಂಬಿ',
  'marigold(calcutta)': 'ಚೆಂಡು ಹೂವು',
  'mataki': 'ಮಡಿಕೆ ಕಾಳು',
  'methi seeds': 'ಮೆಂತ್ಯೆ ಬೀಜ',
  'orange': 'ಕಿತ್ತಳೆ ಹಣ್ಣು',
  'papaya': 'ಪಪ್ಪಾಯಿ',
  'pineapple': 'ಅನಾನಸ್',
  'pomegranate': 'ದಾಳಿಂಬೆ',
  'raddish': 'ಮೂಲಂಗಿ',
  'ridgeguard(tori)': 'ಹೀರೆಕಾಯಿ',
  'rose(loose))': 'ಗುಲಾಬಿ ಹೂವು',
  'safflower': 'ಕುಸುಬೆ',
  'same/savi': 'ಸಾಮೆ',
  'seemebadnekai': 'ಸೀಮೆಬದನೆಕಾಯಿ',
  'seetapal': 'ಸೀತಾಫಲ',
  'sesamum(sesame,gingelly,til)': 'ಎಳ್ಳು',
  'snakeguard': 'ಪಡವಲಕಾಯಿ',
  'soyabean': 'ಸೋಯಾಬೀನ್',
  'sweet pumpkin': 'ಸಿಹಿ ಕುಂಬಳಕಾಯಿ',
  'white pumpkin': 'ಬೂದು ಕುಂಬಳಕಾಯಿ',
  'tamarind fruit': 'ಹುಣಸೆಹಣ್ಣು',
  'tamarind seed': 'ಹುಣಸೆ ಬೀಜ',
  'water melon': 'ಕಲ್ಲಂಗಡಿ ಹಣ್ಣು',
  'sugarcane': 'ಕಬ್ಬು',
  'desi tomato & groundnut': 'ನಾಟಿ ಟೊಮೆಟೊ ಮತ್ತು ಶೇಂಗಾ',
  'banana & turmeric': 'ಬಾಳೆಹಣ್ಣು ಮತ್ತು ಅರಿಶಿನ',
  'onion & sugarcane': 'ಈರುಳ್ಳಿ ಮತ್ತು ಕಬ್ಬು',
};

const DISTRICT_MAP_KN = {
  'bagalkot': 'ಬಾಗಲಕೋಟೆ',
  'ballari': 'ಬಳ್ಳಾರಿ',
  'belagavi': 'ಬೆಳಗಾವಿ',
  'bengaluru rural': 'ಬೆಂಗಳೂರು ಗ್ರಾಮಾಂತರ',
  'bengaluru urban': 'ಬೆಂಗಳೂರು ನಗರ',
  'bengaluru': 'ಬೆಂಗಳೂರು',
  'bidar': 'ಬೀದರ್',
  'chamarajanagar': 'ಚಾಮರಾಜನಗರ',
  'chikkaballapur': 'ಚಿಕ್ಕಬಳ್ಳಾಪುರ',
  'chikkamagaluru': 'ಚಿಕ್ಕಮಗಳೂರು',
  'chitradurga': 'ಚಿತ್ರದುರ್ಗ',
  'dakshina kannada': 'ದಕ್ಷಿಣ ಕನ್ನಡ',
  'davangere': 'ದಾವಣಗೆರೆ',
  'dharwad': 'ಧಾರವಾಡ',
  'gadag': 'ಗದಗ',
  'hassan': 'ಹಾಸನ',
  'haveri': 'ಹಾವೇರಿ',
  'kalaburagi': 'ಕಲಬುರಗಿ',
  'kodagu': 'ಕೊಡಗು',
  'kolar': 'ಕೋಲಾರ',
  'koppal': 'ಕೊಪ್ಪಳ',
  'mandya': 'ಮಂಡ್ಯ',
  'mysuru': 'ಮೈಸೂರು',
  'raichur': 'ರಾಯಚೂರು',
  'ramanagara': 'ರಾಮನಗರ',
  'shivamogga': 'ಶಿವಮೊಗ್ಗ',
  'tumakuru': 'ತುಮಕೂರು',
  'udupi': 'ಉಡುಪಿ',
  'uttara kannada': 'ಉತ್ತರ ಕನ್ನಡ',
  'vijayanagara': 'ವಿಜಯನಗರ',
  'vijayapura': 'ವಿಜಯಪುರ',
  'yadgir': 'ಯಾದಗಿರಿ',
  'nashik': 'ನಾಸಿಕ್',
  'ludhiana': 'ಲುಧಿಯಾನ',
  'malur, kolar': 'ಮಾಲೂರು, ಕೋಲಾರ',
  'nanjangud, mysuru': 'ನಂಜನಗೂಡು, ಮೈಸೂರು',
  'gokak, belagavi': 'ಗೋಕಾಕ, ಬೆಳಗಾವಿ',
};

const STATE_MAP_KN = {
  'karnataka': 'ಕರ್ನಾಟಕ',
  'maharashtra': 'ಮಹಾರಾಷ್ಟ್ರ',
  'punjab': 'ಪಂಜಾಬ್',
};

const UNIT_MAP_KN = {
  'kg': 'ಕೆ.ಜಿ',
  'quintal': 'ಕ್ವಿಂಟಾಲ್',
  'tonne': 'ಟನ್',
  'piece': 'ತುಂಡು',
};

const GRADE_PACK_MAP_KN = {
  'grade a': 'ಶ್ರೇಣಿ A',
  'grade a+': 'ಶ್ರೇಣಿ A+',
  'faq': 'ಉತ್ತಮ ಗುಣಮಟ್ಟ (FAQ)',
  'export quality': 'ರಫ್ತು ಗುಣಮಟ್ಟ',
  'wooden / plastic crates': 'ಕ್ರೇಟ್‌ಗಳು',
  'plastic crates': 'ಪ್ಲಾಸ್ಟಿಕ್ ಕ್ರೇಟ್‌ಗಳು',
  'jute sacks': 'ಸೆಣಬಿನ ಚೀಲಗಳು',
  '50 kg jute sacks': '50 ಕೆ.ಜಿ ಸೆಣಬಿನ ಚೀಲಗಳು',
  'pp bags': 'ಪಿಪಿ ಚೀಲಗಳು',
  'mesh bags': 'ಮೆಶ್ ಚೀಲಗಳು',
  'loose / bunches': 'ಬಿಡಿ / ಗೊಂಚಲು',
  'cardboard boxes': 'ರಟ್ಟಿನ ಪೆಟ್ಟಿಗೆಗಳು',
};

export function localizeCropName(name, lang) {
  if (!name || lang !== 'kn') return name;
  const key = String(name).trim().toLowerCase();
  if (CROP_MAP_KN[key]) return CROP_MAP_KN[key];
  const baseKey = key.replace(/\s*\(.*?\)\s*/g, '').trim();
  if (CROP_MAP_KN[baseKey]) return CROP_MAP_KN[baseKey];
  return name;
}

export function localizeDistrict(district, lang) {
  if (!district || lang !== 'kn') return district;
  const key = String(district).trim().toLowerCase();
  return DISTRICT_MAP_KN[key] || district;
}

export function localizeState(state, lang) {
  if (!state || lang !== 'kn') return state;
  const key = String(state).trim().toLowerCase();
  return STATE_MAP_KN[key] || state;
}

export function localizeUnit(unit, lang) {
  if (!unit || lang !== 'kn') return unit;
  const key = String(unit).trim().toLowerCase();
  return UNIT_MAP_KN[key] || unit;
}

export function localizeMetaBadge(value, lang) {
  if (!value || lang !== 'kn') return value;
  const key = String(value).trim().toLowerCase();
  return GRADE_PACK_MAP_KN[key] || value;
}

export function localizeSignal(signal, lang) {
  if (!signal || lang !== 'kn') return signal;
  const s = String(signal).toLowerCase();
  if (s.includes('below mandi')) return 'ಮಂಡಿಗಿಂತ ಕಡಿಮೆ (ಖರೀದಿದಾರರಿಗೆ ಲಾಭ)';
  if (s.includes('above mandi')) return 'ಮಂಡಿಗಿಂತ ಹೆಚ್ಚು (ನೇರ/ಪ್ರಿಮಿಯಂ)';
  if (s.includes('aligned')) return 'ಮಂಡಿ ದರಕ್ಕೆ ಅನುಗುಣವಾಗಿದೆ';
  return signal;
}
