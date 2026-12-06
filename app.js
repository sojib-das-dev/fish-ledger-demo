const icons = {
  fish: 'M6 12c2-4 5-6 8-6 4 0 7 3 8 6-1 3-4 6-8 6-3 0-6-2-8-6ZM6 12 2 8v8l4-4Zm11-1h.01',
  grid: 'M4 4h6v6H4zm10 0h6v6h-6zM4 14h6v6H4zm10 0h6v6h-6z',
  wallet: 'M19 8V6a2 2 0 0 0-2-2H6a3 3 0 0 0 0 6h14v9H6a3 3 0 0 1-3-3V7m17 6h-5v3h5',
  users: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-4m-3-12a4 4 0 0 1 0 8M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
  calendar: 'M4 6h16v15H4zM8 3v6m8-6v6M4 11h16',
  basket: 'M3 10h18l-2 10H5L3 10Zm4 0 4-6m6 6-4-6m-4 9v4m6-4v4',
  cash: 'M3 6h18v12H3zM3 10a4 4 0 0 0 4-4m10 0a4 4 0 0 0 4 4M3 14a4 4 0 0 1 4 4m10 0a4 4 0 0 1 4-4m-7-2a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z',
  search: 'M16 16l4 4m-3-9a6 6 0 1 1-12 0 6 6 0 0 1 12 0Z',
  edit: 'M12 4H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-7M10 14l1-4 7-7 3 3-7 7-4 1Z',
  check: 'm5 12 4 4L19 6',
  chevron: 'm9 5 7 7-7 7',
};
const icon = (key) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + icons[key] + '"/></svg>';
document.querySelectorAll('[data-icon]').forEach((node) => { node.innerHTML = icon(node.dataset.icon); });

