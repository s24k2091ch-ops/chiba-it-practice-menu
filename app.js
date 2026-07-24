// グローバル状態
let appData = {
  goal: '',
  menus: []
};

// データ保存先：Vercelサーバーレス関数 (/api/data) 経由でGitHub Gistに安全に保存
const DB_URL = '/api/data';

// このブラウザでいいね！したメニューIDをlocalStorageで管理（トグル用）
let likedMenuIds = new Set(JSON.parse(localStorage.getItem('cit_liked_ids') || '[]'));

function saveLikedIds() {
  localStorage.setItem('cit_liked_ids', JSON.stringify([...likedMenuIds]));
}

// アプリ起動時の初期サンプルデータ
const DEFAULT_DATA = {
  goal: "全員自己ベスト更新！秋の対校戦で総合3位以内！",
  menus: [
    {
      id: "sample-1",
      category: "short",
      text: "坂ダッシュ 80m × 5本 (加速局面でのピッチと前傾姿勢の維持を意識する)",
      createdAt: "2026-07-15T04:30:00.000Z",
      likes: 0
    },
    {
      id: "sample-2",
      category: "short",
      text: "スタートダッシュ(SD) 30m × 3本 / 50m × 2本 (一次加速のパワー発揮)",
      createdAt: "2026-07-15T04:31:00.000Z",
      likes: 0
    },
    {
      id: "sample-3",
      category: "short",
      text: "テンポ走 150m × 3本 (8割程度の力でリラックスしたランニングフォームを意識)",
      createdAt: "2026-07-15T04:32:00.000Z",
      likes: 0
    },
    {
      id: "sample-4",
      category: "long",
      text: "1000m × 5本 インターバル走 (つなぎはジョグ200m 60秒、設定3分05秒)",
      createdAt: "2026-07-15T04:33:00.000Z",
      likes: 0
    },
    {
      id: "sample-5",
      category: "long",
      text: "12km ペース走 (各自の目標に応じた設定ペースの維持 3分45秒/km目安)",
      createdAt: "2026-07-15T04:34:00.000Z",
      likes: 0
    },
    {
      id: "sample-6",
      category: "long",
      text: "ビルドアップ走 8km (2kmごとにビルドアップ、ラスト1km is フリー)",
      createdAt: "2026-07-15T04:35:00.000Z",
      likes: 0
    },
    {
      id: "sample-7",
      category: "field",
      text: "バウンディング 50m × 5本 (空中姿勢のキープと接地時間の短縮)",
      createdAt: "2026-07-15T04:36:00.000Z",
      likes: 0
    },
    {
      id: "sample-8",
      category: "field",
      text: "ボックスジャンプ 5回 × 3セット (股関節の爆発的な伸展とプライオメトリクス意識)",
      createdAt: "2026-07-15T04:37:00.000Z",
      likes: 0
    },
    {
      id: "sample-9",
      category: "field",
      text: "専門技術練習 (幅跳び: アプローチ確認、投てき: 立ち投げ・ターン確認)",
      createdAt: "2026-07-15T04:38:00.000Z",
      likes: 0
    },
    {
      id: "sample-10",
      category: "all",
      text: "ウエイトトレーニング (スクワット、クリーンを中心に最大筋力向上 5回×4セット)",
      createdAt: "2026-07-15T04:39:00.000Z",
      likes: 0
    },
    {
      id: "sample-11",
      category: "all",
      text: "体幹トレーニング (プランク、サイドプランク、ダイアゴナル各1分 × 3セット)",
      createdAt: "2026-07-15T04:40:00.000Z",
      likes: 0
    },
    {
      id: "sample-12",
      category: "all",
      text: "メディシンボール投げ (フロント・バック・サイド各10回ずつ体幹連動)",
      createdAt: "2026-07-15T04:41:00.000Z",
      likes: 0
    }
  ]
};

