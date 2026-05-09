const CONFIG = window.APP_CONFIG;

function getApiUrl(key) {
  return CONFIG.apis[key];
}

function endpointUrl(apiKey, endpointKey) {
  return `${CONFIG.apis[apiKey]}${CONFIG.endpoints[endpointKey]}`;
}

function setActiveNav() {
  const current = location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav-link').forEach(link => {
    const href = link.getAttribute('href');
    if (href === current) link.classList.add('active');
  });
}

function mountConfigInfo() {
  document.querySelectorAll('[data-api-config]').forEach(el => {
    el.textContent = JSON.stringify(CONFIG.apis, null, 2);
  });
}

function showStatus(id, type, message) {
  const box = document.getElementById(id);
  if (!box) return;
  box.className = `status-box show status-${type}`;
  box.textContent = message;
}

function safeJsonParse(text) {
  try { return JSON.parse(text); } catch { return text; }
}

async function request(url, options = {}) {
  const response = await fetch(url, options);
  const text = await response.text();
  const data = safeJsonParse(text);
  if (!response.ok) {
    const msg = typeof data === 'string' ? data : JSON.stringify(data);
    throw new Error(`HTTP ${response.status} - ${msg}`);
  }
  return data;
}

async function loadSidebar() {
    try {
        const response = await fetch('sidebar.html');
        
        if (!response.ok) {
            throw new Error('Erro ao carregar a sidebar');
        }
        
        const html = await response.text();
        

        const container = document.getElementById('sidebar-container');
        if (container) {
            container.innerHTML = html;
            marcarMenuAtivo();
        }
    } catch (error) {
        console.error('Falha ao injetar a sidebar:', error);
    }
}

function marcarMenuAtivo() {
    const links = document.querySelectorAll('.nav-link');
    const urlAtual = window.location.pathname.split('/').pop();

    links.forEach(link => {
        if (link.getAttribute('href') === urlAtual) {
            link.classList.add('active'); 
        }
    });
}


function objectToRows(items, columns) {
  return items.map(item => columns.map(col => {
    if (typeof col.value === 'function') return col.value(item);
    return getByPath(item, col.value);
  }));
}

function getByPath(obj, path) {
  return path.split('.').reduce((acc, key) => acc && acc[key] != null ? acc[key] : '', obj);
}

function renderTable(tableId, columns, items = []) {
  const table = document.getElementById(tableId);
  if (!table) return;
  const thead = table.querySelector('thead');
  const tbody = table.querySelector('tbody');
  thead.innerHTML = `<tr>${columns.map(c => `<th>${c.label}</th>`).join('')}</tr>`;
  if (!items.length) {
    tbody.innerHTML = `<tr><td colspan="${columns.length}">Nenhum registro encontrado.</td></tr>`;
    return;
  }
  const rows = objectToRows(items, columns);
  tbody.innerHTML = rows.map(row => `<tr>${row.map(val => `<td>${formatCell(val)}</td>`).join('')}</tr>`).join('');
}

function formatCell(val) {
  if (val === null || val === undefined || val === '') return '-';
  if (typeof val === 'object') return `<pre class="small">${escapeHtml(JSON.stringify(val, null, 2))}</pre>`;
  return escapeHtml(String(val));
}

function escapeHtml(text) {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function attachSearch(inputId, sourceItems, renderFn) {
  const input = document.getElementById(inputId);
  if (!input) return;
  input.addEventListener('input', () => {
    const term = input.value.trim().toLowerCase();
    const filtered = sourceItems().filter(item => JSON.stringify(item).toLowerCase().includes(term));
    renderFn(filtered);
  });
}

function bindJsonSubmit(formId, statusId, url, buildPayload, successMessage) {
  const form = document.getElementById(formId);
  if (!form) return;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const payload = buildPayload(new FormData(form));
      const result = await request(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      showStatus(statusId, 'success', `${successMessage} ${JSON.stringify(result)}`);
      form.reset();
    } catch (error) {
      showStatus(statusId, 'error', error.message);
    }
  });
}

function bindFormUrlencodedSubmit(formId, statusId, url, buildParams, successMessage) {
  const form = document.getElementById(formId);
  if (!form) return;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const params = buildParams(new FormData(form));
      const result = await request(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
        body: new URLSearchParams(params).toString()
      });
      showStatus(statusId, 'success', `${successMessage} ${JSON.stringify(result)}`);
      form.reset();
    } catch (error) {
      showStatus(statusId, 'error', error.message);
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  setActiveNav();
  mountConfigInfo();
});
