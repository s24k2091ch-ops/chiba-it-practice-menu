const express = require('express');
const fs = require('fs').promises;
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'data.json');

app.use(express.json());
app.use(express.static(__dirname));

// データの読み込みヘルパー
async function readData() {
  try {
    const data = await fs.readFile(DATA_FILE, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    // ファイルが存在しない、または破損している場合はデフォルト構造を返す
    const defaultData = { goal: '', menus: [] };
    await writeData(defaultData);
    return defaultData;
  }
}

// データの書き込みヘルパー
async function writeData(data) {
  await fs.writeFile(DATA_FILE, JSON.stringify(data, null, 2), 'utf8');
}

// API: 全データ取得
app.get('/api/data', async (req, res) => {
  try {
    const data = await readData();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: 'データの読み込みに失敗しました。' });
  }
});

// API: 目標の更新
app.post('/api/goal', async (req, res) => {
  try {
    const { goal } = req.body;
    const data = await readData();
    data.goal = goal || '';
    await writeData(data);
    res.json({ success: true, goal: data.goal });
  } catch (error) {
    res.status(500).json({ error: '目標の更新に失敗しました。' });
  }
});

// API: メニューの追加
app.post('/api/menu', async (req, res) => {
  try {
    const { category, text } = req.body;
    if (!category || !text) {
      return res.status(400).json({ error: 'カテゴリーとテキストは必須です。' });
    }

    const data = await readData();
    const newMenu = {
      id: Date.now().toString() + Math.random().toString(36).substr(2, 5),
      category, // 'short' | 'long' | 'field' | 'all'
      text,
      createdAt: new Date().toISOString()
    };

    data.menus.push(newMenu);
    await writeData(data);
    res.status(201).json(newMenu);
  } catch (error) {
    res.status(500).json({ error: 'メニューの追加に失敗しました。' });
  }
});

// API: メニューの削除
app.delete('/api/menu/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const data = await readData();
    const originalLength = data.menus.length;
    data.menus = data.menus.filter(menu => menu.id !== id);

    if (data.menus.length === originalLength) {
      return res.status(404).json({ error: '指定されたメニューが見つかりません。' });
    }

    await writeData(data);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'メニューの削除に失敗しました。' });
  }
});

// サーバー起動
app.listen(PORT, '0.0.0.0', () => {
  console.log(`==================================================`);
  console.log(` 千葉工大陸上部 練習メニュー共有アプリが起動しました`);
  console.log(` --------------------------------------------------`);
  console.log(` ローカルアクセス: http://localhost:${PORT}`);
  console.log(` 共同共有アクセス: http://[PCのIPアドレス]:${PORT}`);
  console.log(`==================================================`);
});