// 陸上競技に特化した定義済みキーワード辞書
const ATHLETIC_KEYWORDS = [
  '坂ダッシュ', 'インターバル', 'ビルドアップ', 'レペティション', 'ウエイト', 'ウェイト',
  '体幹', 'バウンディング', 'テンポ走', 'テンポラン', 'ミニハードル', '懸垂', 'シャトルラン',
  'スクワット', 'スタートダッシュ', 'SD', 'ペース走', 'ジョグ', 'JOG', '補強', 'ストレッチ',
  'ドリル', 'ラダー', 'サーキット', 'マイル', '加速走', 'テンポ', 'ハードル', 'プライオメトリクス',
  '走り幅跳び', '走り高跳び', '三段跳び', '砲丸投げ', '円盤投げ', 'やり投げ', 'ハンマー投げ',
  '棒高跳び', 'リレー', 'バトンパス', 'マーク走', 'エンドレスリレー', '変化走', 'インターバル走'
];

// 除外する一般的な単語（ストップワード）
const STOP_WORDS = new Set([
  '練習', 'メニュー', 'やりたい', '提案', '希望', '予定', '内容', '時間', '回数', 'セット', 
  '本数', '目的', '意識', '今日', '明日', '今週', '目標', '達成', '部活', '陸上', '種目', 
  'アップ', 'ダウン', 'トレーニング', '確認', '実施', 'メイン', '競技', '千葉', '工大'
]);

let keywordChart = null;

// DOM 要素
const goalDisplay = document.getElementById('goal-display');
const goalInput = document.getElementById('goal-input');
const goalEditForm = document.getElementById('goal-edit-form');
const editGoalBtn = document.getElementById('edit-goal-btn');
const saveGoalBtn = document.getElementById('save-goal-btn');
const cancelGoalBtn = document.getElementById('cancel-goal-btn');

const menuPostForm = document.getElementById('menu-post-form');
const menuText = document.getElementById('menu-text');

const notesShort = document.getElementById('notes-short');
const notesLong = document.getElementById('notes-long');
const notesField = document.getElementById('notes-field');
const notesAll = document.getElementById('notes-all');

const countShort = document.getElementById('count-short');
const countLong = document.getElementById('count-long');
const countField = document.getElementById('count-field');
const countAll = document.getElementById('count-all');

const menuListBody = document.getElementById('menu-list-body');
const searchInput = document.getElementById('search-input');
const noMenuMessage = document.getElementById('no-menu-message');
const tabButtons = document.querySelectorAll('.tab-btn');
const pickupKeywordsContainer = document.getElementById('pickup-keywords');

let currentActiveTab = 'all-tabs';

// 初期化処理
document.addEventListener('DOMContentLoaded', () => {
  fetchData();
  setupEventListeners();
});

// イベントリスナー設定
function setupEventListeners() {
  // 目標編集
  editGoalBtn.addEventListener('click', () => {
    goalDisplay.classList.add('hidden');
    goalEditForm.classList.remove('hidden');
    goalInput.value = appData.goal;
    goalInput.focus();
  });

  cancelGoalBtn.addEventListener('click', () => {
    goalDisplay.classList.remove('hidden');
    goalEditForm.classList.add('hidden');
  });

  saveGoalBtn.addEventListener('click', saveGoal);

  // メニュー投稿
  menuPostForm.addEventListener('submit', postMenu);

  // 検索とフィルター
  searchInput.addEventListener('input', () => {
    renderMenuList();
  });

  tabButtons.forEach(btn => {
    btn.addEventListener('click', (e) => {
      tabButtons.forEach(b => b.classList.remove('active'));
      e.target.classList.add('active');
      currentActiveTab = e.target.getAttribute('data-tab');
      renderMenuList();
    });
  });
}

// クラウド（Vercelサーバーレス関数経由でGitHub Gist）に保存
async function saveToCloud() {
  const response = await fetch(DB_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(appData)
  });
  if (!response.ok) throw new Error('保存エラー');
}

// データの読み込み
async function fetchData() {
  try {
    const response = await fetch(DB_URL);
    if (!response.ok) {
      throw new Error('通信エラー');
    }
    const data = await response.json();
    
    // データ構造のチェックと取得
    if (!data || !data.menus) {
      // データが無い、あるいは壊れている場合はサンプルデータを保存
      appData = JSON.parse(JSON.stringify(DEFAULT_DATA));
      await saveToCloud();
    } else {
      appData = data;
    }
    
    updateGoalUI();
    renderBoard();
    renderMenuList();
    analyzeKeywords();
  } catch (error) {
    console.error('データの取得に失敗しました:', error);
    // エラー時のフォールバックとしてローカルのサンプルデータを読み込み
    appData = JSON.parse(JSON.stringify(DEFAULT_DATA));
    updateGoalUI();
    renderBoard();
    renderMenuList();
    analyzeKeywords();
  }
}