const byId = (id) => document.getElementById(id);
const entry = byId('entry-form');
const record = byId('record-form');
const buyerInput = byId('buyer-input');
const options = byId('buyer-options');
const dateInput = byId('day');
const status = byId('entry-status');
const updateForm = byId('update-form');
const numbers = new Intl.NumberFormat('bn-BD', { maximumFractionDigits: 3 });
const dates = new Intl.DateTimeFormat('bn-BD', { dateStyle: 'long', timeZone: 'UTC' });
const money = (amount) => (amount < 0 ? '−' : '') + '৳' + numbers.format(Math.abs(amount) / 100);
const quantity = (grams) => numbers.format(grams / 1000);
const formatDate = (day) => dates.format(new Date(day));
const escape = (value) => String(value).replace(/[&<>"']/g, (character) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[character]);
const label = (buyer) => buyer.name + ' - ' + buyer.market;
const buyerLabel = (buyer) => '<span class="buyer-label">' + escape(buyer.name) + ' - <strong>' + escape(buyer.market) + '</strong></span>';
const matches = (buyer, term) => term.trim().normalize('NFC').toLowerCase().split(/\s+/)
  .every((word) => (buyer.name + ' ' + buyer.market).toLowerCase().includes(word));
const emptyData = () => ({ buyers: [], opening: [], entries: [] });
const state = {
  shop: 0, day: '', today: '', duesDay: '', kind: 'sale', view: 'daily',
  data: emptyData(), buyer: null, expanded: new Set(), paymentBuyer: null, historyBuyer: null,
  historyDays: new Map(), latestSaleDay: '',
};
let suggestionList = [];
let focusedOption = -1;
let dashboardRequest = 0;
let historyRequest = 0;
let dialogType = '';
let updateTarget;

async function api(path, body, method = 'POST') {
  if (document.documentElement.hasAttribute('data-browser-demo')) {
    const { demoApi } = await import('./demo.js');
    return demoApi(path, body, method);
  }
  const result = await fetch('/api/' + path, body === undefined ? undefined : {
    method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  const data = await result.json();
  if (!result.ok) throw new Error(data.error || 'অনুরোধটি সম্পন্ন হয়নি।');
  return data;
}

const shopPath = (resource, shop = state.shop) => 'shops/' + shop + '/' + resource;
function report(node, message, error = false) {
  node.textContent = message;
  node.hidden = !message;
  node.classList.toggle('error', error);
}

async function refresh() {
  const request = ++dashboardRequest;
  try {
    const data = await api(shopPath('dashboard?day=' + encodeURIComponent(state.day)));
    if (request !== dashboardRequest) return false;
    state.data = data;
    renderDashboard();
    updateBuyerNote();
    report(byId('global-error'), '');
    if (state.view === 'history') renderHistoryBuyers();
    return true;
  } catch (error) {
    if (request === dashboardRequest) report(byId('global-error'), error.message, true);
    return false;
  }
}

function renderDashboard() {
  const { buyers } = state.data;
  const sum = (value) => buyers.reduce((total, buyer) => total + value(buyer), 0);
  byId('total-sales').textContent = money(sum((buyer) => buyer.sales));
  byId('total-payments').textContent = money(sum((buyer) => buyer.payments));
  byId('total-dues').textContent = money(sum((buyer) => Math.max(0, buyer.balance)));
  renderTable('daily');
  renderTable('dues');
}

const rowDetail = (item) => item.kind === 'sale'
  ? '<div class="detail-line"><div><strong>' + escape(item.fish) + '</strong><span> ' + money(item.rate) + ' × ' + quantity(item.grams) + ' কেজি</span> ' +
    '<button type="button" class="text-button edit-sale" data-action="edit-sale" data-entry="' + item.id +
    '" aria-label="' + escape(item.fish + ' বিক্রি সংশোধন') + '">সংশোধন</button></div><strong class="detail-amount">' + money(item.amount) + '</strong></div>'
  : '<div class="detail-line"><span>' + (item.kind === 'opening' ? 'শুরুর বকেয়া' : 'টাকা জমা') + '</span><strong class="detail-amount' +
    (item.kind === 'payment' ? ' paid' : '') + '">' + money(item.amount) + '</strong></div>';

function closingBalance(balance) {
  return '<div class="closing-balance"><span>দিনের শেষে ' + (balance < 0 ? 'অগ্রিম' : 'বাকি') +
    '</span>' + badge(balance) + '</div>';
}

function badge(balance) {
  if (balance === 0) return '<strong class="paid">' + money(balance) + '</strong>';
  if (balance < 0) return '<strong class="paid">' + money(-balance) + ' অগ্রিম</strong>';
  return '<span class="badge owed">' + money(balance) + '</span>';
}

function balanceCell(label, value, className = '') {
  return '<td role="cell" class="' + className + '"><span class="mobile-cell-label" aria-hidden="true">' +
    label + '</span><span class="cell-value">' + value + '</span></td>';
}

function renderTable(view) {
  const daily = view === 'daily';
  const focused = daily && state.paymentBuyer !== null;
  const minimumInput = byId('minimum-due');
  const threshold = daily ? decimalPreview(minimumInput.value, 2) : null;
  const source = state.data.buyers.filter((buyer) => {
    if (focused) return buyer.id === state.paymentBuyer;
    if (threshold !== null) return BigInt(buyer.balance) > threshold;
    return daily ? buyer.activity : buyer.balance > 0;
  });
  const rows = focused ? source : source.filter((buyer) => matches(buyer, byId(view + '-search').value));
  if (daily) {
    byId('daily').toggleAttribute('data-payment-focus', focused);
    byId('daily-search-box').hidden = focused;
    byId('show-all-buyers').hidden = !focused;
    minimumInput.disabled = focused;
    minimumInput.setAttribute('aria-invalid', String(Boolean(minimumInput.value.trim()) && threshold === null));
  }
  byId(view + '-count').textContent = numbers.format(rows.length) + ' জন পাইকার';
  byId(view + '-rows').innerHTML = rows.map((buyer) => {
    const open = daily && state.expanded.has(buyer.id);
    const action = daily ? 'expand' : 'history';
    const name = '<button type="button" class="buyer-button" data-action="' + action + '" data-buyer="' + buyer.id + '"' +
      (daily ? ' aria-expanded="' + open + '">' + icon('chevron') : '>') +
      buyerLabel(buyer) + '</button>';
    const balances = balanceCell('সাবেক বাকি', money(buyer.previous))
      + balanceCell('বিক্রি', money(buyer.sales))
      + balanceCell('জমা', money(buyer.payments), 'paid')
      + balanceCell(daily ? 'বর্তমান বাকি' : 'মোট পাওনা', badge(buyer.balance));
    const payment = '<button type="button" class="action-button payment-button" data-action="payment" data-buyer="' + buyer.id + '">' + icon('cash') + 'জমা নিন</button>';
    const extra = daily ? '' : '<td role="cell" class="row-action">' + payment + '</td>';
    const entries = open ? state.data.entries.filter((item) => item.buyerId === buyer.id).map(rowDetail).join('') : '';
    const detail = open ? '<tr role="row" class="details"><td role="cell" colspan="5">' +
      (entries || '<p class="detail-empty">এই তারিখে এই পাইকারের বিক্রি বা জমা নেই।</p>') +
      '<div class="detail-actions">' + payment + '<button type="button" class="action-button" data-action="history" data-buyer="' +
      buyer.id + '">' + icon('grid') + 'পুরো হিসাব দেখুন</button></div>' + closingBalance(buyer.balance) + '</td></tr>' : '';
    return '<tr role="row" class="buyer-row"><td role="cell" class="buyer-cell">' + name + '</td>' + balances + extra + '</tr>' + detail;
  }).join('') || '<tr role="row" class="empty-row"><td role="cell" class="empty" colspan="' + (daily ? 5 : 6) + '">' +
    (source.length || threshold !== null ? 'মিলে যায় এমন পাইকার পাওয়া যায়নি।' : daily ? 'আজ বিক্রি বা জমার এন্ট্রি নেই।' : 'এই তারিখে কোনো পাইকারের কাছে পাওনা নেই।') + '</td></tr>';
}

function changeDashboardDay(day) {
  if (state.day === day) return;
  state.day = day;
  state.data = emptyData();
  state.expanded.clear();
  if (state.paymentBuyer !== null) state.expanded.add(state.paymentBuyer);
  renderDashboard();
  refresh();
}

function changeView(view) {
  state.view = view;
  const heads = {
    daily: ['দিনের হিসাব', 'মাছ বিক্রি, জমা ও পাওনা এক জায়গায়'],
    dues: ['বাকি তালিকা', 'নির্বাচিত তারিখে সব পাইকারের পাওনা'],
    history: ['পাইকারের হিসাব', 'পুরোনো বিক্রি, জমা ও দিনের শেষের বাকি'],
  };
  byId('page-title').textContent = heads[view][0];
  byId('page-subtitle').textContent = heads[view][1];
  dateInput.closest('label').hidden = view !== 'dues';
  byId('minimum-box').hidden = view !== 'daily';
  document.querySelectorAll('[data-view]').forEach((button) => {
    if (button.dataset.view === view) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
    byId(button.dataset.view).hidden = button.dataset.view !== view;
  });
  if (view === 'history') {
    renderHistoryBuyers();
    renderHistory();
  } else {
    changeDashboardDay(view === 'daily' ? state.today : state.duesDay);
  }
}

function renderHistoryBuyers() {
  const rows = state.data.buyers.filter((buyer) => matches(buyer, byId('history-search').value));
  byId('history-buyers').innerHTML = rows.map((buyer) =>
    '<button type="button" data-action="history" data-buyer="' + buyer.id + '" aria-pressed="' +
    (buyer.id === state.historyBuyer) + '">' + buyerLabel(buyer) + '</button>').join('') || '<p class="empty">কোনো পাইকার পাওয়া যায়নি।</p>';
}

function showHistoryDay(keepOpen = false) {
  const selected = byId('history-day').value;
  const day = selected || state.latestSaleDay;
  const group = state.historyDays.get(day);
  byId('clear-history-day').hidden = !selected;
  byId('history-detail').innerHTML = group
    ? '<details class="history-day"' + (selected || keepOpen ? ' open' : '') + '><summary>' +
      icon('chevron') + '<time datetime="' + day + '">' + formatDate(day) + '</time></summary>' +
      '<div class="history-lines">' + group.items.map(rowDetail).join('') + closingBalance(group.balance) + '</div></details>'
    : '<p class="empty">' + (selected ? 'এই তারিখে এই পাইকারের কোনো লেনদেন নেই।' :
      'এই পাইকারের কোনো মাছ বিক্রির এন্ট্রি নেই। অন্য লেনদেন দেখতে তারিখ বাছুন।') + '</p>';
}

function renderBuyerPhone(buyer) {
  const phone = byId('history-phone');
  const saved = buyer?.phone;
  byId('add-phone').hidden = !buyer || Boolean(saved);
  phone.hidden = !saved;
  phone.textContent = saved || '';
  if (saved) phone.href = 'tel:' + saved;
  else phone.removeAttribute('href');
}

async function renderHistory(keepOpen = false) {
  const node = byId('history-detail');
  const id = state.historyBuyer;
  const request = ++historyRequest;
  const buyer = state.data.buyers.find((item) => item.id === id);
  byId('history').toggleAttribute('data-buyer-selected', Boolean(buyer));
  state.historyDays = new Map();
  state.latestSaleDay = '';
  byId('history-toolbar').hidden = !buyer;
  byId('history-buyer-name').innerHTML = buyer ? buyerLabel(buyer) : '';
  renderBuyerPhone(buyer);
  byId('clear-history-day').hidden = !byId('history-day').value;
  node.textContent = buyer ? 'হিসাব লোড হচ্ছে…' : 'তালিকা থেকে একজন পাইকার বাছুন।';
  if (!buyer) return;
  try {
    const items = await api(shopPath('history/' + id));
    if (request !== historyRequest) return;
    let balance = 0;
    for (const item of items) {
      if (!state.historyDays.has(item.day)) state.historyDays.set(item.day, { balance, items: [] });
      const group = state.historyDays.get(item.day);
      group.items.push(item);
      balance += item.kind === 'payment' ? -item.amount : item.amount;
      group.balance = balance;
      if (item.kind === 'sale') state.latestSaleDay = item.day;
    }
    showHistoryDay(keepOpen);
  } catch (error) {
    if (request === historyRequest) node.textContent = error.message;
  }
}

function closeSuggestions() {
  options.hidden = true;
  focusedOption = -1;
  buyerInput.setAttribute('aria-expanded', 'false');
  buyerInput.removeAttribute('aria-activedescendant');
}

function showSuggestions() {
  suggestionList = state.data.buyers.filter((buyer) => matches(buyer, state.buyer ? '' : buyerInput.value));
  options.innerHTML = suggestionList.map((buyer, index) =>
    '<button type="button" tabindex="-1" role="option" id="buyer-option-' + index + '" aria-selected="false" data-pick="' + index + '">' +
    buyerLabel(buyer) + '</button>').join('') || '<p>পাইকার পাওয়া যায়নি। নতুন পাইকার যোগ করতে পারেন।</p>';
  options.hidden = false;
  focusedOption = -1;
  buyerInput.removeAttribute('aria-activedescendant');
  buyerInput.setAttribute('aria-expanded', 'true');
}

function updateBuyerNote() {
  const note = byId('buyer-note');
  note.hidden = !state.buyer;
  if (!state.buyer) return;
  const buyer = state.data.buyers.find((item) => item.id === state.buyer.id);
  note.textContent = state.kind === 'payment' && buyer
    ? (buyer.balance < 0 ? 'বর্তমান অগ্রিম ' : 'বর্তমান বাকি ') + money(Math.abs(buyer.balance))
    : 'সাবেক বাকি ' + money(buyer?.previous ?? 0);
}

function pickBuyer(buyer) {
  state.buyer = buyer ?? null;
  buyerInput.value = buyer ? label(buyer) : '';
  closeSuggestions();
  updateBuyerNote();
  if (buyer && state.paymentBuyer !== null && state.paymentBuyer !== buyer.id) {
    state.paymentBuyer = buyer.id;
    state.expanded.add(buyer.id);
    entry.elements.amount.value = '';
    renderTable('daily');
  }
}

function changeKind(kind) {
  state.kind = kind;
  if (kind !== 'payment' && state.paymentBuyer !== null) {
    state.paymentBuyer = null;
    renderTable('daily');
  }
  document.querySelectorAll('[data-kind]').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.kind === kind)));
  byId('sale-fields').hidden = kind !== 'sale';
  byId('amount-fields').hidden = kind === 'sale';
  byId('add-buyer').hidden = kind === 'payment';
  updateBuyerNote();
  report(status, '');
}

function decimalPreview(value, places) {
  const normalized = value.trim().replace(/[০-৯]/g, (digit) => '০১২৩৪৫৬৭৮৯'.indexOf(digit));
  if (!new RegExp('^\\d{1,8}(\\.\\d{1,' + places + '})?$').test(normalized)) return null;
  const [whole, fraction = ''] = normalized.split('.');
  return BigInt(whole + fraction.padEnd(places, '0'));
}

function previewTotal(form = entry, output = 'preview-total') {
  const grams = decimalPreview(form.elements.weight.value, 3) ?? 0n;
  const rate = decimalPreview(form.elements.rate.value, 2) ?? 0n;
  const cents = (grams * rate + 500n) / 1000n;
  byId(output).textContent = cents <= 999999999999n ? money(Number(cents)) : '—';
}

function toggleOpeningDate() {
  const show = dialogType === 'opening' || (dialogType === 'buyer' && Boolean(record.elements.openingAmount.value.trim()));
  byId('opening-day-box').hidden = !show;
  record.elements.openingDay.required = show;
}

function openDialog(type) {
  dialogType = type;
  record.reset();
  report(byId('dialog-status'), '');
  const opening = type === 'opening';
  byId('dialog-title').textContent = opening ? 'শুরুর বকেয়া' : 'নতুন পাইকার যোগ করুন';
  byId('record-name-field').hidden = opening;
  record.elements.name.required = !opening;
  byId('market-field').hidden = type !== 'buyer';
  record.elements.market.required = type === 'buyer';
  byId('opening-label').textContent = opening ? 'শুরুর বকেয়া (৳)' : 'শুরুর বকেয়া (ঐচ্ছিক)';
  record.elements.openingAmount.required = opening;
  if (opening) {
    const saved = state.data.opening.find((item) => item.buyerId === state.historyBuyer);
    if (saved) {
      record.elements.openingAmount.value = saved.amount / 100;
      record.elements.openingDay.value = saved.day;
    }
  }
  toggleOpeningDate();
  if (type === 'buyer' && !state.buyer) record.elements.name.value = buyerInput.value;
  byId('record-dialog').showModal();
}

function openUpdate(kind, item, buyer) {
  const sale = kind === 'sale';
  updateTarget = { kind, id: sale ? item.id : buyer.id, shop: state.shop };
  updateForm.reset();
  byId('update-title').textContent = sale ? 'মাছ বিক্রি সংশোধন' : 'মোবাইল নম্বর যোগ করুন';
  byId('update-description').textContent = label(buyer) + (sale ? ' · ' + item.fish + ' · ' + formatDate(item.day) : '');
  byId('update-sale-fields').hidden = !sale;
  byId('update-phone-field').hidden = sale;
  report(byId('update-status'), '');
  if (sale) {
    updateForm.elements.rate.value = item.rate / 100;
    updateForm.elements.weight.value = item.grams / 1000;
    previewTotal(updateForm, 'update-preview');
  }
  byId('update-dialog').showModal();
  updateForm.elements[sale ? 'rate' : 'phone'].focus();
}

document.addEventListener('click', (event) => {
  if (!event.target.closest('.buyer-wrap')) closeSuggestions();
  const button = event.target.closest('button');
  if (!button) return;
  if (button.dataset.view) {
    state.paymentBuyer = null;
    renderTable('daily');
    changeView(button.dataset.view);
  }
  if (button.dataset.kind) changeKind(button.dataset.kind);
  if (button.dataset.pick !== undefined) {
    pickBuyer(suggestionList[Number(button.dataset.pick)]);
    if (state.kind === 'sale') entry.elements.fish.focus();
    else entry.elements.amount.focus();
  }
  const { action, buyer: id } = button.dataset;
  if (action === 'expand') {
    const buyer = Number(id);
    if (state.expanded.has(buyer)) state.expanded.delete(buyer);
    else state.expanded.add(buyer);
    renderTable('daily');
    document.querySelector('[data-action="expand"][data-buyer="' + buyer + '"]')?.focus();
  }
  if (action === 'history') {
    if (state.historyBuyer !== Number(id)) byId('history-day').value = '';
    state.historyBuyer = Number(id);
    changeView('history');
    const back = byId('change-history-buyer');
    if (back.getClientRects().length) back.focus({ preventScroll: true });
  }
  if (action === 'payment') {
    const buyer = state.data.buyers.find((item) => item.id === Number(id));
    if (!buyer) return;
    if (state.kind !== 'payment' || state.buyer?.id !== buyer.id) entry.elements.amount.value = '';
    state.paymentBuyer = buyer.id;
    state.expanded.add(buyer.id);
    changeView('daily');
    changeKind('payment');
    pickBuyer(buyer);
    renderTable('daily');
    entry.elements.amount.focus();
  }
  if (action === 'edit-sale') {
    const historical = state.view === 'history';
    const day = historical ? byId('history-day').value || state.latestSaleDay : state.day;
    const items = historical ? state.historyDays.get(day)?.items : state.data.entries;
    const item = items?.find((candidate) => candidate.id === Number(button.dataset.entry) && candidate.kind === 'sale');
    const buyer = state.data.buyers.find((candidate) => candidate.id === (historical ? state.historyBuyer : item?.buyerId));
    if (item && buyer) openUpdate('sale', { ...item, day }, buyer);
  }
});

options.addEventListener('mousedown', (event) => event.preventDefault());
buyerInput.addEventListener('focus', showSuggestions);
buyerInput.addEventListener('click', () => { if (options.hidden) showSuggestions(); });
buyerInput.addEventListener('blur', closeSuggestions);
buyerInput.addEventListener('input', () => {
  state.buyer = null;
  updateBuyerNote();
  showSuggestions();
});
buyerInput.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeSuggestions();
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault();
    if (options.hidden) showSuggestions();
    if (!suggestionList.length) return;
    const step = event.key === 'ArrowDown' ? 1 : -1;
    focusedOption = focusedOption < 0 ? (step > 0 ? 0 : suggestionList.length - 1)
      : (focusedOption + step + suggestionList.length) % suggestionList.length;
    [...options.children].forEach((item, index) => item.setAttribute('aria-selected', String(index === focusedOption)));
    const option = options.children[focusedOption];
    buyerInput.setAttribute('aria-activedescendant', option.id);
    option.scrollIntoView({ block: 'nearest' });
  }
  if (event.key === 'Enter' && !options.hidden && (focusedOption >= 0 || suggestionList.length === 1)) {
    event.preventDefault();
    options.children[Math.max(0, focusedOption)].click();
  }
});

