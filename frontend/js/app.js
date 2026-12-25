
const API = 'http://localhost:5001/api';

const money = value => new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', maximumFractionDigits: 0
}).format(Number(value || 0));

async function request(path, options = {}) {
  const response = await fetch(`${API}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Request failed');
  return data;
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[char]));
}

async function loadSummary() {
  try {
    const data = await request('/dashboard/summary');
    document.getElementById('totalTransactions').textContent = data.totalTransactions ?? 0;
    document.getElementById('totalAmount').textContent = money(data.totalAmount);
    document.getElementById('highRisk').textContent = data.highRisk ?? 0;
    document.getElementById('openAlerts').textContent = data.openAlerts ?? 0;
  } catch (error) {
    document.getElementById('totalTransactions').textContent = 'API offline';
  }
}

async function loadTransactions() {
  const body = document.getElementById('transactionsBody');

  try {
    const rows = await request('/transactions');

    if (!rows.length) {
      body.innerHTML = '<tr><td colspan="5" class="empty">No transactions yet. Add your first demo transaction.</td></tr>';
      return;
    }

    body.innerHTML = rows.map(row => `
      <tr>
        <td>#${row.transaction_id}</td>
        <td>${row.account_id}</td>
        <td>${money(row.amount)}</td>
        <td><span class="risk ${escapeHtml(row.risk_level)}">${row.transaction_status === 'ANALYSIS_FAILED' ? 'FAILED' : escapeHtml(row.risk_level)}</span></td>
        <td>${row.risk_score}/100</td>
      </tr>`).join('');
  } catch (error) {
    body.innerHTML = `<tr><td colspan="5" class="empty">${escapeHtml(error.message)}. Is the backend running?</td></tr>`;
  }
}

async function loadAlerts() {
  const list = document.getElementById('alertsList');

  try {
    const alerts = await request('/alerts');

    if (!alerts.length) {
      list.innerHTML = '<p class="empty">No alerts yet. Higher-risk transactions will appear here.</p>';
      return;
    }

    list.innerHTML = alerts.slice(0, 8).map(alert => `
      <article class="alert-item">
        <div class="alert-top">
          <strong>Transaction #${alert.transactionId}</strong>
          <span class="risk ${escapeHtml(alert.riskLevel)}">${escapeHtml(alert.riskLevel)}</span>
        </div>
        <p>Risk score: ${alert.riskScore}/100 · ${escapeHtml((alert.reasons || []).join(', '))}</p>
      </article>`).join('');
  } catch (error) {
    list.innerHTML = `<p class="muted">${escapeHtml(error.message)}. Check MongoDB connection.</p>`;
  }
}

// Load investigation records

async function loadInvestigations() {
  const body = document.getElementById('investigationsBody');

  try {
    const investigations = await request('/investigations');

    if (!investigations.length) {
      body.innerHTML = `
        <tr>
          <td colspan="10" class="empty">
            No investigations have been created yet.
          </td>
        </tr>`;
      return;
    }

    body.innerHTML = investigations.map(item => {
      const alert = item.alertId;

      const amount = alert ? money(alert.amount) : 'N/A';
      const riskScore = alert ? `${alert.riskScore}/100` : 'N/A';
      const riskLevel = alert ? alert.riskLevel : 'N/A';

      const reasons = alert && alert.reasons && alert.reasons.length
        ? alert.reasons.map(reason => escapeHtml(reason)).join(', ')
        : 'No detection reasons available';

      return `
        <tr>
          <td title="${escapeHtml(item._id)}">
            ${escapeHtml(item._id.slice(-8))}
          </td>

          <td>#${item.transactionId}</td>

          <td>${amount}</td>

          <td>${riskScore}</td>

          <td>
            ${riskLevel !== 'N/A'
              ? `<span class="risk ${escapeHtml(riskLevel)}">${escapeHtml(riskLevel)}</span>`
              : 'N/A'}
          </td>

          <td>${reasons}</td>

          <td>${escapeHtml(item.note)}</td>

          <td>
            <span class="investigation-status ${escapeHtml(item.outcome)}">
              ${escapeHtml(item.outcome.replaceAll('_', ' '))}
            </span>
          </td>

          <td>${new Date(item.createdAt).toLocaleDateString('en-IN')}</td>

          <td>
            <select class="investigation-outcome"
              data-id="${escapeHtml(item._id)}">

              <option value="IN_REVIEW"
                ${item.outcome === 'IN_REVIEW' ? 'selected' : ''}>
                In review
              </option>

              <option value="CONFIRMED_SUSPICIOUS"
                ${item.outcome === 'CONFIRMED_SUSPICIOUS' ? 'selected' : ''}>
                Confirmed suspicious
              </option>

              <option value="FALSE_ALARM"
                ${item.outcome === 'FALSE_ALARM' ? 'selected' : ''}>
                False alarm
              </option>

            </select>

            <button class="text-btn update-investigation-btn"
              data-id="${escapeHtml(item._id)}">
              Update
            </button>
          </td>
        </tr>`;
    }).join('');

  } catch (error) {
    body.innerHTML = `
      <tr>
        <td colspan="10" class="empty">
          ${escapeHtml(error.message)}
        </td>
      </tr>`;
  }
}


async function loadAnalytics() {
  const riskChart = document.getElementById('riskChart');
  const alertChart = document.getElementById('alertChart');
  const investigationChart = document.getElementById('investigationChart');
  const dailyChart = document.getElementById('dailyChart');

  try {
    const data = await request('/dashboard/analytics');

    function renderBars(container, items, colorClass) {
      const total = items.reduce((sum, item) => sum + item.count, 0);

      if (!total) {
        container.innerHTML = '<p class="empty">No data available.</p>';
        return;
      }

      container.innerHTML = items.map(item => {
        const percentage = (item.count / total) * 100;

        return `
          <div class="chart-row">
            <div class="chart-label">
              <span>${escapeHtml(item.label)}</span>
              <strong>${item.count}</strong>
            </div>
            <div class="chart-track">
              <div class="chart-bar ${colorClass}"
                style="width:${percentage}%"></div>
            </div>
          </div>
        `;
      }).join('');
    }

    renderBars(riskChart, [
      { label: 'LOW', count: data.riskDistribution.LOW },
      { label: 'MEDIUM', count: data.riskDistribution.MEDIUM },
      { label: 'HIGH', count: data.riskDistribution.HIGH }
    ], 'risk-bar');

    renderBars(alertChart, data.alertStatuses.map(item => ({
      label: item.status.replaceAll('_', ' '),
      count: item.count
    })), 'alert-bar');

    renderBars(investigationChart, data.investigationOutcomes.map(item => ({
      label: item.outcome.replaceAll('_', ' '),
      count: item.count
    })), 'investigation-bar');

    if (!data.dailyActivity.length) {
      dailyChart.innerHTML = '<p class="empty">No recent transaction activity.</p>';
    } else {
      const max = Math.max(...data.dailyActivity.map(item => item.transactions), 1);

      dailyChart.innerHTML = data.dailyActivity.map(item => {
        const date = new Date(item.date).toLocaleDateString('en-IN', {
          day: 'numeric',
          month: 'short',
          timeZone: 'Asia/Kolkata'
        });

        const height = Math.max((item.transactions / max) * 100, 4);

        return `
          <div class="daily-column">
            <strong>${item.transactions}</strong>
            <div class="daily-track">
              <div class="daily-bar" style="height:${height}%"></div>
            </div>
            <span>${date}</span>
            <small>${money(item.amount)}</small>
          </div>
        `;
      }).join('');
    }

  } catch (error) {
    const errorMessage = escapeHtml(error.message);

    [riskChart, alertChart, investigationChart, dailyChart].forEach(chart => {
      chart.innerHTML = `<p class="empty">${errorMessage}</p>`;
    });
  }
}


// Update investigation outcome and note
async function updateInvestigation(id, outcome) {
  const currentNote = prompt('Enter an investigation note:');

  if (currentNote === null) return;

  if (!currentNote.trim()) {
    alert('Investigation note cannot be empty.');
    return;
  }

  try {
    await request(`/investigations/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        outcome,
        note: currentNote.trim()
      })
    });

    alert('Investigation updated successfully.');

    await Promise.all([
      loadInvestigations(),
      loadAlerts(),
      loadSummary()
    ]);
  } catch (error) {
    alert(`Could not update investigation: ${error.message}`);
  }
}


