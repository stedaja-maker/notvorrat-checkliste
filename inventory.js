const list = document.getElementById('list');

function makeSummary(label, items) {
  const summary = document.createElement('summary');
  const done = items.filter(product => isChecked(product)).length;
  summary.innerHTML = '<span>' + esc(label) + '</span><span><span class="done">' + done + '/' + items.length + '</span> <span class="chev">›</span></span>';
  return summary;
}

function fillCategorySelect(select, selected) {
  select.innerHTML = '';
  categoryOptions().forEach(option => {
    const element = document.createElement('option');
    element.value = option.value;
    element.textContent = option.label;
    select.appendChild(element);
  });
  select.value = selected;
}

function createProduct(product) {
  const wrap = document.createElement('div');
  wrap.className = 'product';
  wrap.id = 'product-' + product.id;
  const row = document.createElement('div');
  row.className = 'item' + (isChecked(product) ? ' checked' : '');
  const target = targetInfo(product);
  const actual = actualInfo(product);
  const ean = detailValue(product, 'ean');
  const extra = product.builtin ? '' : '<br><small style="color:var(--muted)">' + (ean ? 'EAN ' + esc(ean) : 'manuell') + '</small>';
  row.innerHTML = '<input type="checkbox" ' + (isChecked(product) ? 'checked' : '') + ' aria-label="' + esc(product.name) + ' als vorhanden markieren">' +
    '<span class="name">' + esc(product.name) + '<br><small style="color:var(--muted)">Soll: <span class="solltext">' + esc(target.raw || 'nicht gesetzt') + '</span></small>' + extra + '</span>' +
    '<input type="text" class="qty" inputmode="decimal" placeholder="Ist (Zahl)" value="' + esc(actual.raw) + '" title="Ist-Menge als Zahl; die Einheit steht in den Details">' +
    '<input type="date" class="mhd" value="' + esc(state[product.id + '-m'] || '') + '" title="MHD">' +
    '<button type="button" class="exbtn" title="Foto aufnehmen">' + (state[product.id + '-p'] ? '🖼' : '📷') + '</button>' +
    '<button type="button" class="exbtn" title="Details, Kategorie und Suche">＋</button>' +
    '<button type="button" class="exbtn" title="Produkt aus Liste entfernen">🗑</button>';
  const detail = document.createElement('div');
  detail.className = 'detail';
  renderDetail(detail, product);
  wrap.appendChild(row);
  wrap.appendChild(detail);

  row.querySelector('input[type=checkbox]').addEventListener('change', event => {
    setChecked(product, event.target.checked);
    row.classList.toggle('checked', event.target.checked);
    update();
    updateShopBadge();
  });
  row.querySelector('.qty').addEventListener('input', event => {
    state[product.id + '-q'] = event.target.value;
    save();
    updateShopBadge();
  });
  row.querySelector('.mhd').addEventListener('input', event => {
    state[product.id + '-m'] = event.target.value;
    save();
  });
  const buttons = row.querySelectorAll('.exbtn');
  buttons[0].addEventListener('click', () => pickPhoto(product, detail));
  buttons[1].addEventListener('click', () => {
    detail.classList.toggle('open');
    buttons[1].textContent = detail.classList.contains('open') ? '−' : '＋';
  });
  buttons[2].addEventListener('click', () => {
    if (!confirm('Dieses Produkt aus der Liste entfernen?')) return;
    if (product.builtin) state[product.id + '-del'] = 1;
    else {
      const item = customItems()[product.customIndex];
      if (item) item.del = 1;
    }
    save();
    renderList();
  });
  return wrap;
}