entry.addEventListener('input', () => previewTotal());
entry.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!state.buyer) {
    buyerInput.focus();
    return report(status, 'সাজেশন থেকে একজন পাইকার বাছুন।', true);
  }
  const button = byId('save-entry');
  if (button.disabled) return;
  button.disabled = true;
  report(status, '');
  const fields = Object.fromEntries(new FormData(entry));
  const { shop, day, kind, buyer } = state;
  try {
    await api(shopPath('entries', shop), { ...fields, buyerId: buyer.id, day, kind });
    if (state.shop === shop && state.day === day) {
      if (state.kind === kind && state.buyer?.id === buyer.id) {
        entry.reset();
        pickBuyer(null);
        previewTotal();
      }
      report(status, 'এন্ট্রি সেভ হয়েছে।');
      await refresh();
    }
  } catch (error) {
    if (state.shop === shop && state.day === day) report(status, error.message, true);
  } finally {
    button.disabled = false;
  }
});

byId('add-buyer').addEventListener('click', () => openDialog('buyer'));
byId('edit-opening').addEventListener('click', () => openDialog('opening'));
record.elements.openingAmount.addEventListener('input', toggleOpeningDate);
byId('dialog-cancel').addEventListener('click', () => byId('record-dialog').close());
byId('add-phone').addEventListener('click', () => {
  const buyer = state.data.buyers.find((item) => item.id === state.historyBuyer);
  if (buyer && !buyer.phone) openUpdate('phone', null, buyer);
});
byId('update-cancel').addEventListener('click', () => byId('update-dialog').close());
updateForm.addEventListener('input', () => previewTotal(updateForm, 'update-preview'));
updateForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const button = updateForm.querySelector('[type="submit"]');
  if (button.disabled) return;
  const { kind, id, shop } = updateTarget;
  const sale = kind === 'sale';
  const resource = sale ? 'entries' : 'buyers';
  const fields = Object.fromEntries(new FormData(updateForm));
  button.disabled = true;
  report(byId('update-status'), '');
  try {
    await api(shopPath(resource + '/' + id, shop), fields, 'PATCH');
    byId('update-dialog').close();
    if (state.shop === shop && await refresh() && state.view === 'history') {
      if (sale) await renderHistory(true);
      else {
        renderBuyerPhone(state.data.buyers.find((item) => item.id === state.historyBuyer));
        byId('history-phone').focus();
      }
    }
  } catch (error) {
    report(byId('update-status'), error.message, true);
  } finally {
    button.disabled = false;
  }
});
record.addEventListener('submit', async (event) => {
  event.preventDefault();
  const feedback = byId('dialog-status');
  const button = record.querySelector('[type="submit"]');
  if (button.disabled) return;
  button.disabled = true;
  const input = Object.fromEntries(new FormData(record));
  try {
    if (dialogType === 'buyer') {
      const result = await api(shopPath('buyers'), input);
      if (await refresh()) pickBuyer(state.data.buyers.find((buyer) => buyer.id === result.id));
    } else {
      await api(shopPath('entries'), { buyerId: state.historyBuyer, day: input.openingDay, amount: input.openingAmount, kind: 'opening' });
      if (await refresh()) await renderHistory();
    }
    byId('record-dialog').close();
  } catch (error) {
    report(feedback, error.message, true);
  } finally {
    button.disabled = false;
  }
});