// 目標のUI更新
function updateGoalUI() {
  if (appData.goal && appData.goal.trim() !== '') {
    goalDisplay.textContent = appData.goal;
    goalDisplay.classList.remove('no-goal');
  } else {
    goalDisplay.textContent = '目標が設定されていません。右の編集ボタンから設定してください。';
    goalDisplay.classList.add('no-goal');
  }
  lucide.createIcons();
}

// 目標の保存
async function saveGoal() {
  const newGoal = goalInput.value.trim();
  const oldGoal = appData.goal;
  
  try {
    appData.goal = newGoal;
    await saveToCloud();
    
    updateGoalUI();
    goalDisplay.classList.remove('hidden');
    goalEditForm.classList.add('hidden');
  } catch (error) {
    appData.goal = oldGoal; // 元に戻す
    alert('目標の保存に失敗しました。ネットワーク状況を確認してください。');
  }
}

// メニューの投稿
async function postMenu(e) {
  e.preventDefault();
  const text = menuText.value.trim();
  const categoryElement = document.querySelector('input[name="category"]:checked');
  const category = categoryElement ? categoryElement.value : 'short';

  if (!text) return;

  const newMenu = {
    id: Date.now().toString() + Math.random().toString(36).substr(2, 5),
    category,
    text,
    createdAt: new Date().toISOString(),
    likes: 0
  };

  try {
    appData.menus.push(newMenu);
    await saveToCloud();
    
    // UIの更新
    menuText.value = '';
    renderBoard();
    renderMenuList();
    analyzeKeywords();
    
    const notesArea = document.getElementById(`notes-${category}`);
    if (notesArea) {
      notesArea.scrollTop = notesArea.scrollHeight;
    }
  } catch (error) {
    appData.menus.pop(); // 失敗したため元に戻す
    alert('練習メニューの投稿に失敗しました。');
  }
}

// いいね！（トグル式：1回で+1、もう1回で-1）
async function likeMenu(id) {
  const menu = appData.menus.find(m => m.id === id);
  if (!menu) return;

  const alreadyLiked = likedMenuIds.has(id);
  const oldLikes = menu.likes || 0;

  try {
    if (alreadyLiked) {
      // いいね取り消し
      menu.likes = Math.max(0, oldLikes - 1);
      likedMenuIds.delete(id);
    } else {
      // いいね追加
      menu.likes = oldLikes + 1;
      likedMenuIds.add(id);
    }
    saveLikedIds();
    await saveToCloud();

    const isLiked = likedMenuIds.has(id);

    // 付箋のいいね！ボタンをその場で更新
    document.querySelectorAll(`.btn-like-note[data-id="${id}"]`).forEach(btn => {
      if (isLiked) btn.classList.add('liked'); else btn.classList.remove('liked');
      btn.querySelector('.like-count').textContent = menu.likes;
      if (isLiked) setTimeout(() => btn.classList.remove('liked'), 400);
    });
    // テーブルのいいね！ボタンをその場で更新
    document.querySelectorAll(`.btn-like-table[data-id="${id}"]`).forEach(btn => {
      if (isLiked) btn.classList.add('liked'); else btn.classList.remove('liked');
      btn.querySelector('.like-count').textContent = menu.likes;
      if (isLiked) setTimeout(() => btn.classList.remove('liked'), 400);
    });
  } catch (error) {
    // 失敗時は元に戻す
    menu.likes = oldLikes;
    if (alreadyLiked) likedMenuIds.add(id); else likedMenuIds.delete(id);
    saveLikedIds();
    alert('いいね！の保存に失敗しました。');
  }
}

// メニューの削除
async function deleteMenu(id) {
  if (!confirm('この練習メニューを削除してもよろしいですか？')) return;

  const originalMenus = [...appData.menus];
  
  try {
    appData.menus = appData.menus.filter(menu => menu.id !== id);
    await saveToCloud();
    
    renderBoard();
    renderMenuList();
    analyzeKeywords();
  } catch (error) {
    appData.menus = originalMenus; // 元に戻す
    alert('練習メニューの削除に失敗しました。');
  }
}

