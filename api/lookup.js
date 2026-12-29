// api/lookup.js — Vercel Serverless Function
// /api/lookup?mode=callerid&number=923097508053
// /api/lookup?mode=search&number=923097508053

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'GET') {
    return res.status(405).json({ ok: false, error: 'GET only' });
  }

  let { number, mode = 'callerid' } = req.query;

  if (!number) {
    return res.status(400).json({ ok: false, error: 'number required' });
  }

  const cleanDigits = number.replace(/^\+/, '').replace(/[^0-9]/g, '');
  if (!cleanDigits) {
    return res.status(400).json({ ok: false, error: 'invalid number' });
  }

  const countryMap = {
    '92': '+92', '91': '+91', '966': '+966', '44': '+44',
    '1': '+1', '971': '+971', '880': '+880', '60': '+60', '62': '+62'
  };

  let detectedDial = '+92';
  for (const prefix of ['966', '971', '880', '92', '91', '44', '60', '62', '1']) {
    if (cleanDigits.startsWith(prefix)) {
      detectedDial = countryMap[prefix];
      break;
    }
  }

  const fullNumber = `+${cleanDigits}`;
  const workerBase = 'https://callerid-relay.everse.workers.dev';

  let url = '';
  let route = '';

  if (mode === 'search') {
    url = `${workerBase}/lookup/eyecon?number=${encodeURIComponent(fullNumber)}&dialCode=${encodeURIComponent(detectedDial)}&mode=search`;
    route = 'eyecon-search';
  } else {
    url = `${workerBase}/lookup/eyecon?number=${encodeURIComponent(fullNumber)}&dialCode=${encodeURIComponent(detectedDial)}&mode=callerid`;
    route = 'eyecon-callerid';
  }

  try {
    const r = await fetch(url);
    const data = await r.json().catch(() => ({}));

    const base = {
      ok: true,
      developedBy: 'Ramzan Ahsan',
      whatsapp: 'https://chat.whatsapp.com/BHX5wzdNBIs78i2HBPyJdh?s=cl&p=a&iam=2',
      number: fullNumber,
      route
    };

    if (mode === 'search') {
      return res.status(200).json({
        ...base,
        names: data?.names || []
      });
    }

    return res.status(200).json({
      ...base,
      name: data?.names?.[0] || 'Unknown'
    });
  } catch (err) {
    return res.status(500).json({ ok: false, error: 'lookup failed' });
  }
}
