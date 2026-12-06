export const NUMERIC_FIELDS = [
  {
    key: 'N',
    label: 'Nitrogen (N)',
    shortLabel: 'N',
    unit: 'kg/ha',
    min: 0,
    max: 140,
    step: 1,
  },
  {
    key: 'P',
    label: 'Phosphorus (P)',
    shortLabel: 'P',
    unit: 'kg/ha',
    min: 5,
    max: 145,
    step: 1,
  },
  {
    key: 'K',
    label: 'Potassium (K)',
    shortLabel: 'K',
    unit: 'kg/ha',
    min: 5,
    max: 205,
    step: 1,
  },
  {
    key: 'temperature',
    label: 'Temperature (°C)',
    shortLabel: 'Temp',
    unit: '°C',
    min: 8,
    max: 45,
    step: 0.5,
  },
  {
    key: 'humidity',
    label: 'Humidity (%)',
    shortLabel: 'Humid',
    unit: '%',
    min: 14,
    max: 100,
    step: 1,
  },
  {
    key: 'ph',
    label: 'Soil pH',
    shortLabel: 'pH',
    unit: 'pH',
    min: 3.5,
    max: 10,
    step: 0.1,
  },
  {
    key: 'rainfall',
    label: 'Rainfall (mm)',
    shortLabel: 'Rain',
    unit: 'mm',
    min: 0,
    max: 300,
    step: 1,
  },
];

export const SOIL_TYPES = ['Alluvial', 'Black', 'Clay', 'Loamy', 'Red', 'Sandy'];

export const SOIL_PROFILES = {
  Alluvial: {
    name: 'Alluvial',
    drainage: 'Moderate–Good',
    texture: 'Fine river silt & sand',
    topsoilHex: '#6F5841',
    subsoilHex: '#8C7257',
    bedrockHex: '#594635',
    grainHex: '#B69D81',
    summary: 'Fertile river-deposited silt rich in potash and lime.',
  },
  Black: {
    name: 'Black',
    drainage: 'Slow (High retention)',
    texture: 'Deep basaltic clay',
    topsoilHex: '#2C2A29',
    subsoilHex: '#3E3A37',
    bedrockHex: '#211F1E',
    grainHex: '#645F5B',
    summary: 'Moisture-retentive regur soil rich in calcium and magnesium.',
  },
  Clay: {
    name: 'Clay',
    drainage: 'Slow',
    texture: 'Dense fine mineral particles',
    topsoilHex: '#7A543E',
    subsoilHex: '#63412E',
    bedrockHex: '#482F21',
    grainHex: '#A67C62',
    summary: 'Heavy, nutrient-binding structure suited to flooded or wetland crops.',
  },
  Loamy: {
    name: 'Loamy',
    drainage: 'Well-drained',
    texture: 'Balanced sand, silt & clay',
    topsoilHex: '#4D3B2B',
    subsoilHex: '#66503C',
    bedrockHex: '#3B2C20',
    grainHex: '#8E755C',
    summary: 'Gold-standard agricultural loam balancing aeration and moisture.',
  },
  Red: {
    name: 'Red',
    drainage: 'Fast–Moderate',
    texture: 'Iron-rich porous crystalline',
    topsoilHex: '#8E4431',
    subsoilHex: '#A55640',
    bedrockHex: '#6D3223',
    grainHex: '#C97B63',
    summary: 'Warm iron-oxide soil ideal for pulses, groundnuts, and orchards.',
  },
  Sandy: {
    name: 'Sandy',
    drainage: 'Rapid',
    texture: 'Coarse quartz & light silt',
    topsoilHex: '#B69564',
    subsoilHex: '#C9AB7B',
    bedrockHex: '#8C7046',
    grainHex: '#DFC79E',
    summary: 'Fast-warming, loose soil suited to melons, palms, and drought crops.',
  },
};

export const CATEGORY_META = {
  grains: {
    label: 'Grains & Cereals',
    image: '/static/images/crop_grains_cereal_1795410890166.jpg',
  },
  legumes: {
    label: 'Legumes & Pulses',
    image: '/static/images/crop_legumes_pulses_1795410891133.jpg',
  },
  fruits: {
    label: 'Orchard & Fruits',
    image: '/static/images/crop_orchard_fruits_1795410888840.jpg',
  },
  fiber: {
    label: 'Fiber & Plantation',
    image: '/static/images/crop_fiber_cash_1795410888578.jpg',
  },
};

