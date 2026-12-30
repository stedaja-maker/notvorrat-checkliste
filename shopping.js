const autoList = document.getElementById('autoList');
const reviewList = document.getElementById('reviewList');
const manualList = document.getElementById('manualList');

function emptyMessage(text) {
  const element = document.createElement('div');
  element.className = 'empty';
  element.textContent = text;
  return element;
}

function quantityText(item) {
  const quantity = [item.qty, item.unit].filter(Boolean).join(' ').trim();
  return quantity || '—';
}

function renderAutoEntries(entries) {
  autoList.innerHTML = '';
  if (!entries.length) {
    autoList.appendChild(emptyMessage('Keine offenen Differenzen aus dem Notvorrat.'));
    return;
  }
  entries.forEach(entry => {
    const done = isAutoDone(entry.productId);
    const row = document.createElement('div');
    row.className = 'shopping-item' + (done ? ' done' : '');
    row.innerHTML = '<input type="checkbox" ' + (done ? 'checked' : '') + ' aria-label="' + esc(entry.name) + ' als erledigt markieren">' +
      '<div class="name">' + esc(entry.name) + '<small>' + esc(catLabel(entry.category)) + ' · Soll ' + esc(formatQty(entry.target)) + ' − Ist ' + esc(formatQty(entry.actual)) + '</small></div>' +
      '<span class="qtybadge">' + esc(formatQty(entry.qty)) + (entry.unit ? ' ' + esc(entry.unit) : '') + '</span>' +
      '<a class="itemlink" href="index.html#product-' + encodeURIComponent(entry.productId) + '">Zum Produkt</a>';
    row.querySelector('input[type=checkbox]').addEventListener('change', event => {
      setAutoDone(entry.productId, event.target.checked);
      renderShopping();
    });
    autoList.appendChild(row);
  });
}

function renderReviewEntries(entries) {
  reviewList.innerHTML = '';
  if (!entries.length) {
    reviewList.appendChild(emptyMessage('Alle Produkte haben eine eindeutige numerische Berechnung.'));
    return;
  }
  entries.forEach(entry => {
    const product = entry.product;
    const target = targetInfo(product);
    const exists = manualItems().some(item => item.sourceId === product.id);
    const row = document.createElement('div');
    row.className = 'shopping-item';
    row.innerHTML = '<span>⚠️</span>' +
      '<div class="name">' + esc(product.name) + '<small>' + esc(catLabel(product.cat)) + ' · <span class="review-reason">' + esc(entry.reason) + '</span></small></div>' +
      '<span class="qtybadge">' + esc(target.raw || 'Soll fehlt') + '</span>' +
      '<button type="button" class="ghostbtn no-print" ' + (exists ? 'disabled' : '') + '>' + (exists ? 'Übernommen' : 'Übernehmen') + '</button>';
    const button = row.querySelector('button');
    button.addEventListener('click', () => {
      addManualItem({
        name: product.name,
        qty: target.raw,
        unit: target.unit,
        cat: product.cat,
        sourceId: product.id
      });
      renderShopping();
    });
    reviewList.appendChild(row);
  });
}

function renderManualEntries() {
  const items = manualItems();
  manualList.innerHTML = '';
  if (!items.length) {
    manualList.appendChild(emptyMessage('Noch keine eigenen Einkaufseinträge.'));
    return;
  }
  items.forEach(item => {
    const row = document.createElement('div');
    row.className = 'shopping-item' + (item.done ? ' done' : '');
    row.innerHTML = '<input type="checkbox" ' + (item.done ? 'checked' : '') + ' aria-label="' + esc(item.name) + ' als erledigt markieren">' +
      '<div class="name">' + esc(item.name) + '<small>' + esc(item.cat ? catLabel(item.cat) : 'Eigener Eintrag') + '</small></div>' +
      '<span class="qtybadge">' + esc(quantityText(item)) + '</span>' +
      '<button type="button" class="delbtn no-print" title="Eintrag löschen">🗑</button>';
    row.querySelector('input[type=checkbox]').addEventListener('change', event => {
      setManualDone(item.id, event.target.checked);
      renderShopping();
    });
    row.querySelector('button').addEventListener('click', () => {
      if (!confirm('Diesen Einkaufseintrag löschen?')) return;
      removeManualItem(item.id);
      renderShopping();
    });
    manualList.appendChild(row);
  });
}

function renderShopping() {
  const data = shoppingData();
  renderAutoEntries(data.auto);
  renderReviewEntries(data.review);
  renderManualEntries();
  document.getElementById('shopBadge').textContent = shoppingCount();
}

const manualCategory = document.getElementById('mCat');
manualCategory.innerHTML = '<option value="">Sonstiges / keine Kategorie</option>';
categoryOptions().forEach(option => {
  const element = document.createElement('option');
  element.value = option.value;
  element.textContent = option.label;
  manualCategory.appendChild(element);
});

document.getElementById('manualForm').addEventListener('submit', event => {
  event.preventDefault();
  const item = addManualItem({
    name: document.getElementById('mName').value,
    qty: document.getElementById('mQty').value,
    unit: document.getElementById('mUnit').value,
    cat: manualCategory.value
  });
  if (!item) return;
  event.target.reset();
  renderShopping();
  document.getElementById('mName').focus();
});

document.getElementById('resetDone').addEventListener('click', () => {
  resetShoppingDone();
  renderShopping();
});

document.addEventListener('notvorrat-reload', renderShopping);
renderShopping();
