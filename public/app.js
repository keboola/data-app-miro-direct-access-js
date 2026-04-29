const tabs = document.querySelectorAll('nav button');
const sections = document.querySelectorAll('.tab');
const filterInput = document.getElementById('filter');
const reloadBtn = document.getElementById('reload');
const tbody = document.querySelector('#beers tbody');
const banner = document.getElementById('banner');
const count = document.getElementById('count');
const form = document.getElementById('beer-form');
const formStatus = document.getElementById('form-status');

let allBeers = [];

function setupTabs() {
  for (const b of tabs) {
    b.addEventListener('click', () => {
      tabs.forEach((x) => x.classList.remove('active'));
      sections.forEach((x) => x.classList.remove('active'));
      b.classList.add('active');
      document.getElementById(`tab-${b.dataset.tab}`).classList.add('active');
    });
  }
}

function esc(v) {
  if (v == null) return '';
  return String(v).replace(/[&<>"]/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;',
  })[c]);
}

function fmt(v) {
  if (v == null || v === '') return '';
  const n = Number(v);
  return Number.isFinite(n) ? n.toFixed(1) : '';
}

function render() {
  const q = (filterInput.value || '').toLowerCase().trim();
  const matches = q
    ? allBeers.filter((r) =>
        (r.name || '').toLowerCase().includes(q) ||
        (r.style || '').toLowerCase().includes(q),
      )
    : allBeers;

  count.textContent =
    `${matches.length} beer${matches.length === 1 ? '' : 's'}` +
    (q ? ` (filtered from ${allBeers.length})` : '');

  tbody.innerHTML = '';
  for (const r of matches) {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${esc(r.id)}</td>
      <td>${esc(r.name)}</td>
      <td>${esc(r.style)}</td>
      <td>${esc(r.brewery_id)}</td>
      <td>${fmt(r.abv)}</td>
      <td>${fmt(r.ibu)}</td>
      <td>${fmt(r.ounces)}</td>
    `;
    tbody.appendChild(tr);
  }
}

async function loadBeers() {
  banner.classList.add('hidden');
  count.textContent = 'Loading...';
  try {
    const r = await fetch('/api/beers');
    if (!r.ok) throw new Error(`${r.status} ${await r.text()}`);
    const data = await r.json();
    allBeers = data.rows;
    if (data.truncated) {
      banner.textContent = `Showing first ${data.limit.toLocaleString()} beers (results truncated).`;
      banner.classList.remove('hidden');
    }
    render();
  } catch (err) {
    count.textContent = `Error: ${err.message}`;
  }
}

function setupForm() {
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    formStatus.className = '';
    formStatus.textContent = 'Submitting...';

    const data = Object.fromEntries(new FormData(form).entries());
    for (const k of ['abv', 'ibu', 'ounces']) {
      if (data[k] === '' || data[k] == null) delete data[k];
      else data[k] = Number(data[k]);
    }

    try {
      const r = await fetch('/api/beers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!r.ok) {
        const text = await r.text();
        let detail = text;
        try { detail = JSON.parse(text).error || text; } catch {}
        throw new Error(detail);
      }
      const out = await r.json();
      formStatus.className = 'ok';
      formStatus.textContent = `Saved. id = ${out.id}`;
      form.reset();
      document.querySelector('nav button[data-tab="browse"]').click();
      loadBeers();
    } catch (err) {
      formStatus.className = 'error';
      formStatus.textContent = `Error: ${err.message}`;
    }
  });
}

let filterTimer;
function setupFilter() {
  filterInput.addEventListener('input', () => {
    clearTimeout(filterTimer);
    filterTimer = setTimeout(render, 100);
  });
  reloadBtn.addEventListener('click', loadBeers);
}

document.addEventListener('DOMContentLoaded', () => {
  setupTabs();
  setupFilter();
  setupForm();
  loadBeers();
});