export const CROP_DATABASE = [
  {
    id: 'rice',
    name: 'Rice',
    scientificName: 'Oryza sativa',
    category: 'grains',
    season: 'Kharif / Monsoon',
    growthDays: '110–145 days',
    waterDemand: 'High',
    image: '/static/images/rice.jpg',
    idealSoils: ['Clay', 'Alluvial'],
    secondarySoils: ['Loamy'],
    ideal: { N: [80, 22], P: [48, 16], K: [40, 12], temperature: [23.7, 4.2], humidity: [82.3, 8.5], ph: [6.4, 0.9], rainfall: [236, 48] },
    notes: 'Thrives in warm, humid monsoon basins with puddled clay or alluvial subsoils that hold standing water.',
  },
  {
    id: 'maize',
    name: 'Maize',
    scientificName: 'Zea mays',
    category: 'grains',
    season: 'Kharif / Spring',
    growthDays: '90–115 days',
    waterDemand: 'Moderate',
    image: '/static/images/maize.jpg',
    idealSoils: ['Loamy', 'Alluvial'],
    secondarySoils: ['Red', 'Black'],
    ideal: { N: [78, 22], P: [48, 15], K: [20, 10], temperature: [22.4, 4.5], humidity: [65.1, 11], ph: [6.2, 0.8], rainfall: [85, 28] },
    notes: 'High-nitrogen cereal requiring well-aerated loamy seedbeds and consistent moisture during silking.',
  },
  {
    id: 'chickpea',
    name: 'Chickpea',
    scientificName: 'Cicer arietinum',
    category: 'legumes',
    season: 'Rabi / Cool Dry',
    growthDays: '100–120 days',
    waterDemand: 'Low',
    image: '/static/images/chickpea.jpg',
    idealSoils: ['Loamy', 'Black', 'Sandy'],
    secondarySoils: ['Red'],
    ideal: { N: [40, 18], P: [68, 16], K: [80, 16], temperature: [18.9, 3.8], humidity: [17, 7], ph: [7.3, 0.9], rainfall: [80, 25] },
    notes: 'Cool-season nitrogen-fixing pulse suited to low atmospheric humidity and slightly neutral-alkaline soils.',
  },
  {
    id: 'kidneybeans',
    name: 'Kidney Beans',
    scientificName: 'Phaseolus vulgaris',
    category: 'legumes',
    season: 'Cool Temperate',
    growthDays: '85–105 days',
    waterDemand: 'Moderate',
    image: '/static/images/kidneybeans.jpg',
    idealSoils: ['Loamy', 'Clay'],
    secondarySoils: ['Alluvial'],
    ideal: { N: [21, 16], P: [68, 16], K: [20, 10], temperature: [20.1, 4.0], humidity: [21.6, 8], ph: [5.75, 0.65], rainfall: [106, 32] },
    notes: 'Performs best in mildly acidic, friable loam with high phosphorus and low ambient humidity.',
  },
  {
    id: 'pigeonpeas',
    name: 'Pigeon Peas',
    scientificName: 'Cajanus cajan',
    category: 'legumes',
    season: 'Rainfed Kharif',
    growthDays: '140–180 days',
    waterDemand: 'Moderate',
    image: '/static/images/pigeonpeas.jpg',
    idealSoils: ['Red', 'Black', 'Loamy'],
    secondarySoils: ['Alluvial'],
    ideal: { N: [21, 16], P: [68, 16], K: [20, 10], temperature: [27.7, 5.5], humidity: [48.1, 14], ph: [5.8, 1.0], rainfall: [149, 42] },
    notes: 'Deep-rooted hardy legume that endures dry spells and builds soil nitrogen across red and black uplands.',
  },
  {
    id: 'mothbeans',
    name: 'Moth Beans',
    scientificName: 'Vigna aconitifolia',
    category: 'legumes',
    season: 'Arid Kharif',
    growthDays: '70–90 days',
    waterDemand: 'Low',
    image: '/static/images/mothbeans.jpg',
    idealSoils: ['Sandy', 'Red'],
    secondarySoils: ['Loamy'],
    ideal: { N: [21, 16], P: [48, 16], K: [20, 10], temperature: [28.2, 4.8], humidity: [53.2, 13], ph: [6.8, 1.4], rainfall: [51, 22] },
    notes: 'Exceptionally drought-hardy pulse covering warm sandy flats where rainfall remains scarce.',
  },
  {
    id: 'mungbean',
    name: 'Mung Bean',
    scientificName: 'Vigna radiata',
    category: 'legumes',
    season: 'Summer / Early Kharif',
    growthDays: '60–75 days',
    waterDemand: 'Low',
    image: '/static/images/mungbean.jpg',
    idealSoils: ['Loamy', 'Sandy', 'Alluvial'],
    secondarySoils: ['Red'],
    ideal: { N: [21, 16], P: [47, 15], K: [20, 10], temperature: [28.5, 3.8], humidity: [85.5, 8], ph: [6.7, 0.7], rainfall: [48, 18] },
    notes: 'Fast-maturing warm-climate legume preferring humid air with modest rainfall and well-drained soils.',
  },
  {
    id: 'blackgram',
    name: 'Black Gram',
    scientificName: 'Vigna mungo',
    category: 'legumes',
    season: 'Kharif / Summer',
    growthDays: '75–90 days',
    waterDemand: 'Low',
    image: '/static/images/blackgram.jpg',
    idealSoils: ['Black', 'Loamy', 'Clay'],
    secondarySoils: ['Alluvial'],
    ideal: { N: [40, 18], P: [67, 16], K: [19, 9], temperature: [30.0, 4.2], humidity: [65.1, 10], ph: [7.1, 0.75], rainfall: [68, 22] },
    notes: 'Warm-season pulse thriving in moisture-retentive black and loamy soils near neutral pH.',
  },
  {
    id: 'lentil',
    name: 'Lentil',
    scientificName: 'Lens culinaris',
    category: 'legumes',
    season: 'Rabi / Winter',
    growthDays: '105–125 days',
    waterDemand: 'Low',
    image: '/static/images/lentil.jpg',
    idealSoils: ['Alluvial', 'Loamy', 'Black'],
    secondarySoils: ['Clay'],
    ideal: { N: [19, 15], P: [68, 16], K: [19, 9], temperature: [24.5, 4.5], humidity: [64.8, 10], ph: [6.9, 0.8], rainfall: [46, 18] },
    notes: 'Low-input pulse requiring high phosphorus availability and minimal rainfall during pod maturation.',
  },
  {
    id: 'pomegranate',
    name: 'Pomegranate',
    scientificName: 'Punica granatum',
    category: 'fruits',
    season: 'Perennial / Semi-Arid',
    growthDays: '160–180 days',
    waterDemand: 'Moderate',
    image: '/static/images/pomegranate.jpg',
    idealSoils: ['Alluvial', 'Loamy', 'Red'],
    secondarySoils: ['Black', 'Sandy'],
    ideal: { N: [19, 16], P: [19, 12], K: [40, 12], temperature: [21.8, 4.2], humidity: [90.1, 7], ph: [6.4, 0.9], rainfall: [108, 26] },
    notes: 'Resilient orchard crop yielding high-brix fruit with moderate potash and deep alluvial or red loam.',
  },
  {
    id: 'banana',
    name: 'Banana',
    scientificName: 'Musa acuminata',
    category: 'fruits',
    season: 'Year-Round Tropical',
    growthDays: '270–330 days',
    waterDemand: 'High',
    image: '/static/images/banana.jpg',
    idealSoils: ['Alluvial', 'Loamy'],
    secondarySoils: ['Black', 'Clay'],
    ideal: { N: [100, 22], P: [82, 18], K: [50, 14], temperature: [27.4, 3.6], humidity: [80.4, 8], ph: [6.0, 0.75], rainfall: [105, 28] },
    notes: 'Heavy feeder demanding high nitrogen, phosphorus, and humid tropical warmth in deep fertile alluvium.',
  },
  {
    id: 'mango',
    name: 'Mango',
    scientificName: 'Mangifera indica',
    category: 'fruits',
    season: 'Perennial Tropical',
    growthDays: '120–150 days',
    waterDemand: 'Moderate',
    image: '/static/images/mango.jpg',
    idealSoils: ['Alluvial', 'Red', 'Loamy'],
    secondarySoils: ['Sandy'],
    ideal: { N: [20, 16], P: [27, 14], K: [30, 12], temperature: [31.2, 4.2], humidity: [50.2, 10], ph: [5.8, 0.95], rainfall: [95, 24] },
    notes: 'Prefers hot dry flowering periods, deep well-drained alluvial or red soils, and modest soil nitrogen.',
  },
  {
    id: 'grapes',
    name: 'Grapes',
    scientificName: 'Vitis vinifera',
    category: 'fruits',
    season: 'Perennial Vineyard',
    growthDays: '130–160 days',
    waterDemand: 'Low',
    image: '/static/images/grapes.jpg',
    idealSoils: ['Sandy', 'Loamy', 'Red'],
    secondarySoils: ['Black'],
    ideal: { N: [23, 18], P: [132, 20], K: [200, 18], temperature: [23.8, 7.5], humidity: [81.9, 8], ph: [6.0, 0.8], rainfall: [70, 22] },
    notes: 'Distinctive very-high phosphorus and potassium profile favoring porous sandy-loam and red vineyard soils.',
  },
  {
    id: 'watermelon',
    name: 'Watermelon',
    scientificName: 'Citrullus lanatus',
    category: 'fruits',
    season: 'Summer / Zaid',
    growthDays: '80–95 days',
    waterDemand: 'Moderate',
    image: '/static/images/watermelon.jpg',
    idealSoils: ['Sandy', 'Loamy'],
    secondarySoils: ['Alluvial'],
    ideal: { N: [99, 22], P: [17, 12], K: [50, 14], temperature: [25.6, 3.6], humidity: [85.2, 7.5], ph: [6.5, 0.7], rainfall: [51, 18] },
    notes: 'Warm-season cucurbit flourishing in fast-draining riverfront sandy loam with rich nitrogen and potash.',
  },
  {
    id: 'muskmelon',
    name: 'Muskmelon',
    scientificName: 'Cucumis melo',
    category: 'fruits',
    season: 'Summer / Zaid',
    growthDays: '75–90 days',
    waterDemand: 'Low',
    image: '/static/images/muskmelon.jpg',
    idealSoils: ['Sandy', 'Loamy'],
    secondarySoils: ['Alluvial'],
    ideal: { N: [100, 22], P: [18, 12], K: [50, 14], temperature: [28.7, 3.5], humidity: [92.3, 6.5], ph: [6.4, 0.65], rainfall: [25, 14] },
    notes: 'Thrives in hot sunlit sandy beds with high nitrogen, low rainfall, and sweet sugar accumulation.',
  },
  {
    id: 'apple',
    name: 'Apple',
    scientificName: 'Malus domestica',
    category: 'fruits',
    season: 'Temperate Highland',
    growthDays: '150–180 days',
    waterDemand: 'Moderate',
    image: '/static/images/apple.jpg',
    idealSoils: ['Loamy', 'Alluvial'],
    secondarySoils: ['Red'],
    ideal: { N: [21, 16], P: [134, 20], K: [200, 18], temperature: [22.6, 4.0], humidity: [92.3, 6.5], ph: [5.9, 0.7], rainfall: [113, 24] },
    notes: 'Cool-temperate orchard crop characterized by elevated phosphorus and potassium in deep fertile loam.',
  },
  {
    id: 'orange',
    name: 'Orange',
    scientificName: 'Citrus × sinensis',
    category: 'fruits',
    season: 'Subtropical Perennial',
    growthDays: '210–260 days',
    waterDemand: 'Moderate',
    image: '/static/images/orange.jpg',
    idealSoils: ['Loamy', 'Alluvial', 'Red'],
    secondarySoils: ['Sandy'],
    ideal: { N: [20, 16], P: [17, 12], K: [10, 8], temperature: [22.8, 5.5], humidity: [92.2, 7], ph: [7.0, 0.9], rainfall: [110, 26] },
    notes: 'Subtropical citrus adaptable to modest NPK inputs when grown in well-drained neutral loam.',
  },
  {
    id: 'papaya',
    name: 'Papaya',
    scientificName: 'Carica papaya',
    category: 'fruits',
    season: 'Tropical Perennial',
    growthDays: '240–300 days',
    waterDemand: 'High',
    image: '/static/images/papaya.jpg',
    idealSoils: ['Alluvial', 'Loamy', 'Sandy'],
    secondarySoils: ['Red'],
    ideal: { N: [50, 20], P: [59, 16], K: [50, 14], temperature: [33.7, 5.5], humidity: [92.4, 6.5], ph: [6.7, 0.7], rainfall: [143, 55] },
    notes: 'Heat-loving tropical fruit requiring warm temperatures, high humidity, and zero waterlogging.',
  },
  {
    id: 'coconut',
    name: 'Coconut',
    scientificName: 'Cocos nucifera',
    category: 'fruits',
    season: 'Coastal Tropical',
    growthDays: 'Perennial Palm',
    waterDemand: 'High',
    image: '/static/images/coconut.jpg',
    idealSoils: ['Sandy', 'Alluvial', 'Red'],
    secondarySoils: ['Loamy'],
    ideal: { N: [22, 16], P: [17, 12], K: [31, 12], temperature: [27.4, 3.8], humidity: [94.8, 6.5], ph: [6.0, 0.75], rainfall: [176, 42] },
    notes: 'Coastal palm flourishing in humid maritime air, generous tropical rainfall, and porous sandy soils.',
  },
  {
    id: 'cotton',
    name: 'Cotton',
    scientificName: 'Gossypium hirsutum',
    category: 'fiber',
    season: 'Kharif / Warm Season',
    growthDays: '150–180 days',
    waterDemand: 'Moderate',
    image: '/static/images/cotton.jpg',
    idealSoils: ['Black', 'Alluvial'],
    secondarySoils: ['Loamy', 'Red'],
    ideal: { N: [118, 22], P: [46, 15], K: [20, 10], temperature: [24.0, 3.5], humidity: [79.8, 8], ph: [6.9, 0.8], rainfall: [80, 24] },
    notes: 'High-nitrogen fiber crop classically paired with deep black cotton soil that retains subsoil moisture.',
  },
  {
    id: 'jute',
    name: 'Jute',
    scientificName: 'Corchorus olitorius',
    category: 'fiber',
    season: 'Monsoon Delta',
    growthDays: '110–135 days',
    waterDemand: 'High',
    image: '/static/images/jute.jpg',
    idealSoils: ['Alluvial', 'Loamy', 'Clay'],
    secondarySoils: ['Black'],
    ideal: { N: [78, 20], P: [47, 15], K: [40, 12], temperature: [25.0, 3.5], humidity: [79.6, 8.5], ph: [6.7, 0.85], rainfall: [175, 38] },
    notes: 'Deltaic bast-fiber crop thriving in fertile river alluvium under warm, humid monsoon skies.',
  },
  {
    id: 'coffee',
    name: 'Coffee',
    scientificName: 'Coffea arabica',
    category: 'fiber',
    season: 'Highland Estate',
    growthDays: 'Perennial Estate',
    waterDemand: 'High',
    image: '/static/images/coffee.jpg',
    idealSoils: ['Loamy', 'Red'],
    secondarySoils: ['Alluvial'],
    ideal: { N: [101, 22], P: [29, 14], K: [30, 12], temperature: [25.5, 3.8], humidity: [58.9, 10], ph: [6.8, 0.8], rainfall: [158, 38] },
    notes: 'Shade-grown highland plantation crop demanding nitrogen-rich organic loam, red hill soils, and steady rain.',
  },
];

