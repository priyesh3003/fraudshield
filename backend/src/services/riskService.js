async function analyseTransaction(features) {
  const baseUrl = process.env.PYTHON_ENGINE_URL || 'http://127.0.0.1:8000';
  const response = await fetch(`${baseUrl}/analyse`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(features),
    signal: AbortSignal.timeout(5000)
  });

  if (!response.ok) {
    throw new Error(`Risk engine returned HTTP ${response.status}`);
  }
  return response.json();
}

module.exports = { analyseTransaction };
