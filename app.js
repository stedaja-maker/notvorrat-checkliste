const KEY = 'notvorrat-v1';
const SHOP_KEY = 'notvorrat-shopping-v1';
const CUSTOM_CAT = 'custom';

const CATS = [
  {name: '1. Wasser & Getränke', items: [
    ['Trinkwasser klein (0,5–1,5 L)', '60–80 L'], ['Wasser-Kanister Keller', '150–200 L'],
    ['Hygiene-/Toilettenwasser', '75–100 L'], ['H-Milch', '10–15 L'], ['Tee/Kaffee/Saft-Konzentrat', 'nach Bedarf'],
    ['Wasserfilter / Entkeimungstabletten', '1 Set']
  ]},
  {name: '2. Lebensmittel', items: [
    ['Brot-/Backmischungen, Zwieback', '6–8 kg'], ['Nudeln, Reis, Kartoffeln', '10–12 kg'],
    ['Haferflocken/Müsli', '3 kg'], ['Konserven Gemüse/Obst/Hülsenfrüchte', '12–15 Stk'],
    ['Konserven Fisch/Fleisch', '10 Stk'], ['Fertiggerichte Dosen/Beutel', '15 Portionen'],
    ['Öle, Fette, Honig, Marmelade', '1 Set'], ['Snacks: Riegel, Trockenfrüchte, Nüsse', 'kindgerecht'],
    ['Babynahrung: Brei, Folgemilch', '10 Tage'], ['Salz, Zucker, Brühe, Gewürze', '1 Set'],
    ['Kühlakkus / Frischhaltetaschen', '1 Set']
  ]},
  {name: '3. Medikamente & Erste Hilfe', items: [
    ['Fiebersaft Kinder (Paracetamol/Ibuprofen)', 'mehrere Tage'], ['Elektrolyt-/Durchfalllösung', '3 Packungen'],
    ['Fieberthermometer + Ersatzbatterien', '1 + 1'], ['Pflaster, Verbände, Desinfektion', '1 Set'],
    ['Schmerzmittel Erwachsene', '1 Packung'], ['Durchfall-/Magenmittel Erwachsene', '1 Packung'],
    ['Rezeptmedikamente (Reserve)', '10–14 Tage'], ['Nasenspray/Hustensaft Kinder', '1 je'],
    ['Sonnen-/Insektenschutz', '1 Set']
  ]},
  {name: '4. Hygiene', items: [
    ['Toilettenpapier', '20 Rollen'], ['Feuchttücher', '10 Tage'], ['Windeln (aktuelle Größe)', '10 Tage'],
    ['Handdesinfektion, Seife', '1 Set'], ['Zahnpasta + Ersatzzahnbürsten', '1 + 5'],
    ['Müllbeutel, Plastiktüten, Eimer m. Deckel', '1 Set'], ['Haushaltsreiniger', '1 Flasche']
  ]},
  {name: '5. Strom, Licht, Wärme, Kochen', items: [
    ['Taschenlampen/Stirnlampe', '2 + 1'], ['Ersatzbatterien', 'gemischt 1 Set'],
    ['Powerbank ≥ 20.000 mAh', '1 geladen'], ['Batterieradio', '1'], ['Kerzen, Teelichter, Feuerzeug', '1 Set'],
    ['Gaskocher + Gaspatronen', '1 + 3'], ['Decken/Schlafsäcke/Foliendecken', '5 Sets'],
    ['Bargeld kleine Scheine', '1.000–1.500 €']
  ]},
  {name: '6. Dokumente & Haustechnik', items: [
    ['Dokumentenmappe wasserdicht', '1'], ['Rauchmelder getestet (jährlich)', 'alle'],
    ['Feuerlöscher / Löschdecke', '1 + 1'], ['Werkzeug, Multitool, Klebeband', '1 Set'],
    ['Notfallkontakte Papier', '1']
  ]}
];

const SUBCATS = [
  {parent: '1', id: 'konserven', name: 'Konserven'}
];
const DEFAULT_SUBCAT = {'1-3': 'konserven', '1-4': 'konserven'};

let state = {};
let shopState = {manual: [], done: {}};

function loadState() {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) || '{}');
    state = parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch (e) {
    state = {};
  }
}

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
}

function loadShopState() {
  try {
    const parsed = JSON.parse(localStorage.getItem(SHOP_KEY) || '{}');
    shopState = parsed && typeof parsed === 'object' ? parsed : {};
  } catch (e) {
    shopState = {};
  }
  if (!Array.isArray(shopState.manual)) shopState.manual = [];
  if (!shopState.done || typeof shopState.done !== 'object') shopState.done = {};
}

function saveShop() {
  try { localStorage.setItem(SHOP_KEY, JSON.stringify(shopState)); } catch (e) {}
}