export const FIELD_PRESETS = [
  {
    id: 'monsoon-paddy',
    label: 'Monsoon Paddy',
    values: { N: 86, P: 46, K: 42, temperature: 24.5, humidity: 84, ph: 6.4, rainfall: 242, soil: 'Clay' },
  },
  {
    id: 'deccan-cotton',
    label: 'Black-Soil Cotton',
    values: { N: 120, P: 45, K: 20, temperature: 24.5, humidity: 80, ph: 6.9, rainfall: 82, soil: 'Black' },
  },
  {
    id: 'highland-coffee',
    label: 'Estate Coffee',
    values: { N: 104, P: 28, K: 31, temperature: 25.0, humidity: 60, ph: 6.7, rainfall: 162, soil: 'Loamy' },
  },
  {
    id: 'dryland-chickpea',
    label: 'Dryland Chickpea',
    values: { N: 40, P: 68, K: 80, temperature: 19.0, humidity: 18, ph: 7.3, rainfall: 78, soil: 'Loamy' },
  },
  {
    id: 'coastal-coconut',
    label: 'Coastal Palm',
    values: { N: 24, P: 18, K: 32, temperature: 27.5, humidity: 94, ph: 6.0, rainfall: 184, soil: 'Sandy' },
  },
  {
    id: 'vineyard-grapes',
    label: 'High-Potash Vineyard',
    values: { N: 25, P: 132, K: 198, temperature: 23.5, humidity: 81, ph: 6.1, rainfall: 68, soil: 'Red' },
  },
];

