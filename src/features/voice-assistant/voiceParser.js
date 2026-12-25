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
    'மருத்துவம்',
    'மருந்து',
    'மருத்துவர்',
    'காயம்',
    'காய்ச்சல்',
    'மருத்துவமனை',
    'ஆம்புலன்ஸ்',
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
    'flooded',
    'trapped',
    'roof',
    'evacuate',
    'tent',
    'blanket',
    'தங்குமிடம்',
    'வெள்ளம்',
    'வீடு',
    'கூரை',
    'பாதுகாப்பு',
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

  // Extract location hint after "at ", "near ", "in ", or Tamil "அருகில்"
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
