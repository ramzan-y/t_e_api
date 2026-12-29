// api/lookup/truecaller.js — Vercel Serverless Function
// /api/lookup/truecaller?number=923097508053
// number = digits only, country code included

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'GET') {
    return res.status(405).json({ ok: false, error: 'GET only' });
  }

  let { number } = req.query;

  if (!number) {
    return res.status(400).json({ ok: false, error: 'number required' });
  }

  const cleanDigits = number.replace(/^\+/, '').replace(/[^0-9]/g, '');
  if (!cleanDigits) {
    return res.status(400).json({ ok: false, error: 'invalid number' });
  }

  // country code detect
  const countryMap = {
    '92': { dial: '+92', code: 'PK' },
    '91': { dial: '+91', code: 'IN' },
    '966': { dial: '+966', code: 'SA' },
    '44': { dial: '+44', code: 'GB' },
    '1': { dial: '+1', code: 'US' },
    '971': { dial: '+971', code: 'AE' },
    '880': { dial: '+880', code: 'BD' },
    '60': { dial: '+60', code: 'MY' },
    '62': { dial: '+62', code: 'ID' }
  };

  let detectedDial = '+92';
  let detectedCode = 'PK';
  for (const prefix of ['966', '971', '880', '92', '91', '44', '60', '62', '1']) {
    if (cleanDigits.startsWith(prefix)) {
      detectedDial = countryMap[prefix].dial;
      detectedCode = countryMap[prefix].code;
      break;
    }
  }

  const fullNumber = `+${cleanDigits}`;
  const workerBase = 'https://callerid-relay.everse.workers.dev';

  const url = `${workerBase}/lookup/truecaller?number=${encodeURIComponent(fullNumber)}&dialCode=${encodeURIComponent(detectedDial)}&countryCode=${detectedCode}&type=2`;

  try {
    const r = await fetch(url);
    const data = await r.json().catch(() => ({}));

    return res.status(200).json({
      ok: true,
      number: fullNumber,
      route: 'truecaller',
      name: data?.names?.[0] || 'Unknown',
      spam: data?.spam_text || 'Unknown',
      carrier: data?.entries?.[0]?.carrier || null,
      developedBy: 'Ramzan Ahsan',
      whatsapp: 'https://chat.whatsapp.com/BHX5wzdNBIs78i2HBPyJdh?s=cl&p=a&iam=2'
    });
  } catch (err) {
    return res.status(500).json({ ok: false, error: 'lookup failed' });
  }
}
