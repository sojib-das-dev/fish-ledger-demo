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
  back: 'm12 5-7 7 7 7M5 12h14',
  plus: 'M5 12h14M12 5v14',
  eye: 'M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12Zm13 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  phone: 'M5 4h4l2 5-3 2c1 2 3 4 5 5l2-3 5 2v4c0 1-1 2-2 2C10 21 3 14 3 6c0-1 1-2 2-2Z',
  'add-user': 'M15 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m17-15v6m-3-3h6M12.5 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0Z',
  trash: 'M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5',
  download: 'M12 3v12m-4-4 4 4 4-4M4 16v4h16v-4',
};
const icon = (key) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + icons[key] + '"/></svg>';
document.querySelectorAll('[data-icon]').forEach((node) => { node.innerHTML = icon(node.dataset.icon); });

const byId = (id) => document.getElementById(id);
const entry = byId('entry-form');
const record = byId('record-form');
const buyerInput = byId('buyer-input');
const options = byId('buyer-options');
const dateInput = byId('day');
const duesDesktopDay = byId('dues-desktop-day');
const debtDayInput = byId('debt-day');
const status = byId('entry-status');
const updateForm = byId('update-form');
const deleteDialog = byId('delete-dialog');
const deleteNo = byId('delete-cancel');
const deleteYes = byId('delete-submit');
const debtDialog = byId('debt-dialog');
const debtForm = byId('debt-form');
const numbers = new Intl.NumberFormat('bn-BD', { maximumFractionDigits: 3 });
const percentages = new Intl.NumberFormat('bn-BD', { style: 'percent', maximumFractionDigits: 1 });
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
const emptyData = () => ({ buyers: [], opening: [], fish: [], latest: null, debts: [], totalPayments: 0 });
const state = {
  shop: 0, day: '', today: '', duesDay: '', debtDay: '', duesMode: 'today', kind: 'sale', view: 'daily',
  data: emptyData(), buyer: null, historyBuyer: null, duesPayment: null,
  historyDays: new Map(),
};
let suggestionList = [];
let focusedOption = -1;
let dashboardRequest = 0;
let historyRequest = 0;
let dialogType = '';
let updateTarget;
let deleteTarget;
let debtTarget;
let entrySaving = false;
let toastTimer;

