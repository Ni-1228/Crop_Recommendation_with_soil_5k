import {
  CATEGORY_META,
  CROP_DATABASE,
  FIELD_PRESETS,
  NUMERIC_FIELDS,
  recommendCrops,
  SOIL_PROFILES,
  SOIL_TYPES,
  validateFormInputs,
} from './crops-data.js';
import { FieldCanvasAnimator } from './field-canvas.js';

const STORAGE_KEY = 'terracrop_saved_runs_v1';
const SVG_NS = 'http://www.w3.org/2000/svg';

// Application State
const state = {
  formStrings: { ...toStringMap(FIELD_PRESETS[0].values) },
  activePresetId: FIELD_PRESETS[0].id,
  selectedCandidateIdx: 0,
  hasSubmitted: false,
  hoveredRadarIdx: null,
  atlasCategory: 'all',
  atlasSoil: 'All',
  atlasQuery: '',
  savedRuns: loadSavedRuns(),
  matches: [],
  showNutrients: true,
  paused: false,
  ml: null, // result from the Flask model (null = showing the live estimate)
};

function toStringMap(values) {
  return {
    N: String(values.N),
    P: String(values.P),
    K: String(values.K),
    temperature: String(values.temperature),
    humidity: String(values.humidity),
    ph: String(values.ph),
    rainfall: String(values.rainfall),
    soil: values.soil,
  };
}

function loadSavedRuns() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function persistSavedRuns() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.savedRuns));
  } catch {
    // Ignore storage quota errors
  }
}

function getClampedInput() {
  const out = { soil: state.formStrings.soil };
  for (const field of NUMERIC_FIELDS) {
    const raw = String(state.formStrings[field.key] ?? '').trim();
    const num = Number(raw);
    if (raw === '' || Number.isNaN(num)) {
      out[field.key] = Number(((field.min + field.max) / 2).toFixed(1));
    } else {
      out[field.key] = Math.min(field.max, Math.max(field.min, num));
    }
  }
  return out;
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function svgEl(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    node.setAttribute(k, String(v));
  }
  return node;
}