function renderDetail(detail, product) {
  const photo = state[product.id + '-p'] || '';
  const target = targetInfo(product);
  detail.innerHTML = (photo ? '<img class="photoprev" src="' + esc(photo) + '" alt="Produktfoto">' +
    '<button type="button" class="ghostbtn" data-act="delfoto">Foto löschen</button>' : '') +
    '<div class="drow">' +
      '<label>Kategorie<select class="catselect"></select></label>' +
      '<label>Sollmenge (Zahl oder Bereich)<input type="text" class="soll" inputmode="decimal" value="' + esc(target.raw) + '"></label>' +
    '</div>' +
    '<label>Einheit für die Einkaufsliste<input type="text" class="unit" value="' + esc(target.unit) + '" placeholder="z. B. Stk, L, kg"></label>' +
    '<div class="hint">Bereiche zählen mit dem oberen Wert, „+“ wird addiert. Die Ist-Menge wird oben in der Zeile eingetragen.</div>' +
    '<div class="drow">' +
      '<label>Barcode/EAN<input type="text" class="ean" value="' + esc(detailValue(product, 'ean')) + '"></label>' +
      '<label>Beispiel-Supermarkt<input type="text" class="st" value="' + esc(detailValue(product, 'st')) + '"></label>' +
    '</div>' +
    '<label>Preis<input type="text" class="pr" value="' + esc(detailValue(product, 'pr')) + '" placeholder="z. B. 1,99 €"></label>' +
    '<a href="https://www.google.com/search?tbm=shop&q=' + encodeURIComponent(detailValue(product, 'ean') || product.name) + '" target="_blank" rel="noopener">🔍 Preis im Internet suchen</a>' +
    '<button type="button" class="ghostbtn" data-act="scan">📷 Barcode scannen (EAN übernehmen)</button>' +
    '<div class="scanmsg" style="display:none"></div>';

  const category = detail.querySelector('.catselect');
  fillCategorySelect(category, product.cat);
  category.addEventListener('change', () => {
    setProductCategory(product, category.value);
    renderList();
  });
  detail.querySelector('.soll').addEventListener('input', event => {
    const unit = detail.querySelector('.unit').value;
    if (product.builtin) {
      state[product.id + '-soll'] = event.target.value;
      state[product.id + '-unit'] = unit;
    } else {
      product.data.soll = event.target.value;
      product.data.unit = unit;
    }
    save();
    const label = detail.previousElementSibling.querySelector('.solltext');
    if (label) label.textContent = event.target.value || 'nicht gesetzt';
    updateShopBadge();
  });
  detail.querySelector('.unit').addEventListener('input', event => {
    if (product.builtin) state[product.id + '-unit'] = event.target.value;
    else product.data.unit = event.target.value;
    save();
    updateShopBadge();
  });
  [['ean', '.ean'], ['st', '.st'], ['pr', '.pr']].forEach(([key, selector]) => {
    detail.querySelector(selector).addEventListener('input', event => setDetailValue(product, key, event.target.value));
  });
  const deletePhoto = detail.querySelector('[data-act=delfoto]');
  if (deletePhoto) deletePhoto.addEventListener('click', () => {
    delete state[product.id + '-p'];
    save();
    renderDetail(detail, product);
    refreshPhotoButton(detail, product);
  });
  detail.querySelector('[data-act=scan]').addEventListener('click', () => scanBarcode(detail, product));
}

function refreshPhotoButton(detail, product) {
  const row = detail.previousElementSibling;
  const button = row ? row.querySelector('.exbtn') : null;
  if (button) button.textContent = state[product.id + '-p'] ? '🖼' : '📷';
}

