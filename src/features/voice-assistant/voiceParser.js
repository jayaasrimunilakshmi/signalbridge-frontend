const TAMIL_AND_ENGLISH_RULES = {
  medical: [
    'medical',
    'doctor',
    'medicine',
    'insulin',
    'bleeding',
    'injured',
    'hospital',
    'fever',
    'ambulance',
    'pregnant',
    'unconscious',
    'மருத்துவம்',
    'மருந்து',
    'மருத்துவர்',
    'காயம்',
    'காய்ச்சல்',
    'மருத்துவமனை',
    'ஆம்புலன்ஸ்',
    'மயக்கம்',
    'இரத்தம்',
  ],
  rescue: [
    'rescue',
    'flood',
    'flooded',
    'trapped',
    'drowning',
    'boat',
    'evacuate',
    'roof',
    'collapse',
    'வெள்ளம்',
    'சிக்கி',
    'படகு',
    'மீட்பு',
    'வெளியேற்ற',
  ],
  police: [
    'police',
    'assault',
    'accident',
    'traffic',
    'missing',
    'hazard',
    'electrocution',
    'theft',
    'காவல்',
    'காவல்துறை',
    'விபத்து',
    'காணவில்லை',
    'பாதுகாப்பு',
  ],
  water: [
    'water',
    'drinking',
    'thirsty',
    'tanker',
    'dehydration',
    'தண்ணீர்',
    'குடிநீர்',
    'நீர்',
    'தாகம்',
  ],
  food: [
    'food',
    'rice',
    'milk',
    'hungry',
    'meal',
    'ration',
    'உணவு',
    'சாப்பாடு',
    'பால்',
    'அரிசி',
    'பசி',
  ],
  shelter: [
    'shelter',
    'tent',
    'blanket',
    'camp',
    'தங்குமிடம்',
    'வீடு',
    'கூரை',
    'முகாம்',
  ],
};

/**
 * Extracts structured emergency request fields from spoken or typed English/Tamil text.
 */
export function extractStructuredVoiceRequest(transcript, fallbackLocation = '') {
  const clean = String(transcript || '').trim();
  const lower = clean.toLowerCase();

  let category = 'other';
  let bestScore = 0;

  for (const [cat, keywords] of Object.entries(TAMIL_AND_ENGLISH_RULES)) {
    const score = keywords.reduce((acc, kw) => (lower.includes(kw) ? acc + 1 : acc), 0);
    if (score > bestScore) {
      bestScore = score;
      category = cat;
    }
  }

  let detectedLocation = fallbackLocation;
  const engLocMatch = clean.match(/\b(?:at|near|in|from)\s+([a-zA-Z0-9\s,.-]{3,60})$/i);
  if (engLocMatch && engLocMatch[1]) {
    detectedLocation = engLocMatch[1].trim();
  }

  return {
    category,
    description: clean,
    approximateLocation: detectedLocation,
  };
}