function customItems() {
  return Array.isArray(state.customItems) ? state.customItems : [];
}

function esc(value) {
  return String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function categoryOptions() {
  const options = [];
  CATS.forEach((cat, ci) => {
    options.push({value: String(ci), label: cat.name});
    SUBCATS.filter(sub => sub.parent === String(ci)).forEach(sub => {
      options.push({value: String(ci) + '/' + sub.id, label: cat.name + ' → ' + sub.name});
    });
  });
  options.push({value: CUSTOM_CAT, label: '7. Eigene Produkte'});
  return options;
}

function catLabel(value) {
  if (value === CUSTOM_CAT) return 'Eigene Produkte';
  const parts = String(value || '').split('/');
  const cat = CATS[Number(parts[0])];
  if (!cat) return 'Sonstiges';
  const base = cat.name.replace(/^\d+\.\s*/, '');
  const sub = SUBCATS.find(item => item.parent === parts[0] && item.id === parts[1]);
  return base + (sub ? ' → ' + sub.name : '');
}

function defaultCategory(id, ci) {
  const sub = DEFAULT_SUBCAT[id];
  return sub ? String(ci) + '/' + sub : String(ci);
}

function products() {
  const result = [];
  CATS.forEach((cat, ci) => {
    cat.items.forEach((item, i) => {
      const id = ci + '-' + i;
      result.push({
        id, name: item[0], target: item[1], builtin: true, data: null, customIndex: -1,
        cat: state[id + '-cat'] || defaultCategory(id, ci),
        del: !!state[id + '-del']
      });
    });
  });
  customItems().forEach((item, i) => {
    result.push({
      id: 'x' + i, name: item.name || 'Ohne Name', target: item.soll || '',
      builtin: false, data: item, customIndex: i,
      cat: item.cat || CUSTOM_CAT, del: !!item.del
    });
  });
  return result;
}

function setProductCategory(product, value) {
  if (product.builtin) {
    state[product.id + '-cat'] = value;
  } else {
    const item = customItems()[product.customIndex];
    if (item) item.cat = value;
  }
  save();
}

function checkedKey(product) {
  return product.builtin ? product.id : product.id + '-d';
}

function isChecked(product) {
  return !!state[checkedKey(product)];
}

function setChecked(product, value) {
  state[checkedKey(product)] = value ? 1 : 0;
  save();
}

function detailValue(product, key) {
  const stored = state[product.id + '-' + key];
  if (stored !== undefined) return stored;
  if (!product.builtin && product.data && product.data[key] !== undefined) return product.data[key];
  return '';
}

function setDetailValue(product, key, value) {
  state[product.id + '-' + key] = value;
  if (!product.builtin && product.data) product.data[key] = value;
  save();
}

function numberFromToken(token) {
  let text = String(token).replace(/\s/g, '');
  if (text.includes(',') && text.includes('.')) {
    if (text.lastIndexOf(',') > text.lastIndexOf('.')) {
      text = text.replace(/\./g, '').replace(',', '.');
    } else {
      text = text.replace(/,/g, '');
    }
  } else if (text.includes(',')) {
    text = text.replace(',', '.');
  } else if (/^\d{1,3}(\.\d{3})+$/.test(text)) {
    text = text.replace(/\./g, '');
  }
  return Number(text);
}

function extractUnit(text) {
  const match = String(text).match(/\d+(?:[.,]\d+)*(?:\s*[–-]\s*\d+(?:[.,]\d+)*)?\s*([A-Za-zÄÖÜäöü€%]+)/);
  return match ? match[1] : '';
}

function parseQuantity(value, isTarget) {
  const text = String(value ?? '').trim();
  if (!text) return null;
  const tokens = text.match(/\d+(?:[.,]\d+)*/g);
  if (!tokens || !tokens.length) return null;
  let number;
  if (isTarget && text.includes('+')) {
    number = tokens.reduce((sum, token) => sum + numberFromToken(token), 0);
  } else if (isTarget && /\d\s*[–-]\s*\d/.test(text) && tokens.length > 1) {
    number = numberFromToken(tokens[tokens.length - 1]);
  } else {
    number = numberFromToken(tokens[0]);
  }
  if (!Number.isFinite(number)) return null;
  return {num: number, unit: extractUnit(text), raw: text};
}

function normalizeUnit(unit) {
  const value = String(unit || '').trim().toLowerCase().replace(/\./g, '');
  const aliases = {
    'l': 'l', 'liter': 'l', 'litre': 'l', 'kg': 'kg', 'kilogramm': 'kg',
    'g': 'g', 'gramm': 'g', 'mg': 'mg', 'mah': 'mah',
    'stk': 'stk', 'stick': 'stk', 'stück': 'stk', 'stücke': 'stk',
    'dose': 'dose', 'dosen': 'dose', 'pack': 'packung', 'packung': 'packung',
    'packungen': 'packung', 'flasche': 'flasche', 'flaschen': 'flasche',
    'rolle': 'rolle', 'rollen': 'rolle', 'set': 'set', 'sets': 'set',
    'tag': 'tag', 'tage': 'tag', 'portion': 'portion', 'portionen': 'portion',
    '€': 'eur', 'eur': 'eur', 'euro': 'eur'
  };
  return aliases[value] || value;
}

function targetInfo(product) {
  let raw, unitOverride = '';
  if (product.builtin) {
    raw = state[product.id + '-soll'] !== undefined ? state[product.id + '-soll'] : product.target;
    unitOverride = state[product.id + '-unit'] || '';
  } else {
    raw = product.data.soll !== undefined ? product.data.soll : (product.target || '');
    unitOverride = product.data.unit || '';
  }
  const parsed = parseQuantity(raw, true);
  return {
    raw: String(raw ?? ''), num: parsed ? parsed.num : null,
    unit: unitOverride || (parsed ? parsed.unit : ''),
    parsedUnit: parsed ? parsed.unit : ''
  };
}

function actualInfo(product) {
  const raw = state[product.id + '-q'] === undefined ? '' : state[product.id + '-q'];
  const parsed = parseQuantity(raw, false);
  return {raw: String(raw ?? ''), num: parsed ? parsed.num : null, unit: parsed ? parsed.unit : ''};
}

function formatQty(number) {
  return Number(number.toFixed(2)).toLocaleString('de-DE', {maximumFractionDigits: 2});
}

function shoppingData() {
  const auto = [];
  const review = [];
  products().filter(product => !product.del).forEach(product => {
    const target = targetInfo(product);
    const actual = actualInfo(product);
    if (target.num === null) {
      review.push({product, reason: 'Sollmenge ist nicht numerisch'});
      return;
    }
    let actualNumber;
    if (!actual.raw.trim()) {
      actualNumber = isChecked(product) ? target.num : 0;
    } else if (actual.num === null) {
      review.push({product, reason: 'Ist-Menge ist nicht numerisch'});
      return;
    } else {
      actualNumber = actual.num;
    }
    const targetUnit = normalizeUnit(target.unit);
    const actualUnit = normalizeUnit(actual.unit);
    if (actual.raw.trim() && targetUnit && actualUnit && targetUnit !== actualUnit) {
      review.push({product, reason: 'Einheiten prüfen: ' + target.unit + ' / ' + actual.unit});
      return;
    }
    const difference = target.num - actualNumber;
    if (difference > 0.0001) {
      auto.push({
        key: 'auto:' + product.id, productId: product.id, name: product.name,
        category: product.cat, qty: difference, unit: target.unit || actual.unit,
        target: target.num, actual: actualNumber
      });
    }
  });
  return {auto, review};
}

function manualItems() {
  return Array.isArray(shopState.manual) ? shopState.manual : [];
}

function addManualItem(entry) {
  const name = String(entry.name || '').trim();
  if (!name) return null;
  const item = {
    id: 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
    name,
    qty: String(entry.qty || '').trim(),
    unit: String(entry.unit || '').trim(),
    cat: String(entry.cat || '').trim(),
    sourceId: String(entry.sourceId || '').trim(),
    done: false,
    created: new Date().toISOString()
  };
  shopState.manual.push(item);
  saveShop();
  return item;
}

function removeManualItem(id) {
  shopState.manual = manualItems().filter(item => item.id !== id);
  saveShop();
}

function setManualDone(id, value) {
  const item = manualItems().find(entry => entry.id === id);
  if (item) {
    item.done = !!value;
    saveShop();
  }
}

function isAutoDone(productId) {
  return !!shopState.done['auto:' + productId];
}

function setAutoDone(productId, value) {
  const key = 'auto:' + productId;
  if (value) shopState.done[key] = true;
  else delete shopState.done[key];
  saveShop();
}

function resetShoppingDone() {
  shopState.done = {};
  manualItems().forEach(item => { item.done = false; });
  saveShop();
}

function shoppingCount() {
  const autoCount = shoppingData().auto.filter(entry => !isAutoDone(entry.productId)).length;
  const manualCount = manualItems().filter(item => !item.done).length;
  return autoCount + manualCount;
}

if (typeof window !== 'undefined' && window.addEventListener) {
  window.addEventListener('storage', event => {
    if (event.key === KEY) loadState();
    if (event.key === SHOP_KEY) loadShopState();
    if (typeof document !== 'undefined') {
      document.dispatchEvent(new CustomEvent('notvorrat-reload'));
    }
  });
}

loadState();
loadShopState();