async function api(path, body, method = 'POST') {
  if (document.documentElement.hasAttribute('data-browser-demo')) {
    const { demoApi } = await import('./demo.js?v=7e03f87');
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

function showToast(message, detail = '') {
  clearTimeout(toastTimer);
  const toast = byId('success-toast');
  const subtitle = byId('toast-detail');
  byId('toast-text').textContent = message;
  subtitle.textContent = detail;
  subtitle.hidden = !detail;
  toast.hidden = false;
  for (const animation of toast.getAnimations()) {
    animation.currentTime = 0;
    animation.play();
  }
  toastTimer = setTimeout(() => { toast.hidden = true; }, 4200);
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
  const receivable = sum((buyer) => Math.max(0, buyer.balance));
  renderDailyChart(sum((buyer) => buyer.sales), sum((buyer) => buyer.payments), receivable, state.data.totalPayments);
  const latest = buyers.find((buyer) => buyer.id === state.data.latest?.buyerId);
  byId('latest-entry').hidden = !latest;
  byId('latest-buyer').textContent = latest?.name ?? '';
  byId('latest-market').textContent = latest ? ' - ' + latest.market : '';
  const fish = ['ইলিশ', 'রুই', 'কাতলা', 'পাঙাশ', 'চিংড়ি', 'তেলাপিয়া'];
  for (const [id, values] of [
    ['market-names', buyers.map((buyer) => buyer.market)],
    ['fish-names', [...(state.data.fish ?? []), ...fish]],
  ]) {
    byId(id).replaceChildren(...[...new Set(values.map((value) => value.normalize('NFC')))]
      .map((value) => new Option(value)));
  }
  renderDues();
  if (state.view === 'debts') renderDebts(receivable);
}

function renderDailyChart(sales, payments, receivable, totalPayments) {
  const max = Math.max(1, sales, payments, receivable, totalPayments ?? 0);
  for (const [key, amount] of [['sales', sales], ['payments', payments], ['receivable', receivable], ['all-payments', totalPayments]]) {
    const formatted = amount === undefined ? '—' : money(amount);
    byId('total-' + key).textContent = formatted;
    const meter = byId('chart-' + key);
    meter.max = max;
    meter.value = amount ?? 0;
    meter.setAttribute('aria-valuetext', formatted);
  }
  byId('daily-chart-date').textContent = state.today ? formatDate(state.today) : '';
  const difference = payments - sales;
  const comparison = difference > 0 ? 'বিক্রির তুলনায় জমা বেশি' :
    difference < 0 ? 'বিক্রির তুলনায় জমা কম' : 'বিক্রি ও জমা সমান';
  byId('chart-difference-label').textContent = sales ? comparison : 'বিক্রি শূন্য, শতকরা তফাত নেই';
  byId('chart-difference-percent').textContent = sales ? percentages.format(Math.abs(difference) / sales) : '—';
  byId('chart-difference').toggleAttribute('data-shortfall', sales > 0 && difference < 0);
}

function renderDebts(receivable) {
  if (!state.debtDay) return;
  const debts = state.data.debts ?? [];
  const total = debts.reduce((sum, item) => sum + item.amount, 0);
  const difference = receivable - total;
  const today = state.debtDay === state.today;
  byId('debts-title').textContent = today ? 'আজকের দেনা' : 'নির্বাচিত দিনের দেনা';
  byId('debts-date').textContent = formatDate(state.debtDay);
  byId('debts-today').hidden = today;
  byId('add-debt').hidden = !today;
  byId('debt-total-label').textContent = today ? 'আজকের মোট দেনা' : 'ওই দিনের মোট দেনা';
  byId('debt-total').textContent = money(total);
  byId('debt-receivable').textContent = money(receivable);
  byId('debt-difference').textContent = money(difference);
  byId('debt-difference').toggleAttribute('data-negative', difference < 0);
  byId('debt-rows').innerHTML = debts.map((item) => {
    const creditor = escape(item.name);
    const noteButton = item.note?.trim() ? '<button type="button" class="action-button debt-note-button" aria-label="' +
      creditor + ', দেনার নোট দেখুন">' + icon('eye') + '</button>' : '';
    return '<li class="debt-row" data-debt-id="' + item.id + '">' +
      '<button type="button" class="debt-edit" aria-label="' + creditor + ', ' + money(item.amount) + ', দেনা সংশোধন"><span>' +
      creditor + '</span><strong>' + money(item.amount) + '</strong>' + icon('edit') + '</button>' + noteButton +
      '<button type="button" class="action-button danger-outline debt-remove" aria-label="' + creditor + ', দেনা মুছুন">' +
      icon('trash') + '</button></li>';
  }).join('') || '<li class="empty">এই তারিখে কোনো দেনা যোগ করা হয়নি।</li>';
}

function openDebt(item) {
  if (!state.shop || (!item && state.debtDay !== state.today)) return;
  debtTarget = { id: item?.id, day: state.debtDay, shop: state.shop };
  debtForm.reset();
  if (item) {
    debtForm.elements.name.value = item.name;
    debtForm.elements.amount.value = item.amount / 100;
    debtForm.elements.note.value = item.note ?? '';
  }
  byId('debt-dialog-title').textContent = item ? 'দেনা সংশোধন করুন' : 'নতুন দেনা যোগ করুন';
  byId('debt-dialog-date').textContent = formatDate(debtTarget.day);
  report(byId('debt-status'), '');
  debtDialog.showModal();
  debtForm.elements[item ? 'amount' : 'name'].focus();
}

function historyDetail(item) {
  const sale = item.kind === 'sale';
  const title = sale ? item.fish || 'মাছ বিক্রি' : item.kind === 'payment' ? 'টাকা জমা' : 'শুরুর বকেয়া';
  const amount = sale ? ' - ' + numbers.format(item.rate / 100) + ' × ' + quantity(item.grams) +
    '<span class="transaction-unit"> কেজি</span> = ' : ' ';
  const actions = item.kind === 'opening' ? '' : '<span class="transaction-actions"><button type="button" class="edit-chip" data-action="edit-entry" data-entry="' +
    item.id + '" aria-label="' + escape(title + ' সংশোধন') + '">সংশোধন</button>' +
    '<button type="button" class="edit-chip danger-outline" data-action="delete-entry" data-entry="' +
    item.id + '" aria-label="' + escape(title + ' মুছুন') + '">মুছুন</button></span>';
  const note = item.kind === 'opening' && item.note ? '<span class="opening-note">' + escape(item.note) + '</span>' : '';
  return '<div class="transaction-row">' + actions + '<span class="transaction-detail"><strong>' + escape(title) + '</strong>' + amount +
    '<strong class="' + (item.kind === 'payment' ? 'paid' : '') + '">' + money(item.amount) +
    '</strong>' + note + '</span></div>';
}

function closingBalance(balance) {
  return '<div class="closing-balance"><span>দিনের শেষে ' + (balance < 0 ? 'অগ্রিম' : 'বাকি') +
    '</span>' + badge(balance) + '</div>';
}

function historyTotals({ sales, previous, payments, items }) {
  const previousAmount = (previous > 0 ? '+' : '') + money(previous);
  const paymentRows = items.filter((item) => item.kind === 'payment').map(historyDetail).join('');
  return '<div class="history-totals">' +
    '<div class="history-subtotal"><span>আজকের মোট</span><strong>' + money(sales) + '</strong></div>' +
    '<div class="history-subtotal"><span>' + (previous < 0 ? 'সাবেক অগ্রিম' : 'সাবেক') + '</span><strong>' + previousAmount + '</strong></div>' +
    paymentRows + closingBalance(previous + sales - payments) + '</div>';
}

function badge(balance) {
  if (balance === 0) return '<strong class="paid">' + money(balance) + '</strong>';
  if (balance < 0) return '<strong class="paid">' + money(-balance) + ' অগ্রিম</strong>';
  return '<span class="badge owed">' + money(balance) + '</span>';
}

const paymentButton = (buyer) => '<button type="button" class="action-button payment-button" data-action="payment" data-buyer="' +
  buyer.id + '">' + icon('cash') + 'জমা নিন</button>';

const hasOutstandingDues = (buyer, todayOnly) => buyer.balance > 0 && (!todayOnly || buyer.activity);

function renderDues() {
  const minimum = byId('minimum-due');
  const threshold = decimalPreview(minimum.value, 2);
  minimum.setAttribute('aria-invalid', String(Boolean(minimum.value.trim()) && threshold === null));
  const todayOnly = state.duesMode === 'today';
  const dues = state.data.buyers.filter((buyer) => !todayOnly || hasOutstandingDues(buyer, todayOnly));
  byId('download-dues-label').textContent = todayOnly ? 'আজকের বাকির PDF' : 'সমস্ত বাকির PDF';
  const rows = dues.filter((buyer) => (threshold === null || BigInt(buyer.balance) > threshold)
    && matches(buyer, byId('dues-search').value));
  byId('dues-count').textContent = numbers.format(rows.length) + ' জন পাইকার';
  byId('dues-rows').innerHTML = rows.map((buyer) =>
    '<li class="due-row"><button type="button" class="buyer-button" data-action="history" data-buyer="' +
    buyer.id + '" title="' + escape(label(buyer)) + '">' + buyerLabel(buyer) + '</button><span class="due-value">' +
    badge(buyer.balance) + '</span>' + paymentButton(buyer) + '</li>'
  ).join('') || '<li class="empty">' + (dues.length ? 'মিলে যায় এমন পাইকার পাওয়া যায়নি।' :
    todayOnly ? 'আজকের লেনদেনে বাকি আছে এমন পাইকার নেই।' : 'এখনো কোনো পাইকার যোগ করা হয়নি।') + '</li>';
}

function changeDashboardDay(day) {
  if (state.day === day) {
    if (state.view === 'debts') renderDashboard();
    return;
  }
  state.day = day;
  state.data = emptyData();
  renderDashboard();
  return refresh();
}

function changeView(view, historyOpenDay) {
  state.duesPayment = null;
  state.view = view;
  const heads = {
    daily: ['দিনের হিসাব', 'মাছ বিক্রি, জমা ও পাওনা এক জায়গায়'],
    dues: ['বাকি তালিকা', 'নাম, বাজার বা পাওনার অঙ্ক দিয়ে পাইকার খুঁজুন'],
    history: ['পাইকারের হিসাব', 'পুরোনো বিক্রি, জমা ও দিনের শেষের বাকি'],
    debts: ['দেনা সমূহ', 'তারিখ ধরে দেনা ও পাওনার তফাত দেখুন'],
  };
  byId('page-title').textContent = heads[view][0];
  byId('page-subtitle').textContent = heads[view][1];
  dateInput.closest('label').hidden = view !== 'dues' || state.duesMode !== 'all';
  duesDesktopDay.value = state.duesMode === 'all' ? state.duesDay : state.today;
  const navView = view === 'history' ? 'dues' : view;
  document.querySelectorAll('[data-view]').forEach((button) => {
    if (button.dataset.view === navView) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  });
  for (const name of Object.keys(heads)) byId(name).hidden = name !== view;
  if (view === 'history') {
    renderHistoryBuyers();
    renderHistory(false, historyOpenDay);
  } else {
    const day = view === 'debts' ? state.debtDay : view === 'dues' && state.duesMode === 'all' ? state.duesDay : state.today;
    return changeDashboardDay(day);
  }
}

function openBuyerHistory(id, openDay) {
  if (openDay || state.historyBuyer !== id) byId('history-day').value = '';
  state.historyBuyer = id;
  changeView('history', openDay);
  const back = byId('change-history-buyer');
  if (back.getClientRects().length) back.focus({ preventScroll: true });
}

function renderHistoryBuyers() {
  const rows = state.data.buyers.filter((buyer) => matches(buyer, byId('history-search').value));
  byId('history-buyers').innerHTML = rows.map((buyer) =>
    '<button type="button" data-action="history" data-buyer="' + buyer.id + '" aria-pressed="' +
    (buyer.id === state.historyBuyer) + '">' + buyerLabel(buyer) + '</button>').join('') || '<p class="empty">কোনো পাইকার পাওয়া যায়নি।</p>';
}

function showHistoryDay(openDays = new Set()) {
  const selected = byId('history-day').value;
  const days = selected
    ? [...state.historyDays.keys()].filter((day) => day === selected)
    : [...state.historyDays.keys()].slice(-4);
  byId('clear-history-day').hidden = !selected;
  byId('history-detail').innerHTML = days.map((day) => {
    const group = state.historyDays.get(day);
    const entryRows = group.items.filter((item) => item.kind !== 'payment').map(historyDetail).join('');
    return '<details class="history-day" data-day="' + day + '"' + (selected || openDays.has(day) ? ' open' : '') +
      '><summary>' + icon('chevron') + '<time datetime="' + day + '">' + formatDate(day) + '</time></summary>' +
      '<div class="history-lines">' + entryRows + historyTotals(group) + '</div></details>';
  }).join('') || '<p class="empty">' + (selected ? 'এই তারিখে এই পাইকারের কোনো লেনদেন নেই।' :
    'এই পাইকারের কোনো লেনদেন নেই।') + '</p>';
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

async function renderHistory(keepOpen = false, openDay) {
  const node = byId('history-detail');
  const openDays = new Set(keepOpen ? Array.from(node.querySelectorAll('.history-day[open]'), (detail) => detail.dataset.day) : []);
  if (openDay) openDays.add(openDay);
  const id = state.historyBuyer;
  const request = ++historyRequest;
  const buyer = state.data.buyers.find((item) => item.id === id);
  byId('history').toggleAttribute('data-buyer-selected', Boolean(buyer));
  state.historyDays = new Map();
  byId('history-toolbar').hidden = !buyer;
  byId('delete-buyer').hidden = !buyer;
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
      if (!state.historyDays.has(item.day)) {
        state.historyDays.set(item.day, { previous: balance, sales: 0, payments: 0, items: [] });
      }
      const group = state.historyDays.get(item.day);
      group.items.push(item);
      balance += item.kind === 'payment' ? -item.amount : item.amount;
      if (item.kind === 'opening') group.previous += item.amount;
      if (item.kind === 'payment') group.payments += item.amount;
      if (item.kind === 'sale') group.sales += item.amount;
    }
    showHistoryDay(openDays);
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
  const history = byId('entry-buyer-history');
  history.hidden = !state.buyer || state.kind !== 'payment';
  if (state.buyer) history.dataset.buyer = state.buyer.id;
  note.hidden = !state.buyer;
  if (!state.buyer) return;
  const buyer = state.data.buyers.find((item) => item.id === state.buyer.id);
  note.textContent = state.kind === 'payment' && buyer
    ? (buyer.balance < 0 ? 'বর্তমান অগ্রিম ' : 'বর্তমান বাকি ') + money(Math.abs(buyer.balance))
    : 'সাবেক বাকি ' + money(buyer?.previous ?? 0);
}

function syncEntryFields() {
  const disabled = !state.buyer || entrySaving;
  for (const field of ['fish', 'rate', 'weight', 'amount']) entry.elements[field].disabled = disabled;
  byId('save-entry').disabled = disabled;
}

function pickBuyer(buyer) {
  if (state.kind === 'payment' && state.buyer?.id !== buyer?.id) entry.elements.amount.value = '';
  if (buyer && state.duesPayment?.buyerId !== buyer.id) state.duesPayment = null;
  state.buyer = buyer ?? null;
  buyerInput.value = buyer ? label(buyer) : '';
  closeSuggestions();
  updateBuyerNote();
  syncEntryFields();
}

function changeKind(kind) {
  state.kind = kind;
  if (kind !== 'payment') state.duesPayment = null;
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

function toggleOpeningNote() {
  const show = dialogType === 'opening' || (dialogType === 'buyer' && Boolean(record.elements.openingAmount.value.trim()));
  byId('opening-note-box').hidden = !show;
  record.elements.openingNote.disabled = !show;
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
  byId('opening-label').textContent = opening ? 'শুরুর বকেয়া (৳)' : 'পূর্বের খাতার বকেয়া (ঐচ্ছিক)';
  record.elements.openingAmount.required = opening;
  if (opening) {
    const saved = state.data.opening.find((item) => item.buyerId === state.historyBuyer);
    if (saved) {
      record.elements.openingAmount.value = saved.amount / 100;
      record.elements.openingNote.value = saved.note ?? '';
    }
  }
  toggleOpeningNote();
  if (type === 'buyer' && !state.buyer) record.elements.name.value = buyerInput.value;
  byId('record-dialog').showModal();
}

function openUpdate(kind, item, buyer) {
  const sale = kind === 'sale';
  const payment = kind === 'payment';
  updateTarget = { kind, id: item?.id ?? buyer.id, shop: state.shop };
  updateForm.reset();
  byId('update-title').textContent = sale ? 'মাছ বিক্রি সংশোধন' : payment ? 'টাকা জমা সংশোধন' : 'মোবাইল নম্বর যোগ করুন';
  byId('update-description').textContent = label(buyer) + (item ? ' · ' + (item.fish ? item.fish + ' · ' : '') + formatDate(item.day) : '');
  byId('update-sale-fields').hidden = !sale;
  byId('update-phone-field').hidden = kind !== 'phone';
  byId('update-payment-field').hidden = !payment;
  report(byId('update-status'), '');
  if (sale) {
    updateForm.elements.rate.value = item.rate / 100;
    updateForm.elements.weight.value = item.grams / 1000;
    previewTotal(updateForm, 'update-preview');
  }
  if (payment) updateForm.elements.amount.value = item.amount / 100;
  byId('update-dialog').showModal();
  updateForm.elements[sale ? 'rate' : payment ? 'amount' : 'phone'].focus();
}

function openDelete(resource, id, buyer, item) {
  const wholeBuyer = resource === 'buyers';
  const debt = resource === 'debts';
  const kind = item?.kind;
  const payment = kind === 'payment';
  deleteTarget = { resource, id, kind, shop: state.shop };
  byId('delete-title').textContent = debt ? 'দেনার এন্ট্রি মুছবেন?' :
    wholeBuyer ? 'পাইকার মুছবেন?' : payment ? 'টাকা জমার এন্ট্রি মুছবেন?' : 'মাছের এন্ট্রি মুছবেন?';
  byId('delete-description').textContent = debt ? item.name + ' · ' + money(item.amount) : label(buyer) + (wholeBuyer
    ? '। এই পাইকারের বিক্রি, জমা ও শুরুর বকেয়াও মুছে যাবে।'
    : ' · ' + (payment ? 'টাকা জমা' : item.fish || 'মাছ বিক্রি') + ' · ' + money(item.amount));
  deleteNo.disabled = deleteYes.disabled = false;
  report(byId('delete-status'), '');
  deleteDialog.showModal();
}

document.addEventListener('click', (event) => {
  if (!event.target.closest('.buyer-wrap')) closeSuggestions();
  const button = event.target.closest('button');
  if (!button) return;
  if (button.dataset.view) changeView(button.dataset.view);
  if (button.dataset.kind) changeKind(button.dataset.kind);
  if (button.dataset.pick !== undefined) {
    pickBuyer(suggestionList[Number(button.dataset.pick)]);
    if (state.kind === 'sale') entry.elements.fish.focus();
    else entry.elements.amount.focus();
  }
  const { action, buyer: id } = button.dataset;
  if (action === 'history') openBuyerHistory(Number(id));
  if (action === 'payment') {
    const buyer = state.data.buyers.find((item) => item.id === Number(id));
    if (!buyer) return;
    const fromDues = state.view === 'dues';
    if (state.kind !== 'payment' || state.buyer?.id !== buyer.id) entry.elements.amount.value = '';
    changeView('daily');
    changeKind('payment');
    pickBuyer(buyer);
    if (fromDues) state.duesPayment = { buyerId: buyer.id };
    entry.elements.amount.focus();
  }
  if (action === 'edit-entry' || action === 'delete-entry') {
    const day = button.closest('.history-day')?.dataset.day;
    const items = state.historyDays.get(day)?.items;
    const item = items?.find((candidate) => candidate.id === Number(button.dataset.entry) && candidate.kind !== 'opening');
    const buyer = state.data.buyers.find((candidate) => candidate.id === state.historyBuyer);
    if (item && buyer) {
      if (action === 'delete-entry') openDelete('entries', item.id, buyer, item);
      else openUpdate(item.kind, { ...item, day }, buyer);
    }
  }
});

options.addEventListener('mousedown', (event) => event.preventDefault());
buyerInput.addEventListener('focus', showSuggestions);
buyerInput.addEventListener('click', () => { if (options.hidden) showSuggestions(); });
buyerInput.addEventListener('blur', closeSuggestions);
buyerInput.addEventListener('input', () => {
  if (state.kind === 'payment' && state.buyer) entry.elements.amount.value = '';
  state.buyer = null;
  updateBuyerNote();
  syncEntryFields();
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
  if (entrySaving) return;
  const fields = Object.fromEntries(new FormData(entry));
  entrySaving = true;
  syncEntryFields();
  report(status, '');
  const { shop, day, kind, buyer, duesPayment } = state;
  try {
    await api(shopPath('entries', shop), { ...fields, buyerId: buyer.id, day, kind });
    if (state.shop === shop && state.day === day) {
      if (state.kind === kind && state.buyer?.id === buyer.id) {
        entry.reset();
        pickBuyer(null);
        previewTotal();
      }
      showToast('এন্ট্রি সেভ হয়েছে', label(buyer));
      await refresh();
      if (kind === 'payment' && duesPayment?.buyerId === buyer.id && state.duesPayment === duesPayment) {
        openBuyerHistory(buyer.id, day);
      }
    }
  } catch (error) {
    if (state.shop === shop && state.day === day) report(status, error.message, true);
  } finally {
    entrySaving = false;
    syncEntryFields();
  }
});

byId('add-buyer').addEventListener('click', () => openDialog('buyer'));
byId('edit-opening').addEventListener('click', () => openDialog('opening'));
record.elements.openingAmount.addEventListener('input', toggleOpeningNote);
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
  const resource = kind === 'phone' ? 'buyers' : 'entries';
  const fields = { ...Object.fromEntries(new FormData(updateForm)), kind };
  button.disabled = true;
  report(byId('update-status'), '');
  try {
    await api(shopPath(resource + '/' + id, shop), fields, 'PATCH');
    byId('update-dialog').close();
    if (state.shop === shop && await refresh() && state.view === 'history') {
      if (kind !== 'phone') await renderHistory(true);
      else {
        renderBuyerPhone(state.data.buyers.find((item) => item.id === state.historyBuyer));
        byId('history-phone').focus();
      }
    }
    showToast('পরিবর্তন সেভ হয়েছে।');
  } catch (error) {
    report(byId('update-status'), error.message, true);
  } finally {
    button.disabled = false;
  }
});
byId('delete-buyer').addEventListener('click', () => {
  const buyer = state.data.buyers.find((item) => item.id === state.historyBuyer);
  if (buyer) openDelete('buyers', buyer.id, buyer);
});
deleteNo.addEventListener('click', () => deleteDialog.close());
deleteDialog.addEventListener('cancel', (event) => {
  if (deleteYes.disabled) event.preventDefault();
});
deleteYes.addEventListener('click', async () => {
  if (!deleteDialog.open || deleteYes.disabled) return;
  const target = deleteTarget;
  const { resource, id, kind, shop } = target;
  const wholeBuyer = resource === 'buyers';
  const debt = resource === 'debts';
  const confirmation = wholeBuyer ? 'CONFIRM' : 'confirm';
  deleteNo.disabled = deleteYes.disabled = true;
  report(byId('delete-status'), '');
  try {
    await api(shopPath(resource + '/' + id, shop), { confirmation, kind }, 'DELETE');
    if (wholeBuyer) {
      if (state.buyer?.id === id) {
        entry.reset();
        pickBuyer(null);
        previewTotal();
      }
      state.historyBuyer = null;
      byId('history-day').value = '';
    }
    deleteDialog.close();
    const refreshed = await refresh();
    if (debt) {
      const nextButton = byId('debt-rows').querySelector('.debt-edit');
      (nextButton || debtDayInput).focus();
    } else if (refreshed) {
      await renderHistory(!wholeBuyer);
    }
    showToast(debt ? 'দেনার এন্ট্রি মুছে দেওয়া হয়েছে।' : wholeBuyer ? 'পাইকার ও তাঁর হিসাব মুছে দেওয়া হয়েছে।' :
      kind === 'payment' ? 'টাকা জমার এন্ট্রি মুছে দেওয়া হয়েছে।' : 'মাছের এন্ট্রি মুছে দেওয়া হয়েছে।');
  } catch (error) {
    report(byId('delete-status'), error.message, true);
  } finally {
    if (deleteTarget === target) deleteNo.disabled = deleteYes.disabled = false;
  }
});

byId('download-dues').addEventListener('click', async (event) => {
  const button = event.currentTarget;
  const todayOnly = state.duesMode === 'today';
  const day = todayOnly ? state.today : state.duesDay;
  button.disabled = true;
  try {
    const { buyers } = await api(shopPath('dashboard?day=' + encodeURIComponent(day)));
    const rows = buyers.filter((buyer) => hasOutstandingDues(buyer, todayOnly)).map((buyer) => ({
      name: label(buyer), balance: buyer.balance,
    }));
    const { downloadDuesPdf } = await import('./dues-pdf.js?v=7e03f87');
    await downloadDuesPdf(rows, { day, todayOnly });
  } catch (error) {
    report(byId('global-error'), error.message, true);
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
      await api(shopPath('entries'), { buyerId: state.historyBuyer, amount: input.openingAmount, note: input.openingNote, kind: 'opening' });
      if (await refresh()) await renderHistory();
    }
    byId('record-dialog').close();
  } catch (error) {
    report(feedback, error.message, true);
  } finally {
    button.disabled = false;
  }
});