// ブレーンストーミングボードのレンダリング
function renderBoard() {
  notesShort.innerHTML = '';
  notesLong.innerHTML = '';
  notesField.innerHTML = '';
  notesAll.innerHTML = '';

  const categories = {
    short: { area: notesShort, count: countShort, list: [] },
    long: { area: notesLong, count: countLong, list: [] },
    field: { area: notesField, count: countField, list: [] },
    all: { area: notesAll, count: countAll, list: [] }
  };

  appData.menus.forEach(menu => {
    if (categories[menu.category]) {
      categories[menu.category].list.push(menu);
    }
  });

  Object.keys(categories).forEach(catKey => {
    const cat = categories[catKey];
    cat.count.textContent = cat.list.length;

    if (cat.list.length === 0) {
      cat.area.innerHTML = '<div class="no-data">メニューがありません。</div>';
      return;
    }

    cat.list.forEach(menu => {
      const note = document.createElement('div');
      note.className = 'sticky-note';
      
      const randomRotate = (Math.random() * 3 - 1.5).toFixed(1);
      note.style.transform = `rotate(${randomRotate}deg)`;

      const dateStr = new Date(menu.createdAt).toLocaleDateString('ja-JP', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });

      const likes = menu.likes || 0;
      const isLiked = likedMenuIds.has(menu.id);
      note.innerHTML = `
        <div class="sticky-note-content">${escapeHTML(menu.text)}</div>
        <div class="sticky-note-footer">
          <span>${dateStr}</span>
          <div class="sticky-note-actions">
            <button class="btn-like-note${isLiked ? ' liked' : ''}" data-id="${menu.id}" title="${isLiked ? 'いいね取り消し' : 'いいね！'}">
              ${isLiked ? '♥' : '♡'} <span class="like-count">${likes}</span>
            </button>
            <button class="btn-delete-note" data-id="${menu.id}">
              <i data-lucide="trash-2" style="width: 14px; height: 14px;"></i>
            </button>
          </div>
        </div>
      `;
      note.querySelector('.btn-like-note').addEventListener('click', (e) => {
        e.stopPropagation();
        likeMenu(menu.id);
      });

      note.querySelector('.btn-delete-note').addEventListener('click', (e) => {
        e.stopPropagation();
        deleteMenu(menu.id);
      });

      cat.area.appendChild(note);
    });
  });

  lucide.createIcons();
}

// 提案メニュー一覧テーブルのレンダリング
function renderMenuList() {
  menuListBody.innerHTML = '';
  const query = searchInput.value.toLowerCase().trim();

  let filtered = appData.menus;

  if (currentActiveTab !== 'all-tabs') {
    filtered = filtered.filter(menu => menu.category === currentActiveTab);
  }

  if (query !== '') {
    filtered = filtered.filter(menu => menu.text.toLowerCase().includes(query));
  }

  if (filtered.length === 0) {
    noMenuMessage.classList.remove('hidden');
    return;
  }
  noMenuMessage.classList.add('hidden');

  const sorted = [...filtered].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  const categoryNames = {
    short: '短距離',
    long: '長距離',
    field: 'フィールド',
    all: '全体/補強'
  };

  sorted.forEach(menu => {
    const tr = document.createElement('tr');
    
    const dateStr = new Date(menu.createdAt).toLocaleDateString('ja-JP', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });

    const likes = menu.likes || 0;
    const isLiked = likedMenuIds.has(menu.id);
    tr.innerHTML = `
      <td>
        <span class="tag-badge cat-${menu.category}">${categoryNames[menu.category]}</span>
      </td>
      <td style="white-space: pre-wrap; word-break: break-all;">${escapeHTML(menu.text)}</td>
      <td style="font-size: 0.85rem; color: var(--text-secondary);">${dateStr}</td>
      <td class="text-center">
        <div style="display:flex; align-items:center; gap:6px; justify-content:center;">
          <button class="btn-like-table${isLiked ? ' liked' : ''}" data-id="${menu.id}" title="${isLiked ? 'いいね取り消し' : 'いいね！'}">
            ${isLiked ? '♥' : '♡'} <span class="like-count">${likes}</span>
          </button>
          <button class="btn-icon" data-id="${menu.id}" title="削除">
            <i data-lucide="trash-2" style="width: 16px; height: 16px; color: var(--accent-pink);"></i>
          </button>
        </div>
      </td>
    `;

    tr.querySelector('.btn-like-table').addEventListener('click', () => {
      likeMenu(menu.id);
    });
    tr.querySelector('.btn-icon').addEventListener('click', () => {
      deleteMenu(menu.id);
    });

    menuListBody.appendChild(tr);
  });

  lucide.createIcons();
}