function pickPhoto(product, detail) {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'image/*';
  input.capture = 'environment';
  input.onchange = () => {
    const file = input.files[0];
    if (!file) return;
    const image = new Image();
    const url = URL.createObjectURL(file);
    image.onload = () => {
      const max = 480;
      const scale = Math.min(1, max / Math.max(image.width, image.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(image.width * scale);
      canvas.height = Math.round(image.height * scale);
      canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
      try {
        state[product.id + '-p'] = canvas.toDataURL('image/jpeg', 0.6);
        save();
        renderDetail(detail, product);
        refreshPhotoButton(detail, product);
      } catch (e) {
        alert('Foto zu groß für die Speicherung auf diesem Gerät.');
      }
      URL.revokeObjectURL(url);
    };
    image.src = url;
  };
  input.click();
}

async function scanBarcode(detail, product) {
  const message = detail.querySelector('.scanmsg');
  message.style.display = 'block';
  if (!('BarcodeDetector' in window)) {
    message.textContent = 'Barcode-Scan wird von diesem Browser nicht unterstützt (funktioniert z. B. in Chrome/Android). Bitte EAN von der Packung abtippen.';
    return;
  }
  try {
    const detector = new BarcodeDetector();
    const video = document.createElement('video');
    video.playsInline = true;
    video.autoplay = true;
    video.muted = true;
    video.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;object-fit:cover;z-index:9999;background:#000';
    const stream = await navigator.mediaDevices.getUserMedia({video: {facingMode: 'environment'}});
    const close = () => { video.remove(); stream.getTracks().forEach(track => track.stop()); };
    video.srcObject = stream;
    document.body.appendChild(video);
    await video.play();
    message.textContent = 'Kamera aktiv – Barcode ins Bild halten. Zum Abbrechen: Tippen auf das Video.';
    video.addEventListener('click', close);
    const loop = setInterval(async () => {
      try {
        const codes = await detector.detect(video);
        if (codes && codes.length) {
          setDetailValue(product, 'ean', codes[0].rawValue);
          close();
          clearInterval(loop);
          renderDetail(detail, product);
        }
      } catch (e) {}
    }, 400);
  } catch (e) {
    const text = e && e.name === 'NotAllowedError' ? 'Zugriff verweigert: Erlaube den Kamerazugriff und lade die Seite neu.' :
      e && e.name === 'NotFoundError' ? 'Keine Kamera gefunden.' :
      'Kamera nicht verfügbar (' + (e.name || 'Fehler') + '). Alternativ: EAN abtippen.';
    message.textContent = text;
  }
}

function renderList() {
  const all = products();
  list.innerHTML = '';
  CATS.forEach((cat, ci) => {
    const categoryProducts = all.filter(product => !product.del && String(product.cat).split('/')[0] === String(ci));
    const details = document.createElement('details');
    details.className = 'cat';
    details.open = ci === 0;
    details.appendChild(makeSummary(cat.name, categoryProducts));
    categoryProducts.filter(product => product.cat === String(ci)).forEach(product => {
      details.appendChild(createProduct(product));
    });
    SUBCATS.filter(sub => sub.parent === String(ci)).forEach(sub => {
      const subProducts = categoryProducts.filter(product => product.cat === String(ci) + '/' + sub.id);
      const subDetails = document.createElement('details');
      subDetails.className = 'subcat';
      subDetails.open = true;
      subDetails.appendChild(makeSummary(sub.name, subProducts));
      subProducts.forEach(product => subDetails.appendChild(createProduct(product)));
      details.appendChild(subDetails);
    });
    list.appendChild(details);
  });
  const ownProducts = all.filter(product => !product.del && product.cat === CUSTOM_CAT);
  const ownDetails = document.createElement('details');
  ownDetails.className = 'cat';
  ownDetails.open = true;
  ownDetails.appendChild(makeSummary('7. Eigene Produkte', ownProducts));
  ownProducts.forEach(product => ownDetails.appendChild(createProduct(product)));
  list.appendChild(ownDetails);
  update();
  updateShopBadge();
  openCurrentAnchor();
}

function update() {
  const active = products().filter(product => !product.del);
  const done = active.filter(product => isChecked(product)).length;
  const total = active.length;
  const percent = total ? Math.round(done / total * 100) : 0;
  document.getElementById('pct').textContent = percent + ' % (' + done + '/' + total + ')';
  document.getElementById('bar').style.width = percent + '%';
  document.querySelectorAll('details.cat, details.subcat').forEach(details => {
    const rows = [...details.querySelectorAll('.product')];
    const checked = rows.filter(row => row.querySelector('input[type=checkbox]').checked).length;
    const summary = details.querySelector('summary');
    const counter = summary ? summary.querySelector('.done') : null;
    if (counter) counter.textContent = checked + '/' + rows.length;
  });
}

function updateShopBadge() {
  const badge = document.getElementById('shopBadge');
  if (badge) badge.textContent = shoppingCount();
}

function openCurrentAnchor() {
  if (!location.hash) return;
  const element = document.getElementById(location.hash.slice(1));
  if (!element) return;
  let node = element;
  while (node) {
    if (node.tagName === 'DETAILS') node.open = true;
    node = node.parentElement;
  }
  element.scrollIntoView({block: 'center'});
}

function resetAll() {
  if (!confirm('Alle Häkchen und Eingaben des Notvorrats löschen? Eigene Einkaufseinträge bleiben erhalten.')) return;
  state = {};
  shopState.done = {};
  save();
  saveShop();
  renderList();
}

function openAddModal() {
  document.getElementById('addModal').classList.add('open');
  ['nEan', 'nName', 'nSoll', 'nUnit', 'nQty', 'nMhd', 'nSt', 'nPr'].forEach(id => {
    document.getElementById(id).value = '';
  });
  fillCategorySelect(document.getElementById('nCat'), CUSTOM_CAT);
  document.getElementById('nLookup').textContent = '';
  document.getElementById('nEan').focus();
}

document.getElementById('nCancel').addEventListener('click', () => document.getElementById('addModal').classList.remove('open'));
document.getElementById('nEan').addEventListener('change', event => {
  if (event.target.value) lookupProduct(event.target.value.trim());
});

document.getElementById('nScan').addEventListener('click', () => {
  const message = document.getElementById('nLookup');
  if (!('BarcodeDetector' in window)) {
    message.textContent = 'Scanner wird von diesem Browser nicht unterstützt – bitte EAN abtippen.';
    return;
  }
  navigator.mediaDevices.getUserMedia({video: {facingMode: 'environment'}}).then(stream => {
    const detector = new BarcodeDetector();
    const video = document.createElement('video');
    video.playsInline = true;
    video.autoplay = true;
    video.muted = true;
    video.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;object-fit:cover;z-index:10001;background:#000';
    document.body.appendChild(video);
    video.srcObject = stream;
    video.play();
    message.textContent = 'Barcode ins Bild halten – Tippen bricht ab.';
    video.addEventListener('click', () => { video.remove(); stream.getTracks().forEach(track => track.stop()); });
    const loop = setInterval(async () => {
      try {
        const codes = await detector.detect(video);
        if (codes && codes.length) {
          const ean = codes[0].rawValue;
          video.remove();
          stream.getTracks().forEach(track => track.stop());
          clearInterval(loop);
          document.getElementById('nEan').value = ean;
          lookupProduct(ean);
        }
      } catch (e) {}
    }, 400);
  }).catch(() => { message.textContent = 'Kamera nicht verfügbar – bitte EAN abtippen.'; });
});

async function lookupProduct(ean) {
  const message = document.getElementById('nLookup');
  message.textContent = 'Suche Produktdaten für EAN ' + ean + ' …';
  const sources = [
    ['Open Food Facts', 'https://world.openfoodfacts.org/api/v2/product/'],
    ['Open Beauty Facts', 'https://world.openbeautyfacts.org/api/v2/product/'],
    ['Open Products Facts', 'https://world.openproductsfacts.org/api/v2/product/']
  ];
  for (const [label, base] of sources) {
    try {
      const response = await fetch(base + encodeURIComponent(ean) + '.json');
      const json = await response.json();
      if (json && json.status === 1 && json.product) {
        const name = json.product.product_name || json.product.generic_name || '';
        const brand = json.product.brands || '';
        const full = (brand ? brand + ' ' : '') + name;
        if (full.trim()) {
          document.getElementById('nName').value = full.trim();
          message.textContent = 'Produkt gefunden: ' + full.trim() + ' (Quelle: ' + label + ')';
          return;
        }
      }
    } catch (e) {}
  }
  message.textContent = 'In keiner Datenbank gefunden – bitte Namen manuell eingeben.';
}

document.getElementById('nSave').addEventListener('click', () => {
  const ean = document.getElementById('nEan').value.trim();
  const name = document.getElementById('nName').value.trim() || (ean ? 'EAN ' + ean : '');
  if (!name) {
    alert('Bitte einen Produktnamen oder eine EAN eingeben.');
    return;
  }
  const items = customItems();
  items.push({
    name,
    ean,
    st: document.getElementById('nSt').value.trim(),
    pr: document.getElementById('nPr').value.trim(),
    cat: document.getElementById('nCat').value || CUSTOM_CAT,
    soll: document.getElementById('nSoll').value.trim(),
    unit: document.getElementById('nUnit').value.trim()
  });
  state.customItems = items;
  const id = 'x' + (items.length - 1);
  const quantity = document.getElementById('nQty').value.trim();
  const mhd = document.getElementById('nMhd').value;
  if (quantity) state[id + '-q'] = quantity;
  if (mhd) state[id + '-m'] = mhd;
  save();
  document.getElementById('addModal').classList.remove('open');
  renderList();
});

document.addEventListener('notvorrat-reload', renderList);
renderList();
