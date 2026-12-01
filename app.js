'use strict';

const icons = {
  leaf: '<path d="M5 19C4 8 11 4 20 4c0 10-5 15-12 14M4 21l11-11"/>',
  home: '<path d="m3 10 9-7 9 7v10H3zM9 20v-6h6v6"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18m-13 5h3m3 0h3"/>',
  pill: '<path d="M5 19a5 5 0 0 1 0-7l7-7a5 5 0 0 1 7 7l-7 7a5 5 0 0 1-7 0Zm4-11 7 7"/>',
  report: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6m-6 4h6m-6 4h5"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 5v2"/>',
  stool: '<path d="M4 15h16M6 15a6 6 0 0 0 12 0m-9 5h6M8 12c-2-2 2-3 1-5m3 5c-2-2 2-4 1-7m3 7c-2-2 2-3 1-5"/>',
  pulse: '<path d="M3 12h4l3-6 4 12 3-6h4"/>',
  food: '<path d="M5 3v6a3 3 0 0 0 6 0V3M8 3v18m11 0V3c-3 2-4 5-4 9h4"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>'
};
const bristol = [
  ['Boletes dures separades', '<circle cx="10" cy="17" r="4"/><circle cx="21" cy="10" r="4"/><circle cx="28" cy="21" r="4"/><circle cx="40" cy="15" r="4"/>'],
  ['Forma de salsitxa amb grumolls', '<path d="M6 21Q3 14 11 13Q12 7 20 10Q25 4 31 9Q41 6 44 14Q49 21 41 24Q35 29 28 24Q20 29 15 24Q8 27 6 21Z"/>'],
  ['Forma de salsitxa amb esquerdes', '<path d="M7 22Q1 14 12 11Q29 5 43 12Q50 19 41 23Q24 27 7 22Z"/><path d="m15 17 4-5m5 7 2-8m8 5 4-4" stroke="#fff" fill="none"/>'],
  ['Allargada, llisa i tova', '<path d="M8 22Q1 19 7 13Q18 7 29 13Q36 17 42 11Q48 8 46 16Q44 25 33 24Q21 15 8 22Z"/>'],
  ['Trossos tous amb vores definides', '<ellipse cx="11" cy="19" rx="7" ry="5"/><ellipse cx="25" cy="12" rx="7" ry="5"/><ellipse cx="39" cy="20" rx="7" ry="5"/>'],
  ['Trossos pastosos amb vores irregulars', '<path d="m4 20 2-5 5 1 3-3 4 6-2 5-8 1zM18 11l4-4 5 1 3-3 5 6-3 5-8 1zM31 22l6-5 4 2 4-1 3 6-5 4-8-1z"/>'],
  ['Líquida, sense trossos sòlids', '<path d="M4 21Q4 17 14 16Q20 15 23 10Q27 7 32 14Q35 17 44 18Q51 22 42 25Q21 29 8 25Q4 24 4 21Z"/>']
];
const symptoms = { inflor: 'Inflor', rampes: 'Retortijons', lumbar: 'Dolor lumbar', altres: 'Altres' };
const intensities = ['Lleu', 'Moderada', 'Forta'];
const titles = { stool: 'He fet caca', symptom: 'Tinc símptomes', food: 'Què he menjat', well: 'M’he trobat bé', treatment: 'Tractament', note: 'Nota del tractament' };
const storageKey = 'diari-de-la-panxa.v1';
const main = document.querySelector('#main');
const dialog = document.querySelector('#editor');
const form = document.querySelector('#entry-form');
const status = document.querySelector('#status');
const formError = document.querySelector('#form-error');
const dayFormat = new Intl.DateTimeFormat('ca-ES', { dateStyle: 'full' });
let editor;
let statusTimer;
let entries = [];
let storageReadable = true;
let range = { from: today().slice(0, 7) + '-01', to: today() };

try {
  entries = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
  if (!Array.isArray(entries)) throw new Error();
} catch {
  storageReadable = false;
  entries = [];
}