function changeDebtDay(day) {
  if (!day || day > state.today) {
    debtDayInput.value = state.debtDay;
    report(byId('global-error'), 'আজকের বা আগের একটি তারিখ বাছুন।', true);
    return;
  }
  state.debtDay = debtDayInput.value = day;
  report(byId('global-error'), '');
  changeDashboardDay(day);
}

byId('add-debt').addEventListener('click', () => openDebt());
debtDayInput.addEventListener('change', () => changeDebtDay(debtDayInput.value));
byId('debts-today').addEventListener('click', () => {
  changeDebtDay(state.today);
  debtDayInput.focus();
});
byId('debt-rows').addEventListener('click', (event) => {
  const button = event.target.closest('button');
  const row = button?.closest('[data-debt-id]');
  if (!row) return;
  const item = state.data.debts?.find((debt) => debt.id === Number(row.dataset.debtId));
  if (!item) return;
  if (button.classList.contains('debt-note-button')) {
    byId('debt-note-creditor').textContent = item.name;
    byId('debt-note-text').textContent = item.note;
    byId('debt-note-dialog').showModal();
  } else if (button.classList.contains('debt-remove')) {
    openDelete('debts', item.id, null, item);
  } else {
    openDebt(item);
  }
});
const debtCancel = byId('debt-cancel');
const debtSave = debtForm.querySelector('[type="submit"]');
debtCancel.addEventListener('click', () => debtDialog.close());
debtDialog.addEventListener('cancel', (event) => {
  if (debtSave.disabled) event.preventDefault();
});
debtForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (debtSave.disabled) return;
  const { id, day, shop } = debtTarget;
  const fields = Object.fromEntries(new FormData(debtForm));
  debtSave.disabled = debtCancel.disabled = true;
  report(byId('debt-status'), '');
  try {
    const resource = id ? 'debts/' + id : 'debts';
    await api(shopPath(resource, shop), { ...fields, day }, id ? 'PATCH' : 'POST');
    if (state.shop === shop && state.day === day) await refresh();
    debtDialog.close();
    if (state.view === 'debts') {
      const row = id && byId('debt-rows').querySelector('[data-debt-id="' + id + '"] .debt-edit');
      (row || byId('add-debt')).focus();
    }
    showToast(id ? 'দেনা সংশোধন হয়েছে' : 'দেনা সেভ হয়েছে');
  } catch (error) {
    report(byId('debt-status'), error.message, true);
  } finally {
    debtSave.disabled = debtCancel.disabled = false;
  }
});

