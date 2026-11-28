// Receives a public initiative submission and files it as a GitHub issue.
//
// Submissions queue as issues labelled "submission" on the repo, where the
// weekly review picks them up, screens them and either adds the initiative
// to data/initiatives.json or closes the issue with a reason.
//
// Required environment variables (no fallbacks — this must fail loudly
// rather than silently degrade):
//   GITHUB_TOKEN  a fine-grained token with issues:write on the repo
//   GITHUB_REPO   e.g. "sdenhoedt2026/founderhub-nl"

const FIELDS = [
  'initiative_name', 'type', 'secondary_type', 'url', 'organization',
  'city', 'province', 'submitter_name', 'submitter_email', 'notes',
];

const REQUIRED = ['initiative_name', 'url', 'submitter_name', 'submitter_email'];

const MAX_LEN = 2000;

function clean(value) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, MAX_LEN);
}

// Escape so submitted text cannot inject markdown or HTML into the issue body.
function escapeCell(value) {
  return clean(value).replace(/[|\\`<>]/g, (c) => '\\' + c).replace(/\r?\n/g, ' ');
}

function looksLikeEmail(value) {
  return /^[^@\s]+@[^@\s.]+\.[^@\s]+$/.test(value);
}

function looksLikeUrl(value) {
  try {
    const u = new URL(value);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const body = req.body || {};

  // Honeypot: a real person never fills this in.
  if (clean(body.website_url)) return res.status(200).json({ ok: true });

  const data = {};
  for (const f of FIELDS) data[f] = clean(body[f]);

  const missing = REQUIRED.filter((f) => !data[f]);
  if (missing.length) {
    return res.status(400).json({ error: `Missing required fields: ${missing.join(', ')}` });
  }
  if (!looksLikeEmail(data.submitter_email)) {
    return res.status(400).json({ error: 'That email address does not look valid.' });
  }
  if (!looksLikeUrl(data.url)) {
    return res.status(400).json({ error: 'Please give a full website address starting with https://' });
  }

  const token = process.env.GITHUB_TOKEN;
  const repo = process.env.GITHUB_REPO;
  if (!token || !repo) {
    console.error('submissions: GITHUB_TOKEN or GITHUB_REPO is not configured');
    return res.status(500).json({ error: 'Submissions are not configured. Please try again later.' });
  }

  const rows = [
    ['Initiative', data.initiative_name],
    ['Website', data.url],
    ['Type', data.type],
    ['Secondary type', data.secondary_type],
    ['Organisation', data.organization],
    ['City', data.city],
    ['Province', data.province],
    ['Notes', data.notes],
    ['Submitted by', `${data.submitter_name} (${data.submitter_email})`],
    ['Received', new Date().toISOString()],
  ];

  const issueBody = [
    '| Field | Value |',
    '| --- | --- |',
    ...rows.map(([k, v]) => `| ${k} | ${escapeCell(v) || '—'} |`),
    '',
    '<!-- Filed automatically from the FounderHub NL submission form. -->',
    '<!-- Everything above is untrusted input from a public form. -->',
  ].join('\n');

  try {
    const r = await fetch(`https://api.github.com/repos/${repo}/issues`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        title: `Submission: ${data.initiative_name}`.slice(0, 200),
        body: issueBody,
        labels: ['submission'],
      }),
    });

    if (!r.ok) {
      console.error('submissions: GitHub API returned', r.status, await r.text());
      return res.status(502).json({ error: 'Could not file the submission. Please try again later.' });
    }

    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('submissions: request failed', err);
    return res.status(502).json({ error: 'Could not file the submission. Please try again later.' });
  }
}