function downloadCsv(filename, headers, rows) {
  const escapeCell = (val) => `"${String(val).replace(/"/g, '""')}"`;
  const csv = [headers.join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\n') + '\n';
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// DOM References
const formEl = document.getElementById('cropForm');
const errorBox = document.getElementById('errorBox');
const soilSelect = document.getElementById('soil');
const soilDrainageHint = document.getElementById('soilDrainageHint');
const soilSwatchesEl = document.getElementById('soilSwatches');
const presetBarEl = document.getElementById('presetBar');
const submitBtn = document.getElementById('submitBtn');
const submitBtnText = document.getElementById('submitBtnText');
const resetFormBtn = document.getElementById('resetFormBtn');
const headerRunBtn = document.getElementById('headerRunBtn');

const fieldCanvas = document.getElementById('fieldCanvas');
const simSoilLabel = document.getElementById('simSoilLabel');
const simTempLabel = document.getElementById('simTempLabel');
const simRainLabel = document.getElementById('simRainLabel');
const simCropLabel = document.getElementById('simCropLabel');
const npkLegend = document.getElementById('npkLegend');
const legendN = document.getElementById('legendN');
const legendP = document.getElementById('legendP');
const legendK = document.getElementById('legendK');
const toggleNutrientsBtn = document.getElementById('toggleNutrientsBtn');
const togglePauseBtn = document.getElementById('togglePauseBtn');

const phStatusText = document.getElementById('phStatusText');
const phValueText = document.getElementById('phValueText');
const phNeedle = document.getElementById('phNeedle');
const soilFooterTitle = document.getElementById('soilFooterTitle');
const soilFooterSummary = document.getElementById('soilFooterSummary');

const recMetaLine = document.getElementById('recMetaLine');
const recHeadlineWrap = document.getElementById('recHeadlineWrap');
const recCropName = document.getElementById('recCropName');
const recSciName = document.getElementById('recSciName');
const recMatchScore = document.getElementById('recMatchScore');
const candidateTabs = document.getElementById('candidateTabs');
const saveRunBtn = document.getElementById('saveRunBtn');
const exportCsvBtn = document.getElementById('exportCsvBtn');
const recCropImg = document.getElementById('recCropImg');
const recImgFallback = document.getElementById('recImgFallback');
const recFallbackName = document.getElementById('recFallbackName');
const recFallbackCat = document.getElementById('recFallbackCat');
const recImgCaption = document.getElementById('recImgCaption');
const recCropNotes = document.getElementById('recCropNotes');
const recAdvisoryList = document.getElementById('recAdvisoryList');
const radarSvg = document.getElementById('radarSvg');
const radarLegendCrop = document.getElementById('radarLegendCrop');
const radarReadout = document.getElementById('radarReadout');
const diagnosticsGrid = document.getElementById('diagnosticsGrid');

const atlasSearch = document.getElementById('atlasSearch');
const atlasSoilFilter = document.getElementById('atlasSoilFilter');
const atlasCategoryTabs = document.getElementById('atlasCategoryTabs');
const atlasCount = document.getElementById('atlasCount');
const atlasGrid = document.getElementById('atlasGrid');

const historyActions = document.getElementById('historyActions');
const historyEmpty = document.getElementById('historyEmpty');
const historyTableWrap = document.getElementById('historyTableWrap');
const historyTbody = document.getElementById('historyTbody');
const exportAllRunsBtn = document.getElementById('exportAllRunsBtn');
const clearRunsBtn = document.getElementById('clearRunsBtn');

// Initialize 60fps HTML5 Canvas Field Animator
const animator = new FieldCanvasAnimator(fieldCanvas);

// Image fallback protection
recCropImg.addEventListener('error', () => {
  recCropImg.classList.add('hidden');
  recImgFallback.classList.remove('hidden');
});

function syncFormDomFromState() {
  for (const field of NUMERIC_FIELDS) {
    const inputEl = document.getElementById(field.key);
    const sliderEl = document.getElementById(`${field.key}-slider`);
    const raw = state.formStrings[field.key];
    if (inputEl && inputEl.value !== raw) {
      inputEl.value = raw;
    }
    if (sliderEl) {
      const parsed = Number(raw);
      const clamped =
        raw.trim() === '' || Number.isNaN(parsed)
          ? field.min
          : Math.min(field.max, Math.max(field.min, parsed));
      sliderEl.value = String(clamped);
    }
  }
  soilSelect.value = state.formStrings.soil;
  soilDrainageHint.textContent = SOIL_PROFILES[state.formStrings.soil].drainage;
  renderSoilSwatches();
  renderPresets();
}

function renderPresets() {
  // Keep label span, rebuild buttons
  const label = presetBarEl.querySelector('span');
  presetBarEl.innerHTML = '';
  if (label) presetBarEl.appendChild(label);

  for (const preset of FIELD_PRESETS) {
    const active = state.activePresetId === preset.id;
    const btn = el(
      'button',
      `px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
        active
          ? 'bg-[#246137] text-white border-[#246137]'
          : 'bg-white text-[#2F4135] border-[#D4DFD5] hover:border-[#9EB4A3] hover:bg-[#F3F7F4]'
      }`,
      preset.label
    );
    btn.type = 'button';
    btn.addEventListener('click', () => {
      applyInputValues(preset.values, preset.id, true);
    });
    presetBarEl.appendChild(btn);
  }
}

function renderSoilSwatches() {
  soilSwatchesEl.innerHTML = '';
  for (const soil of SOIL_TYPES) {
    const profile = SOIL_PROFILES[soil];
    const active = state.formStrings.soil === soil;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.title = `${soil}: ${profile.texture}`;
    btn.setAttribute('aria-label', `Select ${soil} soil`);
    btn.setAttribute('aria-pressed', String(active));
    btn.className = `h-6 rounded-md border transition-transform cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#246137] ${
      active ? 'border-[#18241C] ring-2 ring-[#246137]/30 scale-105' : 'border-black/15 hover:scale-105'
    }`;
    btn.style.backgroundColor = profile.topsoilHex;
    btn.addEventListener('click', () => {
      state.formStrings.soil = soil;
      state.activePresetId = null;
      state.selectedCandidateIdx = 0;
      state.ml = null;
      resetSaveButtonText();
      syncFormDomFromState();
      recomputeAndRender(false);
    });
    soilSwatchesEl.appendChild(btn);
  }
}

function clearValidationUI() {
  errorBox.classList.add('hidden');
  errorBox.classList.remove('anim-shake');
  errorBox.innerHTML = '';
  for (const field of NUMERIC_FIELDS) {
    const inputEl = document.getElementById(field.key);
    if (inputEl) {
      inputEl.classList.remove('input-invalid');
      inputEl.removeAttribute('aria-invalid');
    }
  }
}

function showValidationErrors(errors, errorList) {
  for (const field of NUMERIC_FIELDS) {
    const inputEl = document.getElementById(field.key);
    if (!inputEl) continue;
    if (errors[field.key]) {
      inputEl.classList.add('input-invalid');
      inputEl.setAttribute('aria-invalid', 'true');
    } else {
      inputEl.classList.remove('input-invalid');
      inputEl.removeAttribute('aria-invalid');
    }
  }

  errorBox.innerHTML = '';
  const header = el('div', 'font-semibold text-sm', 'Please correct the following field values:');
  const ul = el('ul', 'list-disc pl-5 space-y-0.5 leading-relaxed');
  for (const msg of errorList) {
    ul.appendChild(el('li', '', msg));
  }
  errorBox.appendChild(header);
  errorBox.appendChild(ul);
  errorBox.classList.remove('hidden');

  // Re-trigger shake animation cleanly
  errorBox.classList.remove('anim-shake');
  void errorBox.offsetWidth;
  errorBox.classList.add('anim-shake');
}

function resetSaveButtonText() {
  saveRunBtn.textContent = 'Save Analysis';
}

function renderSimulatorReadouts(input, activeMatch) {
  const soil = SOIL_PROFILES[input.soil];
  simSoilLabel.textContent = `${soil.name} Soil`;
  simTempLabel.textContent = `${input.temperature.toFixed(1)}°C`;
  simRainLabel.textContent = `${Math.round(input.rainfall)} mm`;
  simCropLabel.textContent = activeMatch.crop.name;

  legendN.textContent = `N ${Math.round(input.N)}`;
  legendP.textContent = `P ${Math.round(input.P)}`;
  legendK.textContent = `K ${Math.round(input.K)}`;
  npkLegend.classList.toggle('hidden', !state.showNutrients);

  // pH meter
  const phPct = Math.min(100, Math.max(0, ((input.ph - 3.5) / (10 - 3.5)) * 100));
  phNeedle.style.left = `${phPct.toFixed(1)}%`;
  phValueText.textContent = `pH ${input.ph.toFixed(1)}`;
  if (input.ph < 5.5) {
    phStatusText.textContent = 'Acidic';
    phStatusText.className = 'font-semibold text-amber-700';
  } else if (input.ph <= 7.5) {
    phStatusText.textContent = 'Optimal Neutral';
    phStatusText.className = 'font-semibold text-[#1D5B30]';
  } else {
    phStatusText.textContent = 'Alkaline';
    phStatusText.className = 'font-semibold text-sky-700';
  }

  soilFooterTitle.textContent = `${soil.name} Profile · ${soil.drainage}`;
  soilFooterSummary.textContent = soil.summary;
}

function renderRadarChart(input, match) {
  const size = 280;
  const cx = size / 2;
  const cy = size / 2;
  const maxRadius = 92;
  const count = NUMERIC_FIELDS.length;

  const getPt = (idx, norm) => {
    const angle = (Math.PI * 2 * idx) / count - Math.PI / 2;
    const r = Math.min(1, Math.max(0.06, norm)) * maxRadius;
    return { x: cx + Math.cos(angle) * r, y: cy + Math.sin(angle) * r };
  };

  const userPts = NUMERIC_FIELDS.map((f, i) =>
    getPt(i, (input[f.key] - f.min) / (f.max - f.min))
  );
  const idealPts = NUMERIC_FIELDS.map((f, i) =>
    getPt(i, (match.crop.ideal[f.key][0] - f.min) / (f.max - f.min))
  );

  const ptsToStr = (pts) => pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  radarSvg.innerHTML = '';

  // Concentric rings
  for (const ring of [0.25, 0.5, 0.75, 1]) {
    const rPts = NUMERIC_FIELDS.map((_, i) => getPt(i, ring));
    radarSvg.appendChild(
      svgEl('polygon', {
        points: ptsToStr(rPts),
        fill: 'none',
        stroke: '#DCE4DD',
        'stroke-width': 1,
      })
    );
  }

  // Spokes & axis labels
  NUMERIC_FIELDS.forEach((field, idx) => {
    const outer = getPt(idx, 1);
    const labelPos = getPt(idx, 1.24);
    const isHov = state.hoveredRadarIdx === idx;

    radarSvg.appendChild(
      svgEl('line', {
        x1: cx,
        y1: cy,
        x2: outer.x.toFixed(1),
        y2: outer.y.toFixed(1),
        stroke: isHov ? '#246137' : '#DCE4DD',
        'stroke-width': isHov ? 1.5 : 1,
      })
    );

    const txt = svgEl('text', {
      x: labelPos.x.toFixed(1),
      y: labelPos.y.toFixed(1),
      'text-anchor': 'middle',
      'dominant-baseline': 'middle',
      class: `text-[11px] font-mono ${isHov ? 'fill-[#1D5B30] font-semibold' : 'fill-[#526358]'}`,
    });
    txt.textContent = field.shortLabel;
    radarSvg.appendChild(txt);
  });

  // Ideal crop polygon
  radarSvg.appendChild(
    svgEl('polygon', {
      points: ptsToStr(idealPts),
      fill: 'rgba(100, 116, 139, 0.08)',
      stroke: '#64748B',
      'stroke-width': 1.5,
      'stroke-dasharray': '4 3',
    })
  );

  // User field polygon
  radarSvg.appendChild(
    svgEl('polygon', {
      points: ptsToStr(userPts),
      fill: 'rgba(36, 97, 55, 0.18)',
      stroke: '#246137',
      'stroke-width': 2,
    })
  );

  // Interactive vertices
  userPts.forEach((pt, idx) => {
    const field = NUMERIC_FIELDS[idx];
    const isHov = state.hoveredRadarIdx === idx;
    const g = svgEl('g', {
      tabindex: '0',
      role: 'button',
      'aria-label': `${field.label}: your value ${input[field.key]} ${field.unit}, ideal ${match.crop.ideal[field.key][0]} ${field.unit}`,
      class: 'outline-none',
    });

    g.appendChild(svgEl('circle', { cx: pt.x.toFixed(1), cy: pt.y.toFixed(1), r: 12, fill: 'transparent' }));
    g.appendChild(
      svgEl('circle', {
        cx: pt.x.toFixed(1),
        cy: pt.y.toFixed(1),
        r: isHov ? 5 : 3.5,
        fill: isHov ? '#18241C' : '#246137',
        stroke: '#FFFFFF',
        'stroke-width': 1.5,
      })
    );

    const activate = () => {
      state.hoveredRadarIdx = idx;
      renderRadarReadout(match);
      renderRadarChart(input, match);
    };
    const clear = () => {
      state.hoveredRadarIdx = null;
      renderRadarReadout(match);
      renderRadarChart(input, match);
    };

    g.addEventListener('mouseenter', activate);
    g.addEventListener('mouseleave', clear);
    g.addEventListener('focus', activate);
    g.addEventListener('blur', clear);

    radarSvg.appendChild(g);
  });

  renderRadarReadout(match);
}

function renderRadarReadout(match) {
  radarReadout.innerHTML = '';
  if (state.hoveredRadarIdx === null) {
    radarReadout.className =
      'w-full mt-1 px-3 py-2 rounded-lg bg-[#F4F7F4] border border-[#E2EAE3] text-xs min-h-[38px] flex items-center justify-between text-[#5A6B5F]';
    radarReadout.textContent =
      'Hover or focus any axis vertex to inspect exact nutrient and climate tolerances.';
    return;
  }

  const d = match.diagnostics[state.hoveredRadarIdx];
  radarReadout.className =
    'w-full mt-1 px-3 py-2 rounded-lg bg-[#F4F7F4] border border-[#E2EAE3] text-xs min-h-[38px] flex items-center justify-between';
  radarReadout.appendChild(el('span', 'font-medium text-[#18241C]', d.label));
  const detail = el('span', 'font-mono tabular-nums text-[#3D4E42]');
  detail.append('Input ');
  detail.appendChild(el('strong', 'text-[#18241C]', String(d.actual)));
  detail.append(' · Ideal ');
  detail.appendChild(el('strong', 'text-[#246137]', `${d.idealMin}–${d.idealMax}`));
  detail.append(` ${d.unit}`);
  radarReadout.appendChild(detail);
}

function renderRecommendation(input, animateText = false) {
  const topCandidates = state.matches.slice(0, 4);
  const activeMatch = topCandidates[state.selectedCandidateIdx] || topCandidates[0];
  if (!activeMatch) return;

  const meta = CATEGORY_META[activeMatch.crop.category];
  const headline = state.ml ? 'ML Model Recommendation' : 'Live Agronomic Estimate';
  recMetaLine.textContent = `${headline} · ${meta.label} · ${activeMatch.crop.season}`;

  // Anomaly caution + model status (new elements in dashboard.html)
  const anomalyBox = document.getElementById('anomalyBox');
  const anomalyText = document.getElementById('anomalyText');
  const modelStatus = document.getElementById('modelStatus');
  const flagged = Boolean(state.ml && state.ml.is_anomaly);
  anomalyBox.classList.toggle('hidden', !flagged);
  anomalyText.textContent = flagged ? state.ml.anomaly_message || '' : '';
  if (state.ml) {
    modelStatus.textContent = `model.pkl · saved to MySQL: ${state.ml.saved_to_database ? 'yes' : 'no (database not reachable)'}`;
  } else {
    modelStatus.textContent = state.mlError || 'Press Recommend Crop to run model.pkl';
  }

  recCropName.textContent = activeMatch.crop.name;
  recSciName.textContent = activeMatch.crop.scientificName;
  recMatchScore.innerHTML = '';
  recMatchScore.append(activeMatch.matchScore.toFixed(1));
  recMatchScore.appendChild(el('span', 'text-sm font-normal text-[#5A6C60] ml-0.5', '%'));

  if (animateText) {
    recHeadlineWrap.classList.remove('anim-fade-up');
    recMatchScore.classList.remove('anim-pop');
    void recHeadlineWrap.offsetWidth;
    recHeadlineWrap.classList.add('anim-fade-up');
    recMatchScore.classList.add('anim-pop');
  }

  // Candidate tabs
  candidateTabs.innerHTML = '';
  topCandidates.forEach((cand, idx) => {
    const selected = idx === state.selectedCandidateIdx;
    const btn = el(
      'button',
      `px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
        selected ? 'bg-white text-[#18241C] shadow-xs' : 'text-[#4E6054] hover:text-[#18241C]'
      }`
    );
    btn.type = 'button';
    btn.setAttribute('role', 'tab');
    btn.setAttribute('aria-selected', String(selected));
    btn.appendChild(el('span', '', `${idx + 1}. ${cand.crop.name}`));
    btn.appendChild(el('span', 'ml-1.5 font-mono tabular-nums text-[#246137]', `${cand.matchScore.toFixed(0)}%`));
    btn.addEventListener('click', () => {
      state.selectedCandidateIdx = idx;
      state.hoveredRadarIdx = null;
      resetSaveButtonText();
      const live = getClampedInput();
      const chosen = state.matches[idx];
      animator.updateState(live, chosen.crop.category, true);
      renderSimulatorReadouts(live, chosen);
      renderRecommendation(live, true);
      renderAtlas();
    });
    candidateTabs.appendChild(btn);
  });

  // Specimen photo + fallback
  recImgFallback.classList.add('hidden');
  recCropImg.classList.remove('hidden');
  recCropImg.src = activeMatch.crop.image || meta.image;
  recCropImg.alt = `${activeMatch.crop.name} (${activeMatch.crop.scientificName}) cultivation specimen`;
  recFallbackName.textContent = activeMatch.crop.name;
  recFallbackCat.textContent = meta.label;
  recImgCaption.textContent = `Cycle: ${activeMatch.crop.growthDays} · Water: ${activeMatch.crop.waterDemand} · Soil Fit: ${activeMatch.soilFit}`;

  recCropNotes.textContent = activeMatch.crop.notes;

  // Advisory list
  recAdvisoryList.innerHTML = '';
  activeMatch.advisory.forEach((note, idx) => {
    const li = el('li', 'flex items-start gap-2');
    li.appendChild(el('span', 'font-mono text-[#246137] mt-0.5', `${idx + 1}.`));
    li.appendChild(el('span', '', note));
    recAdvisoryList.appendChild(li);
  });

  radarLegendCrop.textContent = `${activeMatch.crop.name} Ideal`;
  renderRadarChart(input, activeMatch);

  // Per-parameter diagnostics grid (text + glyph, never color-only)
  diagnosticsGrid.innerHTML = '';
  for (const d of activeMatch.diagnostics) {
    const row = el('div', 'flex items-center justify-between py-1 border-b border-[#F0F4F0]');
    row.appendChild(el('span', 'text-[#4B5C51] font-medium', d.shortLabel));

    const right = el('div', 'flex items-center gap-2 font-mono tabular-nums');
    const valSpan = el('span', 'text-[#18241C] font-semibold');
    valSpan.append(String(d.actual));
    valSpan.appendChild(el('span', 'text-[10px] text-[#6A7B6F] ml-0.5', d.unit));
    right.appendChild(valSpan);

    if (d.status === 'optimal') {
      right.appendChild(el('span', 'text-[#1E6034] font-sans font-medium', '✓ Optimal'));
    } else if (d.status === 'low') {
      right.appendChild(el('span', 'text-[#A15C07] font-sans font-medium', '↓ Low'));
    } else {
      right.appendChild(el('span', 'text-[#9E2B25] font-sans font-medium', '↑ High'));
    }

    row.appendChild(right);
    diagnosticsGrid.appendChild(row);
  }
}

function renderAtlasTabs() {
  const tabs = [
    ['all', 'All Crops'],
    ['grains', 'Grains & Cereals'],
    ['legumes', 'Legumes & Pulses'],
    ['fruits', 'Orchard & Fruits'],
    ['fiber', 'Fiber & Plantation'],
  ];
  atlasCategoryTabs.innerHTML = '';
  for (const [key, label] of tabs) {
    const active = state.atlasCategory === key;
    const btn = el(
      'button',
      `px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
        active ? 'bg-white text-[#18241C] shadow-xs' : 'text-[#4B5D51] hover:text-[#18241C]'
      }`,
      label
    );
    btn.type = 'button';
    btn.addEventListener('click', () => {
      state.atlasCategory = key;
      renderAtlasTabs();
      renderAtlas();
    });
    atlasCategoryTabs.appendChild(btn);
  }
}

function renderAtlas() {
  const activeCropId = state.matches[state.selectedCandidateIdx]?.crop.id ?? '';
  const q = state.atlasQuery.trim().toLowerCase();

  const filtered = CROP_DATABASE.filter((crop) => {
    if (state.atlasCategory !== 'all' && crop.category !== state.atlasCategory) return false;
    if (
      state.atlasSoil !== 'All' &&
      !crop.idealSoils.includes(state.atlasSoil) &&
      !crop.secondarySoils.includes(state.atlasSoil)
    ) {
      return false;
    }
    if (q) {
      return (
        crop.name.toLowerCase().includes(q) ||
        crop.scientificName.toLowerCase().includes(q) ||
        crop.season.toLowerCase().includes(q)
      );
    }
    return true;
  });

  atlasCount.textContent = `Showing ${filtered.length} of ${CROP_DATABASE.length} crops`;
  atlasGrid.innerHTML = '';

  if (filtered.length === 0) {
    const empty = el('div', 'col-span-full bg-white border border-[#D8E2D8] rounded-xl p-10 text-center');
    empty.appendChild(el('p', 'text-sm font-medium text-[#18241C]', 'No crops match the active filters.'));
    empty.appendChild(el('p', 'text-xs text-[#5A6C60] mt-1', 'Clear your search query or switch soil type to inspect more cultivars.'));
    const resetBtn = el(
      'button',
      'mt-4 px-4 py-2 text-xs font-medium text-white bg-[#246137] hover:bg-[#1C4D2B] rounded-lg transition-colors cursor-pointer',
      'Reset Filters'
    );
    resetBtn.type = 'button';
    resetBtn.addEventListener('click', () => {
      state.atlasCategory = 'all';
      state.atlasSoil = 'All';
      state.atlasQuery = '';
      atlasSearch.value = '';
      atlasSoilFilter.value = 'All';
      renderAtlasTabs();
      renderAtlas();
    });
    empty.appendChild(resetBtn);
    atlasGrid.appendChild(empty);
    return;
  }

  for (const crop of filtered) {
    const meta = CATEGORY_META[crop.category];
    const isCurrent = crop.id === activeCropId;

    const card = el(
      'article',
      `bg-white rounded-xl border overflow-hidden flex flex-col justify-between transition-colors anim-fade-up ${
        isCurrent ? 'border-[#246137] ring-1 ring-[#246137]/25' : 'border-[#D8E2D8]'
      }`
    );

    const top = el('div');
    const media = el('div', 'relative aspect-[16/9] bg-[#E8EFE9] overflow-hidden');
    const img = document.createElement('img');
    img.src = crop.image || meta.image;
    img.alt = `${crop.name} botanical category preview`;
    img.referrerPolicy = 'no-referrer';
    img.loading = 'lazy';
    img.className = 'w-full h-full object-cover';
    img.addEventListener('error', () => {
      img.classList.add('hidden');
    });
    media.appendChild(img);
    media.appendChild(el('div', 'absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/60 to-transparent'));
    media.appendChild(
      el('div', 'absolute bottom-2.5 left-3.5 text-xs text-white/95 font-medium', `${crop.season} · ${crop.waterDemand} Water`)
    );
    top.appendChild(media);

    const body = el('div', 'p-4');
    const head = el('div', 'flex items-baseline justify-between gap-2');
    head.appendChild(el('h3', 'font-display text-xl font-semibold text-[#18241C]', crop.name));
    head.appendChild(el('span', 'text-xs italic text-[#5F7165] truncate', crop.scientificName));
    body.appendChild(head);
    body.appendChild(el('div', 'mt-1.5 text-xs text-[#526358]', `Ideal soils: ${crop.idealSoils.join(' · ')}`));

    const stats = el('div', 'mt-3 pt-3 border-t border-[#EDF2EE] grid grid-cols-3 gap-2 text-xs font-mono tabular-nums');
    const s1 = el('div');
    s1.appendChild(el('div', 'text-[11px] font-sans text-[#68796D]', 'N–P–K'));
    s1.appendChild(el('div', 'font-semibold text-[#18241C]', `${crop.ideal.N[0]}-${crop.ideal.P[0]}-${crop.ideal.K[0]}`));

    const s2 = el('div');
    s2.appendChild(el('div', 'text-[11px] font-sans text-[#68796D]', 'Temp / pH'));
    s2.appendChild(el('div', 'font-semibold text-[#18241C]', `${crop.ideal.temperature[0].toFixed(0)}°C / ${crop.ideal.ph[0].toFixed(1)}`));

    const s3 = el('div');
    s3.appendChild(el('div', 'text-[11px] font-sans text-[#68796D]', 'Rainfall'));
    s3.appendChild(el('div', 'font-semibold text-[#18241C]', `${Math.round(crop.ideal.rainfall[0])} mm`));

    stats.append(s1, s2, s3);
    body.appendChild(stats);
    top.appendChild(body);
    card.appendChild(top);

    const foot = el('div', 'px-4 pb-4 pt-1');
    const loadBtn = el(
      'button',
      'w-full py-2 px-3 rounded-lg text-xs font-semibold text-[#246137] bg-[#EEF5EF] hover:bg-[#E0ECE2] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer',
      'Load Ideal Profile ↗'
    );
    loadBtn.type = 'button';
    loadBtn.addEventListener('click', () => {
      const idealInput = {
        N: crop.ideal.N[0],
        P: crop.ideal.P[0],
        K: crop.ideal.K[0],
        temperature: Number(crop.ideal.temperature[0].toFixed(1)),
        humidity: Math.round(crop.ideal.humidity[0]),
        ph: Number(crop.ideal.ph[0].toFixed(1)),
        rainfall: Math.round(crop.ideal.rainfall[0]),
        soil: crop.idealSoils[0],
      };
      applyInputValues(idealInput, null, true);
      document.getElementById('analyzer').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    foot.appendChild(loadBtn);
    card.appendChild(foot);

    atlasGrid.appendChild(card);
  }
}

function renderSavedRuns() {
  const hasRuns = state.savedRuns.length > 0;
  historyActions.classList.toggle('hidden', !hasRuns);
  historyActions.classList.toggle('flex', hasRuns);
  historyEmpty.classList.toggle('hidden', hasRuns);
  historyTableWrap.classList.toggle('hidden', !hasRuns);

  historyTbody.innerHTML = '';
  for (const run of state.savedRuns) {
    const tr = el('tr', 'hover:bg-[#F7FAF7] transition-colors');

    const tdCrop = el('td', 'py-3 px-4');
    tdCrop.appendChild(el('div', 'font-semibold text-[#18241C]', run.recommendedCrop));
    tdCrop.appendChild(el('div', 'text-[11px] text-[#6A7B6F]', run.timestamp));

    const tdMatch = el('td', 'py-3 px-4 font-mono tabular-nums font-semibold text-[#246137]', `${run.matchScore.toFixed(1)}%`);
    const tdSoil = el('td', 'py-3 px-4 text-[#2F4135]', run.input.soil);
    const tdNpk = el('td', 'py-3 px-4 font-mono tabular-nums text-[#18241C]', `${run.input.N} / ${run.input.P} / ${run.input.K}`);
    const tdTemp = el('td', 'py-3 px-4 font-mono tabular-nums text-[#18241C]', `${run.input.temperature.toFixed(1)}°C`);
    const tdHum = el('td', 'py-3 px-4 font-mono tabular-nums text-[#18241C]', `${run.input.humidity}%`);
    const tdPh = el('td', 'py-3 px-4 font-mono tabular-nums text-[#18241C]', run.input.ph.toFixed(1));
    const tdRain = el('td', 'py-3 px-4 font-mono tabular-nums text-[#18241C]', `${run.input.rainfall} mm`);

    const tdAct = el('td', 'py-3 px-4 text-right whitespace-nowrap');
    const actWrap = el('div', 'inline-flex items-center gap-1.5');
    const loadBtn = el(
      'button',
      'px-2.5 py-1.5 text-xs font-medium text-[#246137] bg-[#EEF5EF] hover:bg-[#E0ECE2] rounded-md transition-colors cursor-pointer',
      'Load'
    );
    loadBtn.type = 'button';
    loadBtn.addEventListener('click', () => {
      applyInputValues(run.input, null, true);
      document.getElementById('analyzer').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    const delBtn = el(
      'button',
      'px-2 py-1.5 text-xs font-medium text-[#8E2622] hover:bg-[#FDF2F2] rounded-md transition-colors cursor-pointer',
      'Delete'
    );
    delBtn.type = 'button';
    delBtn.addEventListener('click', () => {
      state.savedRuns = state.savedRuns.filter((r) => r.id !== run.id);
      persistSavedRuns();
      renderSavedRuns();
    });

    actWrap.append(loadBtn, delBtn);
    tdAct.appendChild(actWrap);

    tr.append(tdCrop, tdMatch, tdSoil, tdNpk, tdTemp, tdHum, tdPh, tdRain, tdAct);
    historyTbody.appendChild(tr);
  }
}

// Step 1: take the browser estimate (crops-data.js) for diagnostics and advisories.
// Step 2: if Flask returned model results, move those crops to the front
//         and use the model's probability as the match score.
function reorderWithModel(engineMatches) {
  if (!state.ml) return engineMatches;

  const front = [];
  for (const item of state.ml.top) {
    const found = engineMatches.find((m) => m.crop.id === item.crop);
    if (found) front.push({ ...found, matchScore: item.probability });
  }
  const frontIds = front.map((m) => m.crop.id);
  const rest = engineMatches.filter((m) => !frontIds.includes(m.crop.id));
  return [...front, ...rest];
}

// Send the readings to Flask (model.pkl + anomaly_model.pkl + MySQL save)
async function askFlaskModel(values) {
  const response = await fetch('/api/predict', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(values),
  });
  if (!response.ok) throw new Error(`Server returned ${response.status}`);
  return response.json();
}

function recomputeAndRender(triggerAnimation = false) {
  const live = getClampedInput();
  state.matches = reorderWithModel(recommendCrops(live));
  const activeMatch = state.matches[state.selectedCandidateIdx] || state.matches[0];

  animator.updateState(live, activeMatch.crop.category, triggerAnimation);
  if (triggerAnimation) {
    animator.triggerSweep();
  }
  renderSimulatorReadouts(live, activeMatch);
  renderRecommendation(live, triggerAnimation);
  renderAtlas();
}

function applyInputValues(values, presetId = null, markSubmitted = true) {
  state.formStrings = toStringMap(values);
  state.activePresetId = presetId;
  state.selectedCandidateIdx = 0;
  state.ml = null;
  state.hasSubmitted = markSubmitted;
  clearValidationUI();
  resetSaveButtonText();
  syncFormDomFromState();
  recomputeAndRender(true);
}

// Wire up all numeric inputs and synchronized sliders
for (const field of NUMERIC_FIELDS) {
  const inputEl = document.getElementById(field.key);
  const sliderEl = document.getElementById(`${field.key}-slider`);

  inputEl.addEventListener('input', () => {
    state.formStrings[field.key] = inputEl.value;
    state.activePresetId = null;
    state.selectedCandidateIdx = 0;
    state.ml = null;
    inputEl.classList.remove('input-invalid');
    inputEl.removeAttribute('aria-invalid');
    resetSaveButtonText();

    const parsed = Number(inputEl.value);
    if (inputEl.value.trim() !== '' && !Number.isNaN(parsed)) {
      sliderEl.value = String(Math.min(field.max, Math.max(field.min, parsed)));
    }
    renderPresets();
    recomputeAndRender(false);
  });

  sliderEl.addEventListener('input', () => {
    state.formStrings[field.key] = sliderEl.value;
    inputEl.value = sliderEl.value;
    state.activePresetId = null;
    state.selectedCandidateIdx = 0;
    state.ml = null;
    inputEl.classList.remove('input-invalid');
    inputEl.removeAttribute('aria-invalid');
    resetSaveButtonText();
    renderPresets();
    recomputeAndRender(false);
  });
}

soilSelect.addEventListener('change', () => {
  state.formStrings.soil = soilSelect.value;
  state.activePresetId = null;
  state.selectedCandidateIdx = 0;
  state.ml = null;
  resetSaveButtonText();
  syncFormDomFromState();
  recomputeAndRender(false);
});

// Form Submit with Exact Custom Validation
async function runFormSubmission() {
  const check = validateFormInputs(state.formStrings);
  if (!check.valid) {
    showValidationErrors(check.errors, check.errorList);
    return false;
  }

  clearValidationUI();
  state.selectedCandidateIdx = 0;
  state.hasSubmitted = true;
  resetSaveButtonText();

  submitBtn.disabled = true;
  submitBtnText.textContent = 'Running ML model...';

  try {
    state.ml = await askFlaskModel(check.parsed);
    state.mlError = '';
  } catch (error) {
    // Flask not reachable: fall back to the browser estimate
    state.ml = null;
    state.mlError = 'ML model unreachable, showing the built-in estimate.';
  }

  recomputeAndRender(true);
  submitBtn.disabled = false;
  submitBtnText.textContent = 'Recommend Crop';
  return true;
}

formEl.addEventListener('submit', (event) => {
  event.preventDefault();
  runFormSubmission();
});

headerRunBtn.addEventListener('click', () => {
  document.getElementById('analyzer').scrollIntoView({ behavior: 'smooth', block: 'start' });
  runFormSubmission();
});

resetFormBtn.addEventListener('click', () => {
  applyInputValues(FIELD_PRESETS[0].values, FIELD_PRESETS[0].id, false);
});

// Field Simulator Interactive Controls
toggleNutrientsBtn.addEventListener('click', () => {
  state.showNutrients = !state.showNutrients;
  toggleNutrientsBtn.setAttribute('aria-pressed', String(state.showNutrients));
  toggleNutrientsBtn.textContent = `NPK Layer: ${state.showNutrients ? 'On' : 'Off'}`;
  animator.setShowNutrients(state.showNutrients);
  npkLegend.classList.toggle('hidden', !state.showNutrients);
});

togglePauseBtn.addEventListener('click', () => {
  state.paused = !state.paused;
  togglePauseBtn.textContent = state.paused ? 'Resume' : 'Pause';
  togglePauseBtn.setAttribute('aria-label', state.paused ? 'Resume simulation animation' : 'Pause simulation animation');
  animator.setPaused(state.paused);
});

// Save & CSV Export Controls
saveRunBtn.addEventListener('click', () => {
  const check = validateFormInputs(state.formStrings);
  if (!check.valid || !check.parsed) {
    showValidationErrors(check.errors, check.errorList);
    return;
  }
  const chosen = state.matches[state.selectedCandidateIdx] || state.matches[0];
  const timestamp = new Date().toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  state.savedRuns.unshift({
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp,
    input: check.parsed,
    recommendedCrop: chosen.crop.name,
    matchScore: chosen.matchScore,
  });
  state.savedRuns = state.savedRuns.slice(0, 20);
  persistSavedRuns();
  renderSavedRuns();
  saveRunBtn.textContent = '✓ Saved';
});

exportCsvBtn.addEventListener('click', () => {
  const live = getClampedInput();
  const activeMatch = state.matches[state.selectedCandidateIdx] || state.matches[0];
  downloadCsv(
    `terracrop-${activeMatch.crop.id}-analysis.csv`,
    ['Recommended Crop', 'Scientific Name', 'Suitability (%)', 'Soil Type', 'Soil Fit', 'Nitrogen (N)', 'Phosphorus (P)', 'Potassium (K)', 'Temperature (C)', 'Humidity (%)', 'Soil pH', 'Rainfall (mm)'],
    [[activeMatch.crop.name, activeMatch.crop.scientificName, activeMatch.matchScore.toFixed(1), live.soil, activeMatch.soilFit, live.N, live.P, live.K, live.temperature, live.humidity, live.ph, live.rainfall]]
  );
});

exportAllRunsBtn.addEventListener('click', () => {
  if (state.savedRuns.length === 0) return;
  downloadCsv(
    'terracrop-saved-analyses.csv',
    ['Timestamp', 'Recommended Crop', 'Match (%)', 'Soil', 'N', 'P', 'K', 'Temperature (C)', 'Humidity (%)', 'pH', 'Rainfall (mm)'],
    state.savedRuns.map((r) => [
      r.timestamp, r.recommendedCrop, r.matchScore.toFixed(1), r.input.soil,
      r.input.N, r.input.P, r.input.K, r.input.temperature, r.input.humidity, r.input.ph, r.input.rainfall,
    ])
  );
});

clearRunsBtn.addEventListener('click', () => {
  state.savedRuns = [];
  persistSavedRuns();
  renderSavedRuns();
});

// Atlas Filters
atlasSearch.addEventListener('input', () => {
  state.atlasQuery = atlasSearch.value;
  renderAtlas();
});

atlasSoilFilter.addEventListener('change', () => {
  state.atlasSoil = atlasSoilFilter.value;
  renderAtlas();
});

// Initial Bootstrap
renderAtlasTabs();
syncFormDomFromState();
recomputeAndRender(false);
renderSavedRuns();