export function recommendCrops(input) {
  const weights = {
    N: 1.15,
    P: 1.15,
    K: 1.25,
    temperature: 1.2,
    humidity: 1.25,
    ph: 0.9,
    rainfall: 1.35,
  };

  return CROP_DATABASE.map((crop) => {
    let weightedSqDist = 0;
    let totalWeight = 0;
    const diagnostics = [];

    for (const spec of NUMERIC_FIELDS) {
      const [mean, tol] = crop.ideal[spec.key];
      const actual = input[spec.key];
      const z = (actual - mean) / tol;
      const w = weights[spec.key];
      weightedSqDist += w * z * z;
      totalWeight += w;

      const idealMin = Math.max(spec.min, Number((mean - tol).toFixed(1)));
      const idealMax = Math.min(spec.max, Number((mean + tol).toFixed(1)));
      const status = actual < idealMin ? 'low' : actual > idealMax ? 'high' : 'optimal';
      const fitPercent = Math.round(Math.exp(-0.42 * z * z) * 100);

      diagnostics.push({
        key: spec.key,
        label: spec.label,
        shortLabel: spec.shortLabel,
        unit: spec.unit,
        actual,
        idealMean: mean,
        idealMin,
        idealMax,
        status,
        fitPercent,
      });
    }

    const meanSqDist = weightedSqDist / totalWeight;
    const rawFit = Math.exp(-0.34 * meanSqDist);
    const soilFit = crop.idealSoils.includes(input.soil)
      ? 'Ideal'
      : crop.secondarySoils.includes(input.soil)
        ? 'Compatible'
        : 'Suboptimal';
    const soilMult = soilFit === 'Ideal' ? 1.0 : soilFit === 'Compatible' ? 0.92 : 0.78;
    const matchScore = Math.min(99.4, Math.max(8.0, Number((rawFit * soilMult * 100).toFixed(1))));

    const advisory = [];
    if (soilFit === 'Ideal') {
      advisory.push(`${input.soil} soil aligns directly with ${crop.name}'s root structure and drainage profile.`);
    } else if (soilFit === 'Compatible') {
      advisory.push(`${input.soil} soil is workable for ${crop.name}; organic compost will improve moisture buffering.`);
    } else {
      advisory.push(`${crop.name} prefers ${crop.idealSoils.join(' or ')} soil; consider raised beds or texture amendment for ${input.soil} ground.`);
    }

    const biggestGaps = diagnostics
      .filter((d) => d.status !== 'optimal')
      .sort((a, b) => a.fitPercent - b.fitPercent)
      .slice(0, 2);

    for (const gap of biggestGaps) {
      if (gap.status === 'low') {
        advisory.push(`${gap.label} (${gap.actual} ${gap.unit}) sits below the ${gap.idealMin}–${gap.idealMax} ${gap.unit} optimal envelope.`);
      } else {
        advisory.push(`${gap.label} (${gap.actual} ${gap.unit}) exceeds the ${gap.idealMin}–${gap.idealMax} ${gap.unit} optimal envelope.`);
      }
    }

    if (biggestGaps.length === 0) {
      advisory.push(`All seven soil nutrient and climate indicators fall cleanly within ${crop.name}'s target agronomic band.`);
    }

    return { crop, matchScore, soilFit, diagnostics, advisory };
  }).sort((a, b) => b.matchScore - a.matchScore);
}

export function validateFormInputs(form) {
  const errors = {};
  const errorList = [];
  const parsed = { soil: form.soil };

  for (const field of NUMERIC_FIELDS) {
    const raw = String(form[field.key] ?? '').trim();
    const val = Number(raw);

    if (raw === '' || Number.isNaN(val)) {
      const msg = `${field.label} is required.`;
      errors[field.key] = msg;
      errorList.push(msg);
    } else if (val < field.min || val > field.max) {
      const msg = `${field.label} must be between ${field.min} and ${field.max}.`;
      errors[field.key] = msg;
      errorList.push(msg);
    } else {
      parsed[field.key] = val;
    }
  }

  return {
    valid: errorList.length === 0,
    errors,
    errorList,
    parsed: errorList.length === 0 ? parsed : null,
  };
}