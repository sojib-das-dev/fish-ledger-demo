import { today, requireValue, name, date, units, saleAmounts, mobileNumber, ledgerNote } from './ledger-values.js?v=ce2b9b9';

const storageKey = 'jonoseba-ledger-demo-v1';
const kinds = ['opening', 'sale', 'payment'];
const signedAmount = (item) => item.kind === 'payment' ? -item.amount : item.amount;
const nextId = (items) => items.reduce((max, item) => Math.max(max, item.id), 0) + 1;

function sampleLedger() {
  const day = today();
  const previousDay = new Date(Date.parse(day) - 86400000).toISOString().slice(0, 10);
  const buyers = [
    { id: 1, name: 'নমুনা পাইকার ১', market: 'উত্তর বাজার', phone: null },
    { id: 2, name: 'নমুনা পাইকার ২', market: 'দক্ষিণ বাজার', phone: null },
    { id: 3, name: 'নমুনা পাইকার ৩', market: 'পূর্ব বাজার', phone: null },
  ];
  const entries = [
    { id: 1, buyerId: 1, day: previousDay, kind: 'opening', amount: 250000 },
    { id: 2, buyerId: 2, day: previousDay, kind: 'opening', amount: 180000 },
    { id: 3, buyerId: 3, day: previousDay, kind: 'opening', amount: 420000 },
    { id: 4, buyerId: 1, day, kind: 'sale', fish: 'রুই', ...saleAmounts({ weight: 15, rate: 280 }) },
    { id: 5, buyerId: 1, day, kind: 'sale', fish: 'কাতলা', ...saleAmounts({ weight: 8, rate: 320 }) },
    { id: 6, buyerId: 1, day, kind: 'payment', amount: 200000 },
    { id: 7, buyerId: 2, day, kind: 'sale', fish: 'ইলিশ', ...saleAmounts({ weight: 5, rate: 850 }) },
  ];
  return { buyers, entries };
}

function readLedger(storage) {
  const saved = storage.getItem(storageKey);
  if (saved) {
    const data = JSON.parse(saved);
    data.debts ??= [];
    return data;
  }
  const data = sampleLedger();
  data.debts = [];
  storage.setItem(storageKey, JSON.stringify(data));
  return data;
}

function dashboard(data, day) {
  const buyers = data.buyers.map((buyer) => {
    let previous = 0;
    let sales = 0;
    let payments = 0;
    let activity = 0;
    for (const item of data.entries) {
      if (item.buyerId !== buyer.id || item.day > day) continue;
      if (item.kind === 'opening' || item.day < day) previous += signedAmount(item);
      else {
        activity++;
        if (item.kind === 'sale') sales += item.amount;
        if (item.kind === 'payment') payments += item.amount;
      }
    }
    return { ...buyer, previous, sales, payments, activity, balance: previous + sales - payments };
  });
  return {
    buyers,
    opening: data.entries.filter((item) => item.kind === 'opening'),
    entries: data.entries.filter((item) => item.day === day && item.kind !== 'opening'),
    fish: [...new Set(data.entries.filter((item) => item.kind === 'sale' && item.fish).map((item) => item.fish))],
    latest: data.entries.findLast((item) => item.day <= day && item.kind !== 'opening') ?? null,
    debts: data.debts.filter((item) => item.day === day),
    totalPayments: data.entries.reduce((sum, item) => sum + (item.kind === 'payment' && item.day <= day ? item.amount : 0), 0),
  };
}

function addEntry(data, buyerId, input) {
  const { kind } = input;
  requireValue(kinds.includes(kind), 'লেনদেনের ধরন বাছুন।');
  const opening = data.entries.find((item) => item.buyerId === buyerId && item.kind === 'opening');
  let day = input.day;
  let note;
  if (kind === 'opening') {
    const firstDay = data.entries.filter((item) => item.buyerId === buyerId && item.kind !== 'opening')
      .map((item) => item.day).sort()[0];
    day = date(day ?? opening?.day ?? firstDay ?? today());
    note = ledgerNote(input.note ?? opening?.note);
    requireValue(!firstDay || day <= firstDay, 'শুরুর বকেয়ার তারিখ পাইকারের প্রথম লেনদেনের দিন বা তার আগে দিন।');
  } else {
    day = date(day);
    requireValue(!opening || opening.day <= day, 'শুরুর বকেয়ার তারিখ থেকে লেনদেন দিন।');
  }
  const amounts = kind === 'sale'
    ? { fish: name(input.fish, 'মাছের নাম', true) || null, ...saleAmounts(input) }
    : { amount: units(input.amount, 2, 'টাকার পরিমাণ', kind === 'opening') };
  if (kind === 'opening' && opening) Object.assign(opening, { day, note, ...amounts });
  else data.entries.push({ id: nextId(data.entries), buyerId, day, kind, note, ...amounts });
}