// Create a new investigation
const investigationFormPanel = document.getElementById('investigationFormPanel');
const investigationForm = document.getElementById('investigationForm');

document.getElementById('showInvestigationFormBtn').addEventListener('click', () => {
  investigationFormPanel.classList.remove('hidden');
});

document.getElementById('cancelInvestigationBtn').addEventListener('click', () => {
  investigationFormPanel.classList.add('hidden');
  investigationForm.reset();
  document.getElementById('investigationFormMessage').textContent = '';
});

investigationForm.addEventListener('submit', async event => {
  event.preventDefault();

  const message = document.getElementById('investigationFormMessage');
  const submitButton = investigationForm.querySelector('button[type="submit"]');

  const values = Object.fromEntries(
    new FormData(investigationForm).entries()
  );

  values.transactionId = Number(values.transactionId);
  values.note = values.note.trim();

  if (!Number.isInteger(values.transactionId) ||
      values.transactionId <= 0 ||
      !values.note) {
    message.textContent = 'Please enter a valid transaction ID and note.';
    return;
  }

  submitButton.disabled = true;
  message.textContent = 'Saving investigation...';

  try {
    await request('/investigations', {
      method: 'POST',
      body: JSON.stringify(values)
    });

    message.textContent = 'Investigation created successfully!';

    investigationForm.reset();

    await refresh();

    setTimeout(() => {
      investigationFormPanel.classList.add('hidden');
      message.textContent = '';
    }, 1200);

  } catch (error) {
    message.textContent = error.message;
  } finally {
    submitButton.disabled = false;
  }
});