// キーワード抽出 & グラフ表示
function analyzeKeywords() {
  const keywordCounts = {};

  appData.menus.forEach(menu => {
    const text = menu.text;

    ATHLETIC_KEYWORDS.forEach(kw => {
      const regex = new RegExp(kw, 'gi');
      const matches = text.match(regex);
      if (matches) {
        keywordCounts[kw] = (keywordCounts[kw] || 0) + matches.length;
      }
    });

    const katakanaRegex = /[ァ-ヴー]{2,}/g;
    let match;
    while ((match = katakanaRegex.exec(text)) !== null) {
      const word = match[0];
      if (!ATHLETIC_KEYWORDS.includes(word) && !STOP_WORDS.has(word)) {
        keywordCounts[word] = (keywordCounts[word] || 0) + 1;
      }
    }

    const kanjiRegex = /[一-龠]{2,5}/g;
    while ((match = kanjiRegex.exec(text)) !== null) {
      const word = match[0];
      if (!ATHLETIC_KEYWORDS.includes(word) && !STOP_WORDS.has(word)) {
        keywordCounts[word] = (keywordCounts[word] || 0) + 1;
      }
    }
  });

  const sortedKeywords = Object.entries(keywordCounts)
    .map(([word, count]) => ({ word, count }))
    .sort((a, b) => b.count - a.count)
    .filter(item => item.count > 0)
    .slice(0, 7);

  pickupKeywordsContainer.innerHTML = '';
  if (sortedKeywords.length === 0) {
    pickupKeywordsContainer.innerHTML = '<span class="no-data">データが集まると、ここに注目単語が表示されます。</span>';
  } else {
    sortedKeywords.forEach(item => {
      const tag = document.createElement('span');
      tag.className = 'keyword-tag';
      tag.innerHTML = `${escapeHTML(item.word)} <span class="tag-count">${item.count}</span>`;
      pickupKeywordsContainer.appendChild(tag);
    });
  }

  renderChart(sortedKeywords);
}

// Chart.jsによる棒グラフ描画
function renderChart(data) {
  const canvas = document.getElementById('keyword-chart');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  const labels = data.map(item => item.word);
  const counts = data.map(item => item.count);

  if (keywordChart) {
    keywordChart.destroy();
  }

  if (data.length === 0) {
    keywordChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: ['データなし'],
        datasets: [{
          data: [0],
          backgroundColor: 'rgba(255, 255, 255, 0.05)'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: { x: { display: false }, y: { display: false } }
      }
    });
    return;
  }

  const gradient = ctx.createLinearGradient(0, 0, 400, 0);
  gradient.addColorStop(0, '#3b82f6');
  gradient.addColorStop(1, '#8b5cf6');

  keywordChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: labels,
      datasets: [{
        label: 'リクエスト数',
        data: counts,
        backgroundColor: gradient,
        borderRadius: 6,
        borderWidth: 0,
        barThickness: 16
      }]
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#1f2937',
          titleFont: { family: 'Outfit, M PLUS 1', size: 13 },
          bodyFont: { family: 'Outfit, M PLUS 1', size: 12 },
          padding: 10,
          cornerRadius: 8
        }
      },
      scales: {
        x: {
          grid: {
            color: 'rgba(255, 255, 255, 0.05)',
            drawBorder: false
          },
          ticks: {
            color: '#9ca3af',
            font: { family: 'Outfit' },
            stepSize: 1,
            precision: 0
          }
        },
        y: {
          grid: { display: false },
          ticks: {
            color: '#f3f4f6',
            font: { family: 'Outfit, M PLUS 1', weight: 'bold', size: 12 }
          }
        }
      }
    }
  });
}

// 簡易HTMLエスケープ
function escapeHTML(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