export function demoApi(path, input, method = 'POST', storage = globalThis.localStorage) {
  if (path === 'shops') return { day: today(), demo: true, shops: [{ id: 1 }] };
  const [resource, key] = path.replace(/^shops\/1\//, '').split('/');
  const data = readLedger(storage);
  const buyer = data.buyers.find((item) => item.id === Number(key ?? input?.buyerId));
  if (!input && resource.startsWith('dashboard?')) {
    return dashboard(data, date(new URLSearchParams(resource.split('?')[1]).get('day')));
  }
  if (!input && resource === 'history') {
    requireValue(buyer, 'পাইকার খুঁজে পাওয়া যায়নি।');
    return data.entries.filter((item) => item.buyerId === buyer.id).sort((a, b) =>
      a.day.localeCompare(b.day) || Number(a.kind !== 'opening') - Number(b.kind !== 'opening') || a.id - b.id);
  }
  let result = {};
  if (resource === 'buyers' && !key && method === 'POST') {
    const label = name(input.name, 'পাইকারের নাম');
    const market = name(input.market, 'বাজারের নাম');
    requireValue(!data.buyers.some((item) => item.name === label && item.market === market), 'এই নাম ও বাজারে একজন পাইকার আছে।');
    const id = nextId(data.buyers);
    const openingAmount = String(input.openingAmount ?? '').trim();
    if (openingAmount) addEntry(data, id, { day: input.openingDay, kind: 'opening', amount: openingAmount, note: input.openingNote });
    data.buyers.push({ id, name: label, market, phone: null });
    result = { id };
  } else if (resource === 'buyers' && method === 'PATCH') {
    requireValue(buyer, 'পাইকার খুঁজে পাওয়া যায়নি।');
    buyer.phone = mobileNumber(input.phone);
  } else if (resource === 'entries' && method === 'PATCH') {
    const kind = input.kind === 'payment' ? 'payment' : 'sale';
    const item = data.entries.find((entry) => entry.id === Number(key) && entry.kind === kind);
    requireValue(item, 'এন্ট্রিটি পাওয়া যায়নি।');
    Object.assign(item, kind === 'sale' ? saleAmounts(input) : { amount: units(input.amount, 2, 'জমার পরিমাণ') });
  } else if (resource === 'entries' && key && method === 'DELETE') {
    const kind = input.kind === 'payment' ? 'payment' : 'sale';
    const description = kind === 'payment' ? 'জমার' : 'বিক্রির';
    requireValue(input.confirmation === 'confirm', description + ' এন্ট্রি মুছতে confirm লিখুন।');
    const entry = data.entries.find((item) => item.id === Number(key) && item.kind === kind);
    requireValue(entry, description + ' এন্ট্রিটি পাওয়া যায়নি।');
    data.entries = data.entries.filter((item) => item !== entry);
  } else if (resource === 'buyers' && key && method === 'DELETE') {
    requireValue(input.confirmation === 'CONFIRM', 'পাইকার মুছতে CONFIRM লিখুন।');
    requireValue(buyer, 'পাইকার খুঁজে পাওয়া যায়নি।');
    data.buyers = data.buyers.filter((item) => item !== buyer);
    data.entries = data.entries.filter((item) => item.buyerId !== buyer.id);
  } else if (resource === 'entries' && !key && method === 'POST') {
    requireValue(buyer, 'একজন পাইকার বাছুন।');
    addEntry(data, buyer.id, input);
  } else if (resource === 'debts' && !key && method === 'POST') {
    const day = date(input.day);
    const creditor = name(input.name, 'পাওনাদারের নাম');
    const amount = units(input.amount, 2, 'দেনার পরিমাণ');
    const id = nextId(data.debts);
    data.debts.push({ id, day, name: creditor, amount, note: ledgerNote(input.note) });
    result = { id };
  } else if (resource === 'debts' && key && method === 'PATCH') {
    const creditor = name(input.name, 'পাওনাদারের নাম');
    const amount = units(input.amount, 2, 'দেনার পরিমাণ', true);
    const debt = data.debts.find((item) => item.id === Number(key));
    requireValue(debt, 'দেনার এন্ট্রিটি পাওয়া যায়নি।');
    const note = input.note === undefined ? debt.note ?? '' : ledgerNote(input.note);
    Object.assign(debt, { name: creditor, amount, note });
  } else if (resource === 'debts' && key && method === 'DELETE') {
    requireValue(input.confirmation === 'confirm', 'দেনা মুছতে নিশ্চিত করুন।');
    const debt = data.debts.find((item) => item.id === Number(key));
    requireValue(debt, 'দেনার এন্ট্রিটি পাওয়া যায়নি।');
    data.debts = data.debts.filter((item) => item !== debt);
  } else {
    throw new Error('পাতাটি পাওয়া যায়নি।');
  }
  storage.setItem(storageKey, JSON.stringify(data));
  return result;
}