async function refresh() {
  await Promise.all([
    loadSummary(),
    loadTransactions(),
    loadAlerts(),
    loadInvestigations(),
    loadAnalytics()
  ]);
}

// Transaction form controls
const formPanel = document.getElementById('transactionFormPanel');

document.getElementById('showFormBtn').addEventListener('click', () => {
  formPanel.classList.remove('hidden');
});

document.getElementById('closeFormBtn').addEventListener('click', () => {
  formPanel.classList.add('hidden');
});

document.getElementById('refreshBtn').addEventListener('click', refresh);

document.getElementById('refreshInvestigationsBtn').addEventListener('click', loadInvestigations);
document.getElementById('refreshInvestigationsBtn')
  .addEventListener('click', loadInvestigations);

document.getElementById('refreshAnalyticsBtn')
  .addEventListener('click', loadAnalytics);

// Investigation update button
document.getElementById('investigationsBody').addEventListener('click', event => {
  const button = event.target.closest('.update-investigation-btn');

  if (!button) return;

  const id = button.dataset.id;
  const select = document.querySelector(
    `.investigation-outcome[data-id="${id}"]`
  );

  updateInvestigation(id, select.value);
});

// Transaction submission
document.getElementById('transactionForm').addEventListener('submit', async event => {
  event.preventDefault();

  const form = event.currentTarget;
  const message = document.getElementById('formMessage');
  const submitButton = form.querySelector('button[type="submit"]');
  const values = Object.fromEntries(new FormData(form).entries());

  values.accountId = Number(values.accountId);
  values.amount = Number(values.amount);

  submitButton.disabled = true;
  message.textContent = 'Analysing transaction…';

  try {
    const result = await request('/transactions', {
      method: 'POST',
      body: JSON.stringify(values)
    });

    if (result.transactionStatus === 'ANALYSIS_FAILED') {
      message.textContent = `Saved as #${result.transactionId}, but analysis failed. Check Python service.`;
    } else {
      message.textContent = `Transaction #${result.transactionId}: ${result.riskLevel} risk (${result.riskScore}/100).`;
    }

    await refresh();
  } catch (error) {
    message.textContent = error.message;
  } finally {
    submitButton.disabled = false;
  }
});

refresh();