function changeDuesDate(day) {
  if (!day || day > state.today) {
    dateInput.value = state.duesDay;
    duesDesktopDay.value = state.duesMode === 'all' ? state.duesDay : state.today;
    report(byId('global-error'), 'আজকের বা আগের একটি তারিখ বাছুন।', true);
    return;
  }
  if (state.duesMode === 'today' && day === state.today) return;
  state.duesDay = dateInput.value = day;
  report(byId('global-error'), '');
  report(status, '');
  changeDuesMode('all');
}

dateInput.addEventListener('change', () => changeDuesDate(dateInput.value));
duesDesktopDay.addEventListener('change', () => changeDuesDate(duesDesktopDay.value));
byId('minimum-due').addEventListener('input', renderDues);
byId('dues-search').addEventListener('input', renderDues);
const duesModes = document.querySelectorAll('[data-dues-mode]');
function changeDuesMode(mode) {
  state.duesMode = mode;
  duesModes.forEach((option) => option.setAttribute('aria-pressed', String(option.dataset.duesMode === mode)));
  changeView('dues');
  renderDues();
}
duesModes.forEach((button) => button.addEventListener('click', () => changeDuesMode(button.dataset.duesMode)));
byId('history-search').addEventListener('input', renderHistoryBuyers);
byId('change-history-buyer').addEventListener('click', () => {
  changeView('dues');
  const row = byId('dues-rows').querySelector('[data-action="history"][data-buyer="' + state.historyBuyer + '"]');
  (row || byId('dues-search')).focus();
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
  state.debtDay = day;
  dateInput.value = day;
  dateInput.max = day;
  duesDesktopDay.value = day;
  duesDesktopDay.max = day;
  debtDayInput.value = day;
  debtDayInput.max = day;
  byId('history-day').max = day;
  byId('mode').hidden = !demo;
  byId('mode').textContent = document.documentElement.hasAttribute('data-browser-demo') ? 'ডেমো · এন্ট্রি এই ব্রাউজারে থাকে' : 'ডেমো ডেটাবেস';
  await refresh();
} catch (error) {
  report(byId('global-error'), error.message, true);
}