dateInput.addEventListener('change', () => {
  if (!dateInput.value || dateInput.value > state.today) {
    dateInput.value = state.duesDay;
    report(byId('global-error'), 'আজকের বা আগের একটি তারিখ বাছুন।', true);
    return;
  }
  state.duesDay = dateInput.value;
  report(status, '');
  changeDashboardDay(state.duesDay);
});
byId('daily-search').addEventListener('input', () => renderTable('daily'));
byId('minimum-due').addEventListener('input', () => renderTable('daily'));
byId('dues-search').addEventListener('input', () => renderTable('dues'));
byId('history-search').addEventListener('input', renderHistoryBuyers);
byId('change-history-buyer').addEventListener('click', () => {
  state.historyBuyer = null;
  byId('history-day').value = '';
  renderHistoryBuyers();
  renderHistory();
  byId('history-search').focus();
});
byId('show-all-buyers').addEventListener('click', () => {
  state.paymentBuyer = null;
  renderTable('daily');
  byId('daily-search').focus();
});
byId('history-day').addEventListener('change', () => showHistoryDay());
byId('clear-history-day').addEventListener('click', () => {
  byId('history-day').value = '';
  showHistoryDay();
  byId('history-day').focus();
});

try {
  const { shops, day, demo } = await api('shops');
  state.shop = shops[0].id;
  state.today = day;
  state.day = day;
  state.duesDay = day;
  dateInput.value = day;
  dateInput.max = day;
  record.elements.openingDay.defaultValue = day;
  record.elements.openingDay.max = day;
  byId('history-day').max = day;
  byId('mode').hidden = !demo;
  byId('mode').textContent = document.documentElement.hasAttribute('data-browser-demo') ? 'ডেমো · এন্ট্রি এই ব্রাউজারে থাকে' : 'ডেমো ডেটাবেস';
  await refresh();
} catch (error) {
  report(byId('global-error'), error.message, true);
}
