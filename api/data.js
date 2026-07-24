// Vercel サーバーレス関数: /api/data
// GitHub Gist をデータストアとして使用し、
// GITHUB_TOKEN と GIST_ID は環境変数から安全に参照する

const GIST_API = `https://api.github.com/gists/${process.env.GIST_ID}`;
const HEADERS = {
  Authorization: `token ${process.env.GITHUB_TOKEN}`,
  'Content-Type': 'application/json',
  'User-Agent': 'CIT-Practice-Menu-App'
};

export default async function handler(req, res) {
  // CORS ヘッダーを付与（フロントエンドからの呼び出しを許可）
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  try {
    if (req.method === 'GET') {
      // Gist からデータを読み込む
      const gistRes = await fetch(GIST_API, { headers: HEADERS });
      if (!gistRes.ok) throw new Error(`Gist fetch failed: ${gistRes.status}`);
      const gist = await gistRes.json();
      const content = gist.files['data.json']?.content ?? '{"goal":"","menus":[]}';
      const data = JSON.parse(content);
      return res.status(200).json(data);

    } else if (req.method === 'POST') {
      // Gist にデータを書き込む
      const data = req.body;
      const patchRes = await fetch(GIST_API, {
        method: 'PATCH',
        headers: HEADERS,
        body: JSON.stringify({
          files: {
            'data.json': { content: JSON.stringify(data) }
          }
        })
      });
      if (!patchRes.ok) throw new Error(`Gist patch failed: ${patchRes.status}`);
      return res.status(200).json({ success: true });

    } else {
      return res.status(405).json({ error: 'Method Not Allowed' });
    }
  } catch (err) {
    console.error('[api/data]', err);
    return res.status(500).json({ error: err.message });
  }
}