function localDateTime() {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
}

function today() { return localDateTime().slice(0, 10); }
function niceDate(date) { return dayFormat.format(new Date(date + 'T12:00:00')); }
function escapeHtml(value = '') {
  return String(value).replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character]);
}
function icon(name) {
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + icons[name] + '</svg>';
}
function message(text) {
  clearTimeout(statusTimer);
  status.textContent = text;
  statusTimer = setTimeout(() => { status.textContent = ''; }, 4500);
}
function persist(next) {
  try {
    if (!storageReadable) throw new Error();
    localStorage.setItem(storageKey, JSON.stringify(next));
    entries = next;
    return true;
  } catch {
    const text = 'No s’han pogut desar les dades en aquest navegador.';
    if (dialog.open) formError.textContent = text;
    else message(text);
    return false;
  }
}
function pageIntro(title, subtitle) {
  return `<div class="page-intro"><h1>${title}</h1><p>${subtitle}</p></div>`;
}
function empty(title, detail = '') {
  return `<div class="panel empty"><span class="tile-icon">${icon('calendar')}</span><div><strong>${title}</strong>${detail ? `<p>${detail}</p>` : ''}</div></div>`;
}
function action(label, name, value, style = 'quiet') {
  return `<button type="button" class="${style}" data-action="${name}" data-value="${escapeHtml(value)}">${label}</button>`;
}
function rowActions(entry) {
  return `<div class="actions">${action('Edita', 'edit', entry.id)}${action('Elimina', 'delete', entry.id, 'quiet danger')}</div>`;
}
function dailyEvents() {
  return entries.flatMap(entry => entry.type === 'treatment'
    ? [{ date: entry.date, entry, kind: 'start' }, ...(entry.end ? [{ date: entry.end, entry, kind: 'end' }] : [])]
    : [{ date: entry.date, entry, kind: entry.type }])
    .sort((a, b) => b.date.localeCompare(a.date) || (b.entry.time ?? '').localeCompare(a.entry.time ?? ''));
}
function find(id) { return entries.find(entry => entry.id === id); }
function symptomLabel(entry) {
  return entry.symptoms.map(({ name, intensity }) => {
    const label = name === 'altres' && entry.other ? `Altres (${entry.other})` : symptoms[name];
    return intensity ? `${label} (${intensity.toLowerCase()})` : label;
  }).join(', ');
}
function eventText({ entry, kind }) {
  switch (kind) {
    case 'stool': return [`Deposició · Bristol ${entry.bristol}`, [bristol[entry.bristol - 1][0], entry.urgent && 'He hagut de córrer al lavabo', entry.notes].filter(Boolean).join('\n')];
    case 'symptom': return [symptomLabel(entry), [entry.duration && `Durada · ${entry.duration}`, entry.notes].filter(Boolean).join('\n')];
    case 'food': {
      const linked = find(entry.link);
      return ['Nota de menjar', linked ? `${entry.notes}\nVinculada a ${symptomLabel(linked)} · ${niceDate(linked.date)}` : entry.notes];
    }
    case 'well': return ['M’he trobat bé', ''];
    case 'start': return [`Inici de tractament · ${entry.name}`, entry.dose || ''];
    case 'end': return [`Fi de tractament · ${entry.name}`, ''];
    case 'note': return [`Nota de tractament · ${find(entry.parent)?.name ?? ''}`, entry.notes];
  }
}
function renderRecord(event) {
  const [title, detail] = eventText(event);
  const time = event.entry.time ? `${event.entry.time} · ` : '';
  return `<article class="record"><h3>${escapeHtml(time + title)}</h3>${detail ? `<p>${escapeHtml(detail)}</p>` : ''}${rowActions(event.entry)}</article>`;
}
function home() {
  const quick = [
    ['stool', 'stool', 'Registra una deposició'],
    ['symptom', 'pulse', 'Anota com et trobes'],
    ['food', 'food', 'Afegeix una nota de menjar']
  ];
  const events = dailyEvents().filter(event => event.date === today());
  return `<section class="hero">
    <svg class="hero-art" viewBox="0 0 330 240" fill="none" aria-hidden="true">
      <circle cx="209" cy="123" r="98" fill="#c6dbc2"/>
      <path d="M172 237c-2-55 18-108 62-156m-61 111c-52-4-77-37-70-71 41 0 70 27 70 71Zm14-31c9-46 44-69 82-57-12 42-39 60-82 57Zm21-41c-27-33-23-64 4-87 26 24 24 57-4 87Zm24-36c9-31 31-48 61-45-3 26-30 47-61 45Z" fill="#9ebd9e" stroke="currentColor" stroke-width="2"/>
      <path d="M123 239c-3-31-16-54-43-67m152 67c15-31 38-42 65-42" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
    </svg>
    <div class="date-label">${niceDate(today())}</div><h1>Diari de la panxa</h1>
    <p>Anota com et trobes i prepara la pròxima visita de digestiva.</p>
  </section>
  <section><div class="section-head"><h2 class="section-title">Registre ràpid</h2></div>
    <div class="quick-grid">${quick.map(([type, symbol, hint]) =>
      `<button type="button" class="quick" data-action="new" data-value="${type}"><span class="tile-icon">${icon(symbol)}</span><strong>${titles[type]}</strong><small>${hint}</small></button>`).join('')}</div>
    <div class="well">${action(icon('check') + ' Avui m’he trobat bé', 'well', '')}</div>
  </section>
  <section><div class="section-head"><h2 class="section-title">Avui</h2><a class="quiet" href="#cronologia">Veure cronologia</a></div>
    ${events.length ? `<div class="panel">${events.map(renderRecord).join('')}</div>` : empty('Sense registre', 'Encara no hi ha cap entrada d’avui.')}</section>`;
}
function chronology() {
  const groups = new Map([[today(), []]]);
  for (const event of dailyEvents()) {
    if (!groups.has(event.date)) groups.set(event.date, []);
    groups.get(event.date).push(event);
  }
  const dates = [...groups.keys()].sort().reverse();
  let html = pageIntro('Cronologia', 'Les teves entrades per dia, de més recents a més antigues.');
  if (!dailyEvents().length) return html + empty('Sense registre', 'Les entrades que desis apareixeran aquí.');
  // Consecutive gaps share a card so old entries do not generate hundreds of empty rows.
  for (const [index, date] of dates.entries()) {
    const events = groups.get(date);
    html += `<section class="panel day"><h2>${niceDate(date)}</h2>${events.length ? events.map(renderRecord).join('') : '<p>Sense registre</p>'}</section>`;
    const next = dates[index + 1];
    if (!next) continue;
    const lastMissing = shiftDay(date, -1);
    if (lastMissing <= next) continue;
    const firstMissing = shiftDay(next, 1);
    const label = firstMissing === lastMissing ? niceDate(lastMissing) : `${niceDate(firstMissing)} – ${niceDate(lastMissing)}`;
    html += `<section class="panel day"><h2>${label}</h2><p>Sense registre</p></section>`;
  }
  return html;
}
function shiftDay(date, days) {
  const instant = new Date(date + 'T12:00:00Z');
  instant.setUTCDate(instant.getUTCDate() + days);
  return instant.toISOString().slice(0, 10);
}
function treatments() {
  const items = entries.filter(entry => entry.type === 'treatment').sort((a, b) => b.date.localeCompare(a.date));
  return pageIntro('Tractaments', 'Medicació, pautes i canvis durant el tractament.') +
    action('Afegeix un tractament', 'new', 'treatment', 'primary') +
    (items.length ? items.map(entry => {
      const notes = dailyEvents().filter(event => event.kind === 'note' && event.entry.parent === entry.id);
      return `<section class="panel treatment"><h2>${escapeHtml(entry.name)}</h2>
        <p>Inici · ${niceDate(entry.date)}<br>${entry.end ? 'Fi · ' + niceDate(entry.end) : 'En curs'}</p>
        ${entry.dose ? `<p>Pauta · ${escapeHtml(entry.dose)}</p>` : ''}${rowActions(entry)}
        ${notes.map(event => `<article class="record"><h3>${niceDate(event.date)}</h3><p>${escapeHtml(event.entry.notes)}</p>${rowActions(event.entry)}</article>`).join('')}
        ${action('Afegeix una nota', 'note', entry.id, 'secondary')}</section>`;
    }).join('') : `<div class="treatment">${empty('Encara no hi ha tractaments')}</div>`);
}
function summaryData() {
  const within = date => date >= range.from && date <= range.to;
  const records = entries.filter(entry => within(entry.date));
  const counts = bristol.map((_, index) => records.filter(entry => entry.type === 'stool' && entry.bristol === index + 1).length);
  const days = new Map();
  for (const entry of records.filter(entry => entry.type === 'symptom')) {
    for (const { name } of entry.symptoms) {
      if (!days.has(name)) days.set(name, new Set());
      days.get(name).add(entry.date);
    }
  }
  const treatmentLines = entries.filter(entry => entry.type === 'treatment' && entry.date <= range.to && (!entry.end || entry.end >= range.from))
    .map(entry => [entry.name, `Inici · ${niceDate(entry.date)}`, entry.end ? `Fi · ${niceDate(entry.end)}` : 'En curs', entry.dose && `Pauta · ${entry.dose}`].filter(Boolean).join(' · '));
  const noteLines = dailyEvents().filter(event => within(event.date) && event.entry.notes)
    .map(event => {
      const [title] = eventText(event);
      return `${niceDate(event.date)} · ${title} · ${event.entry.notes}`;
    });
  return [
    ['Deposicions per tipus de Bristol', counts.map((count, index) => `Tipus ${index + 1} · ${count}`)],
    ['Dies amb símptomes', Object.entries(symptoms).map(([name, label]) => {
      const count = days.get(name)?.size ?? 0;
      return `${label} · ${count} ${count === 1 ? 'dia' : 'dies'}`;
    })],
    ['Tractaments del període', treatmentLines],
    ['Notes del període', noteLines]
  ];
}
function validRange() { return range.from && range.to && range.from <= range.to; }
function summaryResults() {
  if (!validRange()) return '<p class="form-error">Tria una data d’inici i una de fi igual o posterior.</p>';
  return `<section class="panel summary-panel">${summaryData().map(([title, lines]) =>
    `<h2>${title}</h2>${lines.length ? `<ul class="counts">${lines.map(line => `<li>${escapeHtml(line)}</li>`).join('')}</ul>` : '<p>Sense registre</p>'}`).join('')}</section>
    ${action('Copia el resum', 'copy', '', 'primary')}`;
}
function summary() {
  return pageIntro('Resum per a la visita', 'Tria el període que vols revisar.') +
    `<div class="panel range">${field('Des de', 'from', 'date', range.from)}${field('Fins a', 'to', 'date', range.to)}</div>
    <div id="summary-results">${summaryResults()}</div>`;
}
function render() {
  const pages = { inici: home, cronologia: chronology, tractaments: treatments, resum: summary };
  const requested = location.hash.slice(1);
  const page = Object.hasOwn(pages, requested) ? requested : 'inici';
  main.innerHTML = pages[page]();
  document.querySelectorAll('nav a').forEach(link => {
    if (link.hash === '#' + page) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
}
function field(label, name, type, value = '', required = false) {
  return `<label>${label}<input name="${name}" type="${type}" value="${escapeHtml(value)}"${required ? ' required' : ''}></label>`;
}
function textArea(label, value, required = false) {
  return `<label>${label}<textarea name="notes" rows="3"${required ? ' required' : ''}>${escapeHtml(value)}</textarea></label>`;
}
function option(value, label, selected) {
  return `<option value="${escapeHtml(value)}"${value === selected ? ' selected' : ''}>${escapeHtml(label)}</option>`;
}
function editorFields(type, entry) {
  const date = field('Data', 'date', 'date', entry.date ?? today(), true);
  const notes = textArea('Notes (opcional)', entry.notes);
  switch (type) {
    case 'stool': return field('Data i hora', 'datetime', 'datetime-local', entry.date ? `${entry.date}T${entry.time}` : localDateTime(), true) +
      `<fieldset><legend>Tipus de Bristol</legend>${bristol.map(([description, drawing], index) => {
        const number = index + 1;
        return `<label class="choice bristol"><input type="radio" name="bristol" value="${number}" required${entry.bristol === number ? ' checked' : ''}>
          <svg viewBox="0 0 50 32" fill="currentColor" aria-hidden="true">${drawing}</svg><span>Tipus ${number}<small>${description}</small></span></label>`;
      }).join('')}</fieldset>
      <label class="choice"><input type="checkbox" name="urgent"${entry.urgent ? ' checked' : ''}>He hagut de córrer al lavabo</label>${notes}`;
    case 'symptom': return date + `<fieldset><legend>Símptomes</legend>${Object.entries(symptoms).map(([name, label]) => {
      const selected = entry.symptoms?.find(item => item.name === name);
      return `<div class="sym-row"><label class="choice"><input type="checkbox" name="symptoms" value="${name}"${selected ? ' checked' : ''}>${label}</label>
        <select name="intensity-${name}" aria-label="Intensitat: ${label}"${selected ? '' : ' disabled'}><option value="">Intensitat opcional</option>${intensities.map(level => option(level, level, selected?.intensity)).join('')}</select></div>`;
    }).join('')}</fieldset>` + field('Detall d’«Altres» (opcional)', 'other', 'text', entry.other) +
      field('Durada (opcional)', 'duration', 'text', entry.duration) + notes;
    case 'food': {
      const links = dailyEvents().filter(event => event.kind === 'symptom').map(({ entry: symptom }) =>
        option(symptom.id, `${niceDate(symptom.date)} · ${symptomLabel(symptom)}`, entry.link));
      return date + textArea('Què has menjat?', entry.notes, true) +
        `<label>Vincula la nota a un símptoma (opcional)<select name="link"><option value="">Nota del dia</option>${links.join('')}</select></label>`;
    }
    case 'well': return date;
    case 'treatment': return field('Nom de la medicació', 'name', 'text', entry.name, true) +
      field('Data d’inici', 'date', 'date', entry.date ?? today(), true) +
      field('Pauta (opcional)', 'dose', 'text', entry.dose) + field('Data de fi (opcional)', 'end', 'date', entry.end);
    case 'note': return date + textArea('Nota', entry.notes, true);
  }
}
function openEditor(type, entry = {}, parent = '') {
  editor = { type, id: entry.id, parent: entry.parent ?? parent };
  document.querySelector('#editor-title').textContent = entry.id ? `Edita · ${titles[type]}` : titles[type];
  document.querySelector('#fields').innerHTML = editorFields(type, entry);
  formError.textContent = '';
  dialog.showModal();
  dialog.scrollTop = 0;
}
function id() {
  return crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint32Array(4)), part => part.toString(16)).join('-');
}
form.addEventListener('submit', event => {
  event.preventDefault();
  formError.textContent = '';
  const data = new FormData(form);
  const get = name => (data.get(name) ?? '').trim();
  const entry = { id: editor.id ?? id(), type: editor.type, date: get('date') };
  switch (entry.type) {
    case 'stool':
      [entry.date, entry.time] = get('datetime').split('T');
      Object.assign(entry, { bristol: Number(get('bristol')), urgent: data.has('urgent'), notes: get('notes') });
      break;
    case 'symptom':
      entry.symptoms = data.getAll('symptoms').map(name => ({ name, intensity: get('intensity-' + name) }));
      if (!entry.symptoms.length) { formError.textContent = 'Marca almenys un símptoma.'; return; }
      entry.other = entry.symptoms.some(item => item.name === 'altres') ? get('other') : '';
      Object.assign(entry, { duration: get('duration'), notes: get('notes') });
      break;
    case 'food':
    case 'note':
      entry.notes = get('notes');
      if (!entry.notes) { formError.textContent = 'Escriu una nota.'; return; }
      if (entry.type === 'food') entry.link = get('link');
      else entry.parent = editor.parent;
      break;
    case 'treatment':
      Object.assign(entry, { name: get('name'), dose: get('dose'), end: get('end') });
      if (!entry.name) { formError.textContent = 'Escriu el nom de la medicació.'; return; }
      if (entry.end && entry.end < entry.date) { formError.textContent = 'La data de fi ha de ser igual o posterior a la d’inici.'; return; }
      break;
  }
  if (!persist(editor.id ? entries.map(item => item.id === entry.id ? entry : item) : [...entries, entry])) return;
  dialog.close();
  render();
  message('Entrada desada.');
});
document.querySelectorAll('.close, .cancel').forEach(button => button.addEventListener('click', () => dialog.close()));
form.addEventListener('change', event => {
  if (event.target.name === 'symptoms') form.elements['intensity-' + event.target.value].disabled = !event.target.checked;
});
main.addEventListener('change', event => {
  if (!['from', 'to'].includes(event.target.name)) return;
  range[event.target.name] = event.target.value;
  document.querySelector('#summary-results').innerHTML = summaryResults();
});
main.addEventListener('click', async event => {
  const button = event.target.closest('[data-action]');
  if (!button) return;
  const { action: task, value } = button.dataset;
  if (task === 'new') openEditor(value);
  if (task === 'note') openEditor('note', {}, value);
  if (task === 'edit') {
    const entry = find(value);
    openEditor(entry.type, entry);
  }
  if (task === 'delete') {
    const entry = find(value);
    const prompt = entry.type === 'treatment' ? 'Vols eliminar aquest tractament i totes les seves notes?' : 'Vols eliminar aquesta entrada?';
    if (confirm(prompt) && persist(entries.filter(item => item.id !== value && item.parent !== value)
      .map(item => item.link === value ? { ...item, link: '' } : item))) {
      render();
      message('Entrada eliminada.');
    }
  }
  if (task === 'well') {
    if (entries.some(entry => entry.type === 'well' && entry.date === today())) {
      message('Ja has anotat que avui t’has trobat bé.');
    } else if (persist([...entries, { id: id(), type: 'well', date: today() }])) {
      render();
      message('Entrada desada.');
    }
  }
  if (task === 'copy' && validRange()) {
    const copy = [`Diari de la panxa · ${niceDate(range.from)} – ${niceDate(range.to)}`,
      ...summaryData().map(([title, lines]) => [title, ...(lines.length ? lines.map(line => '• ' + line) : ['Sense registre'])].join('\n'))].join('\n\n');
    try {
      await navigator.clipboard.writeText(copy);
      message('Resum copiat.');
    } catch {
      const area = document.createElement('textarea');
      area.value = copy;
      area.readOnly = true;
      const results = document.querySelector('#summary-results');
      results.querySelector('textarea')?.remove();
      results.append(area);
      area.select();
      let copied = false;
      try { copied = document.execCommand('copy'); } catch { /* Leave the selected text available. */ }
      if (copied) {
        area.remove();
        button.focus();
        message('Resum copiat.');
      } else {
        area.setAttribute('aria-label', 'Text del resum');
        area.rows = 7;
        message('El resum està seleccionat perquè el puguis copiar.');
      }
    }
  }
});
document.querySelectorAll('[data-icon]').forEach(element => element.insertAdjacentHTML('afterbegin', icon(element.dataset.icon)));
window.addEventListener('hashchange', () => { render(); window.scrollTo(0, 0); });
render();
if (!storageReadable) message('No s’han pogut llegir les dades desades.');
