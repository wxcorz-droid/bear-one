/* ============================================================
 * 点歌台 · app.js
 * 单页轻应用，数据全部保存在本机 localStorage
 * 歌曲字段与 data/songs.js 完全一致：
 *   id / title / artist / version / lang / speed / key / bpm / note
 * ============================================================ */
(function () {
  'use strict';

  /* ==========================================================
   * 1. 常量与内置歌单
   * ========================================================== */

  var DEFAULT_SONGS = [
    // ===== 慢速：40-76 BPM =====
    { id: 1,  title: '单车',         artist: '陈奕迅', version: '原版',       lang: '粤语', speed: '慢速', key: 'G',   bpm: 65 },
    { id: 2,  title: '富士山下',     artist: '陈奕迅', version: '原版',       lang: '粤语', speed: '慢速', key: 'F',   bpm: 51 },
    { id: 3,  title: '你瞒我瞒',     artist: '陈柏宇', version: '原版',       lang: '粤语', speed: '慢速', key: 'A♭',  bpm: 75 },
    { id: 4,  title: '明年今日',     artist: '陈奕迅', version: '原版',       lang: '粤语', speed: '慢速', key: 'G',   bpm: 62 },
    { id: 5,  title: '嘉宾',         artist: '张远',   version: '原版',       lang: '国语', speed: '慢速', key: 'A',   bpm: 75 },
    { id: 6,  title: '去北极忘记你', artist: '大大狗', version: '原版',       lang: '国语', speed: '慢速', key: 'G',   bpm: 63 },
    { id: 7,  title: '只是太爱你',   artist: '张敬轩', version: '原版',       lang: '国语', speed: '慢速', key: 'B♭',  bpm: 65 },

    // ===== 中速：77-120 BPM =====
    { id: 8,  title: '月半小夜曲',   artist: '李克勤', version: '原版',       lang: '粤语', speed: '中速', key: 'B♭',  bpm: 80 },
    { id: 9,  title: '雨爱',         artist: '杨丞琳', version: '原版',       lang: '国语', speed: '中速', key: 'A',   bpm: 80 },
    { id: 10, title: '看着我的眼睛说', artist: '张远', version: '原版',       lang: '国语', speed: '中速', key: 'B♭',  bpm: 77 },

    // ===== 快速：121-200 BPM =====
    { id: 11, title: '友情岁月',     artist: '郑伊健', version: '原版',       lang: '粤语', speed: '快速', key: 'D',   bpm: 130 },
    { id: 12, title: '稻香',         artist: '周杰伦', version: '摇滚版',     lang: '国语', speed: '快速', key: 'A',   bpm: 160 },
    { id: 13, title: '处处吻',       artist: '杨千嬅', version: '二手和弦版', lang: '粤语', speed: '快速', key: 'B',   bpm: 140, note: '待现场确认；熟练度待确认' },
    { id: 14, title: '爱情陷阱',     artist: '谭咏麟', version: 'Remix版',    lang: '粤语', speed: '快速', key: 'E',   bpm: 158, note: '待现场确认；熟练度待确认' }
  ];

  var KEYS = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
  var SPEEDS = ['慢速', '中速', '快速', '待定'];
  var LANGS = ['粤语', '国语','英语','韩语','日语','待定'];
  var VERSIONS = ['原版', '摇滚版', '二手和弦版', 'Remix版'];

  var LS_SONGS = 'dt_songs_v1';
  var LS_RECS = 'dt_recs_v1';
  var LS_THEME = 'dt_theme_v1';
  var LS_SORT = 'dt_sort_v1';
  var LS_PREFS = 'dt_prefs_v1';
  var LS_INIT = 'dt_seeded_v1';

  /* ==========================================================
   * 2. 状态
   * ========================================================== */

  var songs = [];
  var recs = [];
  var sortMode = 'default';
  var filter = 'all';
  var query = '';
  var editingId = null;
  var sheetOpen = null;

  /* ==========================================================
   * 3. 工具函数
   * ========================================================== */

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

  function todayKey(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  function fmtDate(key) {
    var p = key.split('-');
    var d = new Date(+p[0], +p[1] - 1, +p[2]);
    var wd = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][d.getDay()];
    var today = todayKey();
    var yest = todayKey(new Date(Date.now() - 864e5));
    var label = (+p[1]) + '月' + (+p[2]) + '日 ' + wd;
    if (key === today) return '今天 · ' + label;
    if (key === yest) return '昨天 · ' + label;
    if (d.getFullYear() !== new Date().getFullYear()) return d.getFullYear() + '年' + label;
    return label;
  }
  function fmtTime(ts) {
    var d = new Date(ts);
    return pad(d.getHours()) + ':' + pad(d.getMinutes());
  }
  function relTime(ts) {
    var diff = Date.now() - ts;
    if (diff < 6e4) return '刚刚';
    if (diff < 36e5) return Math.floor(diff / 6e4) + ' 分钟前';
    if (diff < 864e5) return Math.floor(diff / 36e5) + ' 小时前';
    if (diff < 6048e5) return Math.floor(diff / 864e5) + ' 天前';
    var d = new Date(ts);
    return (d.getMonth() + 1) + '月' + d.getDate() + '日';
  }

  function toast(msg, type) {
    var el = $('toast');
    el.textContent = msg;
    el.className = 'toast on' + (type ? ' ' + type : '');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.className = 'toast' + (type ? ' ' + type : ''); }, 2000);
  }

  /* ---------- 存储 ---------- */
  function load(key, fallback) {
    try {
      var raw = localStorage.getItem('studio-v2:'+key);
      if (!raw) return fallback;
      var v = JSON.parse(raw);
      return v == null ? fallback : v;
    } catch (e) { return fallback; }
  }
  function save(key, val) {
    try { localStorage.setItem('studio-v2:'+key, JSON.stringify(val)); return true; }
    catch (e) { toast('存储空间不足，保存失败', 'err'); return false; }
  }

  /* ==========================================================
   * 4. 歌曲数据规范化（保证与 songs.js 格式一致）
   * ========================================================== */

  function normSong(raw, usedIds, forceNewId) {
    var s = {
      id: 0,
      title: String(raw.title == null ? '' : raw.title).trim(),
      artist: String(raw.artist == null ? '' : raw.artist).trim(),
      version: String(raw.version == null ? '原版' : raw.version).trim() || '原版',
      lang: String(raw.lang == null ? '国语' : raw.lang).trim() || '国语',
      speed: String(raw.speed == null ? '' : raw.speed).trim(),
      key: String(raw.key == null ? '' : raw.key).trim(),
      bpm: Number(raw.bpm) || 0
    };
    var note = String(raw.note == null ? '' : raw.note).trim();
    if (note) s.note = note;

    // bpm 缺失时按速度区间补一个中间值
    if (!s.bpm) s.bpm = s.speed === '慢速' ? 70 : s.speed === '快速' ? 140 : 90;
    // speed 缺失或不合法时按 bpm 反推
    if (!s.speed || SPEEDS.indexOf(s.speed) === -1) {
      s.speed = s.bpm <= 76 ? '慢速' : s.bpm <= 120 ? '中速' : '快速';
    }
    // id：优先沿用；冲突或强制新增时重新分配
    usedIds = usedIds || {};
    var id = forceNewId ? 0 : Number(raw.id);
    if (!id || usedIds[id]) id = maxIdOf(usedIds) + 1;
    usedIds[id] = true;
    s.id = id;
    return s;
  }

  function maxIdOf(map) {
    var max = 0;
    Object.keys(map).forEach(function (k) { max = Math.max(max, +k); });
    return max;
  }

  function nextId() {
    return songs.reduce(function (m, s) { return Math.max(m, s.id); }, 0) + 1;
  }

  /* ==========================================================
   * 5. 主题
   * ========================================================== */

  function applyTheme(t) {
    if (t === 'auto') {
      var dark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      t = dark ? 'dark' : 'light';
    }
    document.documentElement.setAttribute('data-theme', t);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', t === 'dark' ? '#101114' : '#f6f4fc');
  }

  function initTheme() {
    var prefs = load(LS_PREFS, {});
    var mode = prefs.themeMode || load(LS_THEME, 'dark');
    applyTheme(mode);

    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () {
      var p = load(LS_PREFS, {});
      if (p.themeMode === 'auto') applyTheme('auto');
    });
  }

  function toggleTheme() {
    var cur = document.documentElement.getAttribute('data-theme');
    var next = cur === 'dark' ? 'light' : 'dark';
    var prefs = load(LS_PREFS, {});
    prefs.themeMode = next;
    save(LS_PREFS, prefs);
    applyTheme(next);
    renderSettings();
    // 轻微触感反馈（iOS 支持时）
    if (navigator.vibrate) navigator.vibrate(8);
  }

  /* ==========================================================
   * 6. 渲染：歌单
   * ========================================================== */

  function filteredSongs() {
    var q = query.trim().toLowerCase();
    var out = songs.filter(function (s) {
      if (filter !== 'all' && s.speed !== filter) return false;
      if (!q) return true;
      var hay = (s.title + ' ' + s.artist + ' ' + s.key + ' ' + s.version + ' ' + s.lang + ' ' + s.speed +
        ' ' + s.bpm + ' ' + (s.note || '')).toLowerCase();
      return hay.indexOf(q) !== -1;
    });

    if (sortMode === 'title') {
      out.sort(function (a, b) { return a.title.localeCompare(b.title, 'zh-Hans-CN'); });
    } else if (sortMode === 'artist') {
      out.sort(function (a, b) {
        var c = a.artist.localeCompare(b.artist, 'zh-Hans-CN');
        return c || a.title.localeCompare(b.title, 'zh-Hans-CN');
      });
    } else if (sortMode === 'bpm') {
      out.sort(function (a, b) { return a.bpm - b.bpm; });
    } else if (sortMode === 'recent') {
      out.sort(function (a, b) { return (b.id || 0) - (a.id || 0); });
    }
    return out;
  }

  function renderChips() {
    var counts = { all: songs.length, 慢速: 0, 中速: 0, 快速: 0, 待定:0 };
    songs.forEach(function (s) { if (counts[s.speed] != null) counts[s.speed]++; });
    var html = ['all'].concat(SPEEDS).map(function (k) {
      var label = k === 'all' ? '全部' : k;
      var n = counts[k] || 0;
      return '<button class="chip' + (filter === k ? ' on' : '') + '" data-filter="' + k + '">' +
        esc(label) + '<span class="cnt">' + n + '</span></button>';
    }).join('');
    $('chips').innerHTML = html;
  }

  function renderStats() {
    var today = todayKey();
    var todayCount = recs.filter(function (r) {
      return todayKey(new Date(r.ts)) === today && r.status !== 'cancel';
    }).length;
    var sung = {};
    recs.forEach(function (r) { if (r.status === 'done') sung[r.songId] = 1; });

    $('stats').innerHTML =
      '<div class="stat"><div class="v">' + songs.length + '</div><div class="k">曲库</div></div>' +
      '<div class="stat"><div class="v">' + todayCount + '</div><div class="k">今日已点</div></div>' +
      '<div class="stat"><div class="v">' + Object.keys(sung).length + '</div><div class="k">已唱过</div></div>';
  }

  function renderSongs() {
    var list = filteredSongs();
    var box = $('songList');
    var pickedIds = {};
    recs.forEach(function (r) {
      if (r.status === 'pending') pickedIds[r.songId] = true;
    });

    if (!list.length) {
      if (!songs.length) {
        box.innerHTML = '<div class="empty"><div class="em">🎤</div><div class="t">曲库还是空的</div>' +
          '<div class="d">点右上角 ＋ 添加第一首歌<br>或在「设置 → 批量导入」里粘贴歌单</div>' +
          '<button class="btn ghost sm" id="btnRestoreDefault" style="max-width:190px;margin:16px auto 0">恢复内置歌单</button></div>';
      } else {
        box.innerHTML = '<div class="empty"><div class="em">🔍</div><div class="t">没有找到匹配的歌</div>' +
          '<div class="d">换个关键词，或切回「全部」分类看看</div></div>';
      }
      return;
    }

    var html = list.map(function (s, i) {
      var isPicked = !!pickedIds[s.id];
      var tags = '<span class="tag spd-' + esc(s.speed) + '">' + esc(s.speed) + '</span>' +
        '<span class="tag key">' + esc(s.key||'—') + ' 调</span>' +
        '<span class="tag bpm">' + (s.bpm||'—') + ' BPM</span>' +
        '<span class="tag">' + esc(s.lang) + '</span>' +
        (s.version !== '原版' ? '<span class="tag">' + esc(s.version) + '</span>' : '');
      return '' +
        '<div class="song" data-id="' + s.id + '" style="animation-delay:' + Math.min(i * 22, 260) + 'ms">' +
          '<div class="song-idx">' + (i + 1) + '</div>' +
          '<div class="song-main">' +
            '<div class="song-name"><span class="txt">' + esc(s.title) + '</span></div>' +
            '<div class="song-sub">' + tags + '</div>' +
            (s.note ? '<div class="song-note">⚠ ' + esc(s.note) + '</div>' : '') +
          '</div>' +
          '<button class="pick' + (isPicked ? ' done' : '') + '" data-pick="' + s.id + '" aria-label="点歌">' +
            (isPicked
              ? '<svg viewBox="0 0 24 24"><path d="M5 12.6l4.5 4.5L19 7.5"/></svg>'
              : '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>') +
          '</button>' +
        '</div>';
    }).join('');

    box.innerHTML = html;
  }

  function renderList(skipSub) {
    renderChips();
    renderStats();
    renderSongs();
    if (skipSub) return;
    var sub = $('pageSub');
    if (!songs.length) {
      sub.textContent = '点右上角 ＋ 添加歌曲';
    } else {
      var today = todayKey();
      var n = recs.filter(function (r) {
        return todayKey(new Date(r.ts)) === today && r.status !== 'cancel';
      }).length;
      sub.textContent = '共 ' + songs.length + ' 首 · ' + n + ' 首今天点过';
    }
  }

  /* ==========================================================
   * 7. 点歌
   * ========================================================== */

  function pickSong(song, btnEl) {
    // 同一首歌已有待唱记录 → 允许重复点（KTV 里很常见）
    var rec = {
      id: uid(),
      songId: song.id,
      title: song.title,
      artist: song.artist,
      key: song.key,
      bpm: song.bpm,
      speed: song.speed,
      ts: Date.now(),
      status: 'pending'
    };
    recs.unshift(rec);
    save(LS_RECS, recs);
    renderSongs();
    renderList();
    renderRecDot();
    showPop(song);
    if (btnEl) burst(btnEl);
    if (navigator.vibrate) navigator.vibrate([6, 24, 10]);
  }

  function showPop(song) {
    var pop = $('pop');
    $('popT').textContent = '已点 · ' + song.title;
    $('popS').innerHTML = esc(song.artist) + ' · ' + esc(song.key) + ' 调 · ' + song.bpm + ' BPM';
    pop.classList.add('on');
    clearTimeout(showPop._t);
    showPop._t = setTimeout(function () { pop.classList.remove('on'); }, 1150);
  }

  function burst(el) {
    var r = el.getBoundingClientRect();
    var cx = r.left + r.width / 2;
    var cy = r.top + r.height / 2;
    var colors = ['#b06bff', '#ff5c9d', '#4bdcff', '#ffc862', '#3ddc97'];
    for (var i = 0; i < 12; i++) {
      (function (i) {
        var d = document.createElement('div');
        d.className = 'spark';
        d.style.left = cx + 'px';
        d.style.top = cy + 'px';
        d.style.background = colors[i % colors.length];
        d.style.opacity = '1';
        document.body.appendChild(d);
        var ang = (Math.PI * 2 * i) / 12 + Math.random() * 0.4;
        var dist = 28 + Math.random() * 46;
        var dx = Math.cos(ang) * dist;
        var dy = Math.sin(ang) * dist;
        d.animate([
          { transform: 'translate(-50%,-50%) scale(1)', opacity: 1 },
          { transform: 'translate(calc(-50% + ' + dx + 'px), calc(-50% + ' + dy + 'px)) scale(0)', opacity: 0 }
        ], { duration: 520 + Math.random() * 240, easing: 'cubic-bezier(.2,.8,.4,1)' })
          .onfinish = function () { d.remove(); };
      })(i);
    }
  }

  function renderRecDot() {
    var n = recs.filter(function (r) { return r.status === 'pending'; }).length;
    var dot = $('recDot');
    if (n > 0) { dot.textContent = n > 99 ? '99+' : n; dot.classList.add('show'); }
    else dot.classList.remove('show');
  }

  /* ==========================================================
   * 8. 渲染：点歌记录
   * ========================================================== */

  function renderRecords() {
    var box = $('scrollRec');
    if (!recs.length) {
      box.innerHTML = '<div class="empty"><div class="em">🎵</div><div class="t">还没有点歌记录</div>' +
        '<div class="d">去「点歌」页选一首，记录会自动存下来<br>方便看今晚唱了几首、哪些还没唱</div></div>';
      return;
    }

    // 按天分组
    var groups = {};
    var order = [];
    recs.forEach(function (r) {
      var k = todayKey(new Date(r.ts));
      if (!groups[k]) { groups[k] = []; order.push(k); }
      groups[k].push(r);
    });

    // 统计
    var todayK = todayKey();
    var todayList = groups[todayK] || [];
    var doneToday = todayList.filter(function (r) { return r.status === 'done'; }).length;
    var totalDone = recs.filter(function (r) { return r.status === 'done'; }).length;

    var html = '<div class="rec-top">' +
      '<div><div class="big-n">' + todayList.length + '</div></div>' +
      '<div class="lab"><b>今晚点了 ' + todayList.length + ' 首</b>' +
      '已唱 ' + doneToday + ' 首 · 待唱 ' + (todayList.length - doneToday) + ' 首</div>' +
      '<div class="spacer"></div>' +
      '<div class="lab" style="text-align:right"><b>' + totalDone + '</b>累计唱完</div>' +
      '</div>';

    order.forEach(function (k) {
      var list = groups[k];
      var done = list.filter(function (r) { return r.status === 'done'; }).length;
      html += '<div class="sess">' +
        '<div class="sess-head">' +
          '<span class="sess-date">' + esc(fmtDate(k)) + '</span>' +
          '<span class="sess-meta">' + list.length + ' 首 · 唱完 ' + done + '</span>' +
          '<span class="sess-badge">' + (k === todayK ? '今晚' : relTime(list[0].ts)) + '</span>' +
        '</div>';

      list.forEach(function (r, i) {
        var isPending = r.status === 'pending';
        html += '<div class="rec' + (k === todayK ? ' big' : '') + '" style="animation-delay:' + Math.min(i * 18, 200) + 'ms">' +
          '<div class="rec-time">' + fmtTime(r.ts) + '</div>' +
          '<div class="rec-main">' +
            '<div class="rec-name">' + esc(r.title) + '</div>' +
            '<div class="rec-artist">' + esc(r.artist) + ' · ' + esc(r.key) + ' 调 · ' + r.bpm + '</div>' +
          '</div>' +
          '<div class="rec-acts">' +
            (isPending
              ? '<button class="mini-btn" data-rec-done="' + r.id + '" aria-label="标记已唱"><svg viewBox="0 0 24 24"><path d="M5 12.6l4.5 4.5L19 7.5"/></svg></button>' +
                '<button class="mini-btn" data-rec-cancel="' + r.id + '" aria-label="取消"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>'
              : '<button class="mini-btn" data-rec-del="' + r.id + '" aria-label="删除"><svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4.6h6V7M6.5 7l.8 12.2h9.4L17.5 7"/></svg></button>') +
          '</div>' +
          '<span class="st ' + (r.status === 'done' ? 'done' : r.status === 'cancel' ? 'cancel' : '') + '" ' +
            (isPending ? 'data-rec-done="' + r.id + '"' : '') + '>' +
            (r.status === 'done' ? '已唱' : r.status === 'cancel' ? '已取消' : '待唱') +
          '</span>' +
        '</div>';
      });
      html += '</div>';
    });

    box.innerHTML = html;
    renderRecDot();
  }

  /* ==========================================================
   * 9. 渲染：设置
   * ========================================================== */

  function renderSettings() {
    var prefs = load(LS_PREFS, {});
    var mode = prefs.themeMode || document.documentElement.getAttribute('data-theme');
    var box = $('scrollSet');

    box.innerHTML = '' +
      '<div class="set-group">' +
        '<div class="set-title">外观</div><studio-colors></studio-colors>' +
        '<div class="set-card">' +
          '<div class="set-row">' +
            '<div class="set-ico"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.2 5.2l1.4 1.4M17.4 17.4l1.4 1.4M18.8 5.2l-1.4 1.4M6.6 17.4l-1.4 1.4"/></svg></div>' +
            '<div class="set-main"><div class="set-name">主题</div><div class="set-desc">深色 / 浅色 / 跟随系统</div></div>' +
            '<div class="seg" id="segTheme">' +
              '<button data-mode="light"' + (mode === 'light' ? ' class="on"' : '') + '>浅色</button>' +
              '<button data-mode="dark"' + (mode === 'dark' ? ' class="on"' : '') + '>深色</button>' +
              '<button data-mode="auto"' + (mode === 'auto' ? ' class="on"' : '') + '>跟随</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +

      '<div class="set-group">' +
        '<div class="set-title">曲库</div>' +
        '<div class="set-card">' +
          '<div class="set-row" id="rowSort">' +
            '<div class="set-ico"><svg viewBox="0 0 24 24"><path d="M4 6.5h13M4 12h9M4 17.5h5"/><path d="M18.5 10.5v8M18.5 18.5l2.2-2.2M18.5 18.5l-2.2-2.2"/></svg></div>' +
            '<div class="set-main"><div class="set-name">默认排序</div><div class="set-desc" id="sortDesc">' + sortLabel(sortMode) + '</div></div>' +
            '<div class="set-act">切换</div>' +
          '</div>' +
          '<div class="set-row" id="rowAdd">' +
            '<div class="set-ico"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></div>' +
            '<div class="set-main"><div class="set-name">新增歌曲</div><div class="set-desc">按原曲库格式逐首添加</div></div>' +
            '<div class="set-act">添加</div>' +
          '</div>' +
          '<div class="set-row" id="rowBulk">' +
            '<div class="set-ico"><svg viewBox="0 0 24 24"><path d="M8 4h11l-2.4 8H8z"/><path d="M8 4L6.2 15.4a2.4 2.4 0 002.4 2.8h6.6"/><circle cx="7" cy="20" r="1.6"/></svg></div>' +
            '<div class="set-main"><div class="set-name">批量导入</div><div class="set-desc">粘贴 songs.js 格式的多行数据</div></div>' +
            '<div class="set-act">导入</div>' +
          '</div>' +
          '<div class="set-row" id="rowExportSongs">' +
            '<div class="set-ico"><svg viewBox="0 0 24 24"><path d="M12 3.5v11M12 14.5l-3.6-3.6M12 14.5l3.6-3.6"/><path d="M4.5 16.5v2.2a1.8 1.8 0 001.8 1.8h11.4a1.8 1.8 0 001.8-1.8v-2.2"/></svg></div>' +
            '<div class="set-main"><div class="set-name">导出 songs.js</div><div class="set-desc">生成可直接替换 data/songs.js 的文件</div></div>' +
            '<div class="set-act">导出</div>' +
          '</div>' +
        '</div>' +
      '</div>' +

      '<div class="set-group">' +
        '<div class="set-title">数据</div>' +
        '<div class="set-card">' +
          '<div class="set-row" id="rowBackup">' +
            '<div class="set-ico ok"><svg viewBox="0 0 24 24"><path d="M12 3.5v11M12 14.5l-3.6-3.6M12 14.5l3.6-3.6"/><path d="M4.5 16.5v2.2a1.8 1.8 0 001.8 1.8h11.4a1.8 1.8 0 001.8-1.8v-2.2"/></svg></div>' +
            '<div class="set-main"><div class="set-name">一键备份</div><div class="set-desc">导出全部曲库和点歌记录</div></div>' +
            '<div class="set-act">备份</div>' +
          '</div>' +
          '<div class="set-row" id="rowRestore">' +
            '<div class="set-ico ok"><svg viewBox="0 0 24 24"><path d="M12 20.5v-11M12 9.5L8.4 13.1M12 9.5l3.6 3.6"/><path d="M4.5 7.5V5.3a1.8 1.8 0 011.8-1.8h11.4a1.8 1.8 0 011.8 1.8v2.2"/></svg></div>' +
            '<div class="set-main"><div class="set-name">恢复导入</div><div class="set-desc">粘贴备份码或选择备份文件</div></div>' +
            '<div class="set-act">恢复</div>' +
          '</div>' +
          '<div class="set-row" id="rowClearRec">' +
            '<div class="set-ico dgr"><svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4.6h6V7M6.5 7l.8 12.2h9.4L17.5 7"/></svg></div>' +
            '<div class="set-main"><div class="set-name">清空点歌记录</div><div class="set-desc">曲库保留，只删历史记录</div></div>' +
            '<div class="set-act" style="color:var(--danger)">清空</div>' +
          '</div>' +
        '</div>' +
      '</div>' +

      '<div class="set-group">' +
        '<div class="set-title">使用说明</div>' +
        '<div class="set-card">' +
          '<div class="set-row"><div class="set-main">' +
            '<div class="set-name" style="font-size:13.5px">存到 iPhone 主屏幕</div>' +
            '<div class="set-desc" style="margin-top:5px;line-height:1.65">' +
              'Safari 打开本页 → 点底部「分享」按钮 → 选「添加到主屏幕」。<br>' +
              '之后从主屏幕图标打开就是全屏 App，断网也能用。' +
            '</div>' +
          '</div></div>' +
          '<div class="set-row"><div class="set-main">' +
            '<div class="set-name" style="font-size:13.5px">数据存在哪</div>' +
            '<div class="set-desc" style="margin-top:5px;line-height:1.65">' +
              '所有数据只存在这台手机的浏览器里，不上传任何服务器。<br>' +
              '换手机、清理 Safari 数据前，记得先做一次「一键备份」。' +
            '</div>' +
          '</div></div>' +
        '</div>' +
      '</div>' +

      '<div class="ver">点歌台 v1.0 · 曲库 ' + songs.length + ' 首 · 记录 ' + recs.length + ' 条</div>';
  }

  function sortLabel(m) {
    return { 'default': '原顺序（按数据编号）', 'title': '按歌名 A-Z', 'artist': '按歌手归类', 'bpm': '按 BPM 从慢到快', 'recent': '最近添加在前' }[m] || '原顺序';
  }

  /* ==========================================================
   * 10. 歌曲表单（新增 / 编辑）
   * ========================================================== */

  function openSongSheet(song) {
    editingId = song ? song.id : null;
    $('songSheetTitle').textContent = song ? '编辑歌曲' : '新增歌曲';
    var s = song || {
      title: '', artist: '', version: '原版', lang: '国语',
      speed: '', key: '', bpm: '', note: ''
    };
    var langOpts = LANGS.map(function (l) {
      return '<option value="' + l + '"' + (s.lang === l ? ' selected' : '') + '>' + l + '</option>';
    }).join('');
    var spdOpts = ['', ].concat(SPEEDS).map(function (v) {
      return '<option value="' + v + '"' + (s.speed === v ? ' selected' : '') + '>' + (v || '按 BPM 自动判断') + '</option>';
    }).join('');
    var keyOpts = ['' ].concat(KEYS).map(function (v) {
      return '<option value="' + v + '"' + (s.key === v ? ' selected' : '') + '>' + (v || '请选择') + '</option>';
    }).join('');

    $('songSheetBody').innerHTML = '' +
      '<div class="field"><label>歌名<span class="req">*</span></label>' +
        '<input class="inp" id="fTitle" value="' + esc(s.title) + '" placeholder="例如：富士山下" autocomplete="off"></div>' +
      '<div class="row2">' +
        '<div class="field"><label>原唱<span class="req">*</span></label>' +
          '<input class="inp" id="fArtist" value="' + esc(s.artist) + '" placeholder="例如：陈奕迅" autocomplete="off"></div>' +
        '<div class="field"><label>语言</label>' +
          '<select class="sel" id="fLang">' + langOpts + '</select></div>' +
      '</div>' +
      '<div class="field"><label>版本</label>' +
        '<input class="inp" id="fVersion" list="verList" value="' + esc(s.version) + '" placeholder="原版 / 摇滚版 / 二手和弦版 / Remix版">' +
        '<datalist id="verList">' + VERSIONS.map(function (v) { return '<option value="' + v + '">'; }).join('') + '</datalist></div>' +
      '<div class="row2">' +
        '<div class="field"><label>调号<span class="req">*</span></label>' +
          '<select class="sel" id="fKey">' + keyOpts + '</select></div>' +
        '<div class="field"><label>BPM<span class="req">*</span></label>' +
          '<input class="inp" id="fBpm" type="number" inputmode="numeric" min="30" max="260" value="' + esc(s.bpm) + '" placeholder="65"></div>' +
      '</div>' +
      '<div class="field"><label>速度</label>' +
        '<select class="sel" id="fSpeed">' + spdOpts + '</select>' +
        '<div class="hint">慢速 40-76 · 中速 77-120 · 快速 121-200</div></div>' +
      '<div class="field"><label>备注（选填）</label>' +
        '<textarea class="ta" id="fNote" placeholder="例如：待现场确认；熟练度待确认">' + esc(s.note || '') + '</textarea></div>' +
      (song ? '<div class="hint" style="margin-top:14px">删除后不会影响已有点歌记录（记录里保留了歌名快照）。</div>' : '');

    openSheet('sheetSong');
  }

  function saveSong() {
    var title = $('fTitle').value.trim();
    var artist = $('fArtist').value.trim();
    var key = $('fKey').value;
    var bpm = parseInt($('fBpm').value, 10);

    var firstBad = null;
    [['fTitle', !title], ['fArtist', !artist], ['fKey', !key], ['fBpm', !bpm || bpm < 30 || bpm > 260]].forEach(function (p) {
      var el = $(p[0]);
      el.classList.toggle('bad', p[1]);
      if (p[1] && !firstBad) firstBad = el;
    });
    if (firstBad) {
      firstBad.focus();
      toast('请补全歌名、原唱、调号和 BPM', 'err');
      return;
    }

    var speed = $('fSpeed').value;
    if (!speed) speed = bpm <= 76 ? '慢速' : bpm <= 120 ? '中速' : '快速';

    var payload = {
      title: title,
      artist: artist,
      version: $('fVersion').value.trim() || '原版',
      lang: $('fLang').value,
      speed: speed,
      key: key,
      bpm: bpm
    };
    var note = $('fNote').value.trim();
    if (note) payload.note = note;

    if (editingId) {
      var idx = songs.findIndex(function (x) { return x.id === editingId; });
      if (idx >= 0) {
        payload.id = editingId;
        songs[idx] = normSong(payload, {});
        toast('已保存修改', 'ok');
      }
    } else {
      payload.id = nextId();
      var s = normSong(payload, {});
      songs.push(s);
      toast('已添加《' + s.title + '》', 'ok');
    }

    save(LS_SONGS, songs);
    closeSheet();
    renderList();
    renderSettings();
  }

  /* ==========================================================
   * 11. 批量导入（songs.js 格式）
   * ========================================================== */

  function openBulk() {
    $('bulkBody').innerHTML = '' +
      '<div class="hint" style="margin:0 0 10px">把 songs.js 里的歌曲行粘贴进来，一行一首。格式和原文件完全一致：</div>' +
      '<textarea class="ta" id="bulkInput" style="min-height:150px;font-family:ui-monospace,Menlo,monospace;font-size:11.5px;line-height:1.6" ' +
      'placeholder="{ id: 15, title: \'某首歌\', artist: \'某人\', version: \'原版\', lang: \'国语\', speed: \'中速\', key: \'C\', bpm: 88 }"></textarea>' +
      '<div class="hint">· 多行、带不带 <b>{ }</b> 都可以，<b>//</b> 开头的注释行会自动跳过<br>' +
      '· <b>id</b> 可以不写，会自动接在现有最大编号后面<br>' +
      '· 缺 <b>speed</b> 时按 BPM 自动归类（≤76 慢 / ≤120 中 / 其他快）</div>';
    openSheet('sheetBulk');
  }

  function parseSongLines(text) {
    var out = [];
    var errors = [];
    text.split(/\r?\n/).forEach(function (line, i) {
      var raw = line.trim();
      if (!raw) return;
      if (/^\/\//.test(raw)) return;          // 注释
      if (/^module\.exports/.test(raw)) return;
      if (/^[\]\[]$/.test(raw)) return;        // 数组括号

      // 提取 { ... } 内容（允许行尾逗号）
      var m = raw.match(/\{([\s\S]*)\}/);
      var body = m ? m[1] : raw;

      var obj = {};
      // key: value  —— 支持 '单引号' "双引号" 和裸数字
      var re = /([a-zA-Z_][\w]*)\s*:\s*('([^']*)'|"([^"]*)"|([^,]+))/g;
      var mm, found = 0;
      while ((mm = re.exec(body))) {
        var k = mm[1];
        var v = mm[3] != null ? mm[3] : mm[4] != null ? mm[4] : mm[5];
        obj[k] = String(v).trim().replace(/,\s*$/, '');
        found++;
      }
      if (!found || !obj.title) {
        if (raw.length > 2) errors.push('第 ' + (i + 1) + ' 行格式无法识别');
        return;
      }
      out.push(obj);
    });
    return { songs: out, errors: errors };
  }

  function doBulkImport() {
    var text = $('bulkInput').value;
    if (!text.trim()) { toast('先粘贴歌曲数据', 'err'); return; }
    var res = parseSongLines(text);
    if (!res.songs.length) { toast('没有解析到有效歌曲，检查一下格式', 'err'); return; }

    var used = {};
    songs.forEach(function (x) { used[x.id] = true; });
    var added = 0;
    res.songs.forEach(function (r) {
      // 新导入的歌曲一律重新编号，避免和现有曲库撞号
      var s = normSong(r, used, true);
      songs.push(s);
      added++;
    });

    save(LS_SONGS, songs);
    closeSheet();
    renderList();
    renderSettings();
    toast('已导入 ' + added + ' 首' + (res.errors.length ? '，' + res.errors.length + ' 行跳过' : ''), 'ok');
  }

  /* ==========================================================
   * 12. 备份 / 恢复
   * ========================================================== */

  function buildBackup() {
    return {
      app: 'diantai',
      version: 1,
      exportedAt: new Date().toISOString(),
      songs: songs,
      records: recs,
      prefs: load(LS_PREFS, {})
    };
  }

  function encodeBackup(obj) {
    // 中文友好：先 encodeURIComponent 再 base64，避免乱码
    var json = JSON.stringify(obj);
    var uri = encodeURIComponent(json).replace(/%([0-9A-F]{2})/g, function (_, p) {
      return String.fromCharCode('0x' + p);
    });
    return btoa(uri);
  }
  function decodeBackup(str) {
    var s = str.replace(/\s+/g, '');
    var bin = atob(s);
    var uri = '';
    for (var i = 0; i < bin.length; i++) {
      uri += '%' + ('00' + bin.charCodeAt(i).toString(16)).slice(-2);
    }
    return JSON.parse(decodeURIComponent(uri));
  }

  function openBackup() {
    var bk = encodeBackup(buildBackup());
    $('backupBody').innerHTML = '' +
      '<div class="hint" style="margin:0 0 10px">这串备份码包含<b>全部曲库 + 全部点歌记录</b>。复制保存到备忘录 / 微信收藏，换手机时粘回来即可恢复。</div>' +
      '<textarea class="code-box" id="bkCode" readonly>' + esc(bk) + '</textarea>' +
      '<div class="hint">' + songs.length + ' 首歌曲 · ' + recs.length + ' 条记录 · ' + Math.ceil(bk.length / 1024) + ' KB</div>' +
      '<div style="display:flex;gap:9px;margin-top:14px">' +
        '<button class="btn primary sm" id="bkCopy">复制备份码</button>' +
        '<button class="btn ghost sm" id="bkFile">存为文件</button>' +
      '</div>' +
      '<div class="set-group" style="margin-top:22px">' +
        '<div class="set-title">从备份恢复</div>' +
        '<textarea class="code-box" id="rsCode" style="min-height:96px" placeholder="把备份码粘贴到这里"></textarea>' +
        '<div style="display:flex;gap:9px;margin-top:10px">' +
          '<button class="btn ghost sm" id="rsFile">选择文件</button>' +
          '<button class="btn primary sm" id="rsRun">开始恢复</button>' +
        '</div>' +
        '<div class="hint">恢复会<b>覆盖</b>当前曲库和记录。建议先做一次备份。</div>' +
      '</div>';
    openSheet('sheetBackup');
  }

  function copyText(t, okMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(t).then(function () { toast(okMsg, 'ok'); })
        .catch(function () { legacyCopy(t, okMsg); });
    } else legacyCopy(t, okMsg);
  }
  function legacyCopy(t, okMsg) {
    var ta = document.createElement('textarea');
    ta.value = t;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, 999999);
    try { document.execCommand('copy'); toast(okMsg, 'ok'); }
    catch (e) { toast('复制失败，请长按手动选择', 'err'); }
    ta.remove();
  }

  function downloadBackup() {
    var bk = encodeBackup(buildBackup());
    var blob = new Blob([bk], { type: 'text/plain;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = '点歌台备份-' + todayKey() + '.txt';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 800);
    toast('备份文件已生成', 'ok');
  }

  function runRestore(code) {
    if (!code || !code.trim()) { toast('先粘贴备份码', 'err'); return; }
    var data;
    try { data = decodeBackup(code); }
    catch (e) { toast('备份码无效或已损坏', 'err'); return; }
    if (!data || !Array.isArray(data.songs)) { toast('备份内容格式不对', 'err'); return; }

    var ok = confirm('恢复后当前的曲库和点歌记录会被覆盖，确定继续？\n\n备份包含：' +
      data.songs.length + ' 首歌曲、' + (data.records ? data.records.length : 0) + ' 条记录');
    if (!ok) return;

    var used = {};
    var newSongs = data.songs.map(function (r) { return normSong(r, used); });
    var newRecs = Array.isArray(data.records) ? data.records.filter(function (r) {
      return r && r.id && r.title;
    }) : [];

    songs = newSongs;
    recs = newRecs;
    save(LS_SONGS, songs);
    save(LS_RECS, recs);
    if (data.prefs) save(LS_PREFS, data.prefs);

    closeSheet();
    applyTheme((load(LS_PREFS, {}).themeMode) || 'dark');
    renderAll();
    toast('已恢复 ' + songs.length + ' 首 / ' + recs.length + ' 条记录', 'ok');
  }

  function pickBackupFile(cb) {
    var inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = 'text/plain,.txt,.json,application/json';
    inp.onchange = function () {
      var f = inp.files && inp.files[0];
      if (!f) return;
      var fr = new FileReader();
      fr.onload = function () { cb(String(fr.result || '')); };
      fr.readAsText(f);
    };
    inp.click();
  }

  /* ==========================================================
   * 13. 导出 songs.js
   * ========================================================== */

  function exportSongsJs() {
    var lines = [];
    lines.push('// data/songs.js —— 歌单数据（点歌台导出 ' + todayKey() + '）');
    lines.push('// 【如何修改歌单】打开本文件，按下面的格式增删歌曲即可：');
    lines.push('// {');
    lines.push("//   id: 序号（不要重复）,");
    lines.push("//   title: '歌名',");
    lines.push("//   artist: '原唱',");
    lines.push("//   version: '版本（如：原版 / 摇滚版 / 二手和弦版 / Remix版）',");
    lines.push("//   lang: '语言（粤语 / 国语）',");
    lines.push("//   speed: '速度（慢速 / 中速 / 快速）',");
    lines.push("//   key: '调号（只写字母，如 G / F / A♭）',");
    lines.push("//   bpm: 'BPM 数值（数字）',");
    lines.push("//   note: '备注（选填）'");
    lines.push('// }');
    lines.push('module.exports = [');

    SPEEDS.forEach(function (spd) {
      var group = songs.filter(function (s) { return s.speed === spd; })
        .sort(function (a, b) { return a.id - b.id; });
      if (!group.length) return;
      var range = spd === '慢速' ? '40-76' : spd === '中速' ? '77-120' : '121-200';
      lines.push('  // ===== ' + spd + '：' + range + ' BPM =====');
      group.forEach(function (s) {
        var parts = [
          'id: ' + s.id,
          "title: '" + s.title + "'",
          "artist: '" + s.artist + "'",
          "version: '" + s.version + "'",
          "lang: '" + s.lang + "'",
          "speed: '" + s.speed + "'",
          "key: '" + s.key + "'",
          'bpm: ' + s.bpm
        ];
        if (s.note) parts.push("note: '" + s.note + "'");
        lines.push('  { ' + parts.join(', ') + ' },');
      });
      lines.push('');
    });
    if (lines[lines.length - 1] === '') lines.pop();
    lines.push('];');

    var txt = lines.join('\n');
    var blob = new Blob([txt], { type: 'text/javascript;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'songs.js';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 800);
    toast('songs.js 已导出', 'ok');
  }

  /* ==========================================================
   * 14. 面板控制
   * ========================================================== */

  function openSheet(id) {
    closeSheet(true);
    sheetOpen = id;
    $('mask').classList.add('on');
    $(id).classList.add('on');
  }
  function closeSheet(silent) {
    if (sheetOpen && !silent) {
      var el = $(sheetOpen);
      el.classList.remove('on');
    } else if (sheetOpen) {
      $(sheetOpen).classList.remove('on');
    }
    if (!silent) {
      $('mask').classList.remove('on');
      sheetOpen = null;
    }
  }

  /* ==========================================================
   * 15. 页面切换
   * ========================================================== */

  function switchTab(name) {
    document.querySelectorAll('.tab').forEach(function (t) {
      t.classList.toggle('on', t.getAttribute('data-tab') === name);
    });
    $('pageList').classList.toggle('active', name === 'list');
    $('pageRec').classList.toggle('active', name === 'rec');
    $('pageSet').classList.toggle('active', name === 'set');

    var titles = { list: ['点歌台', ''], rec: ['点歌记录', '每场唱了什么都在这'], set: ['设置', '外观 · 曲库 · 数据'] };

    if (name === 'rec') renderRecords();
    if (name === 'set') renderSettings();
    if (name === 'list') {
      renderList(true);
      // 回到歌单时回到顶部，避免停在奇怪的位置
      $('scrollList').scrollTop = 0;
    }

    $('pageTitle').textContent = titles[name][0];
    if (name === 'list') {
      renderList();
    } else {
      $('pageSub').textContent = titles[name][1];
    }

    $('btnAdd').style.display = name === 'list' ? 'grid' : 'none';
  }

  /* ==========================================================
   * 16. 渲染总入口
   * ========================================================== */

  function renderAll() {
    renderList();
    renderRecords();
    renderSettings();
  }

  /* ==========================================================
   * 17. 事件绑定
   * ========================================================== */

  function bind() {
    // ---- 主题 ----
    $('btnTheme').addEventListener('click', toggleTheme);

    // ---- 新增 ----
    $('btnAdd').addEventListener('click', function () { openSongSheet(null); });

    // ---- 搜索 ----
    var q = $('q');
    q.addEventListener('input', function () {
      query = q.value;
      $('searchBox').classList.toggle('has-val', !!q.value);
      renderSongs();
    });
    q.addEventListener('keydown', function (e) { if (e.key === 'Enter') q.blur(); });
    $('btnClearSearch').addEventListener('click', function () {
      q.value = ''; query = ''; $('searchBox').classList.remove('has-val'); renderSongs(); q.focus();
    });

    // ---- 分类 chips ----
    $('chips').addEventListener('click', function (e) {
      var c = e.target.closest('.chip');
      if (!c) return;
      filter = c.getAttribute('data-filter');
      renderChips(); renderSongs();
    });

    // ---- 歌单点击 ----
    $('songList').addEventListener('click', function (e) {
      if (e.target.closest('#btnRestoreDefault')) {
        if (confirm('把内置的 14 首曲库加回来？\n（不会删除你已添加的歌）')) {
          var used = {};
          songs.forEach(function (s) { used[s.id] = true; });
          DEFAULT_SONGS.forEach(function (r) { songs.push(normSong(r, used, true)); });
          save(LS_SONGS, songs);
          save(LS_INIT, true);
          renderAll();
          toast('已恢复 ' + DEFAULT_SONGS.length + ' 首内置曲目', 'ok');
        }
        return;
      }
      var pickBtn = e.target.closest('[data-pick]');
      if (pickBtn) {
        var id = +pickBtn.getAttribute('data-pick');
        var song = songs.find(function (s) { return s.id === id; });
        if (song) pickSong(song, pickBtn);
        return;
      }
      var card = e.target.closest('.song');
      if (card) {
        var sid = +card.getAttribute('data-id');
        var s2 = songs.find(function (s) { return s.id === sid; });
        if (s2) openSongActions(s2);
      }
    });

    // ---- 记录页交互 ----
    $('scrollRec').addEventListener('click', function (e) {
      var t = e.target.closest('[data-rec-done],[data-rec-cancel],[data-rec-del]');
      if (!t) return;
      if (t.hasAttribute('data-rec-done')) {
        var id = t.getAttribute('data-rec-done');
        recs.forEach(function (r) { if (r.id === id) r.status = 'done'; });
        save(LS_RECS, recs);
        renderRecords(); renderList();
        toast('标记为已唱', 'ok');
      } else if (t.hasAttribute('data-rec-cancel')) {
        var id2 = t.getAttribute('data-rec-cancel');
        recs.forEach(function (r) { if (r.id === id2) r.status = 'cancel'; });
        save(LS_RECS, recs);
        renderRecords(); renderList();
      } else if (t.hasAttribute('data-rec-del')) {
        var id3 = t.getAttribute('data-rec-del');
        recs = recs.filter(function (r) { return r.id !== id3; });
        save(LS_RECS, recs);
        renderRecords(); renderList();
        toast('记录已删除');
      }
    });

    // ---- 设置页交互 ----
    $('scrollSet').addEventListener('click', function (e) {
      // 主题分段
      var seg = e.target.closest('#segTheme button');
      if (seg) {
        var mode = seg.getAttribute('data-mode');
        var prefs = load(LS_PREFS, {});
        prefs.themeMode = mode;
        save(LS_PREFS, prefs);
        applyTheme(mode);
        renderSettings();
        if (navigator.vibrate) navigator.vibrate(6);
        return;
      }
      if (e.target.closest('#rowSort')) {
        var modes = ['default', 'title', 'artist', 'bpm', 'recent'];
        sortMode = modes[(modes.indexOf(sortMode) + 1) % modes.length];
        save(LS_SORT, sortMode);
        renderSettings();
        renderSongs();
        toast(sortLabel(sortMode));
        return;
      }
      if (e.target.closest('#rowAdd')) { openSongSheet(null); return; }
      if (e.target.closest('#rowBulk')) { openBulk(); return; }
      if (e.target.closest('#rowExportSongs')) { exportSongsJs(); return; }
      if (e.target.closest('#rowBackup')) { openBackup(); return; }
      if (e.target.closest('#rowRestore')) { openBackup(); setTimeout(function () { var el = $('rsCode'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 320); return; }
      if (e.target.closest('#rowClearRec')) {
        if (!recs.length) { toast('暂时没有记录'); return; }
        if (confirm('确定清空全部 ' + recs.length + ' 条点歌记录？\n曲库不受影响。此操作不可撤销。')) {
          recs = [];
          save(LS_RECS, recs);
          renderAll();
          toast('记录已清空', 'ok');
        }
        return;
      }
    });

    // ---- 保存歌曲 ----
    $('btnSaveSong').addEventListener('click', saveSong);

    // ---- 批量导入 ----
    $('btnBulkImport').addEventListener('click', doBulkImport);

    // ---- 备份面板内部 ----
    $('backupBody').addEventListener('click', function (e) {
      if (e.target.id === 'bkCopy') {
        copyText($('bkCode').value, '备份码已复制');
      } else if (e.target.id === 'bkFile') {
        downloadBackup();
      } else if (e.target.id === 'rsRun') {
        runRestore($('rsCode').value);
      } else if (e.target.id === 'rsFile') {
        pickBackupFile(function (txt) { $('rsCode').value = txt.trim(); toast('文件已读取，点「开始恢复」继续', 'ok'); });
      }
    });

    // ---- 遮罩 / 关闭 ----
    $('mask').addEventListener('click', function () { closeSheet(); });
    document.addEventListener('click', function (e) {
      if (e.target.closest('[data-close]')) closeSheet();
    });

    // ---- 底部标签 ----
    document.querySelectorAll('.tab').forEach(function (t) {
      t.addEventListener('click', function () { switchTab(t.getAttribute('data-tab')); });
    });

    // ---- 下滑关闭面板 ----
    ['sheetSong', 'sheetBackup', 'sheetBulk'].forEach(function (id) {
      var el = $(id);
      var startY = 0, dragging = false, dy = 0;
      el.addEventListener('touchstart', function (e) {
        if (el.querySelector('.sheet-body').scrollTop > 0) return;
        startY = e.touches[0].clientY; dragging = true; dy = 0;
        el.style.transition = 'none';
      }, { passive: true });
      el.addEventListener('touchmove', function (e) {
        if (!dragging) return;
        dy = e.touches[0].clientY - startY;
        if (dy > 0) el.style.transform = 'translateY(' + dy + 'px)';
      }, { passive: true });
      el.addEventListener('touchend', function () {
        if (!dragging) return;
        dragging = false;
        el.style.transition = '';
        if (dy > 90) { closeSheet(); el.style.transform = ''; }
        else el.style.transform = '';
      });
    });

    // ---- ESC ----
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeSheet();
    });
  }

  /* ---- 长按/点击歌曲 → 操作菜单 ---- */
  function openSongActions(song) {
    var act = confirm('《' + song.title + '》' + song.artist + '\n' +
      song.lang + ' · ' + song.version + ' · ' + song.key + ' 调 · ' + song.bpm + ' BPM' +
      (song.note ? '\n备注：' + song.note : '') +
      '\n\n点「确定」编辑这首歌\n点「取消」后可选择是否删除');
    if (act) { openSongSheet(song); return; }
    if (confirm('要删除《' + song.title + '》吗？')) {
      songs = songs.filter(function (s) { return s.id !== song.id; });
      save(LS_SONGS, songs);
      renderAll();
      toast('已删除', 'ok');
    }
  }

  /* ==========================================================
   * 18. 启动
   * ========================================================== */

  function init() {
    initTheme();

    var stored = load(LS_SONGS, null);
    var seeded = load(LS_INIT, false);
    if (stored === null && !seeded) {
      // 第一次打开：写入内置曲库
      var used = {};
      songs = DEFAULT_SONGS.map(function (s) { return normSong(s, used); });
      save(LS_SONGS, songs);
      save(LS_INIT, true);
    } else if (Array.isArray(stored)) {
      // 老用户：尊重现有数据（哪怕被清空也不再自动塞回来）
      songs = stored;
    } else {
      songs = [];
    }

    recs = load(LS_RECS, []);
    if (!Array.isArray(recs)) recs = [];
    sortMode = load(LS_SORT, 'default');

    bind();
    renderAll();
    switchTab('list');

    // Service Worker
    if ('serviceWorker' in navigator && location.protocol === 'https:') {
      navigator.serviceWorker.register('../sw.js').catch(function () {});
    }

    // iOS 输入框聚焦时滚动到可见
    document.addEventListener('focusin', function (e) {
      if (e.target.matches('input,textarea,select')) {
        setTimeout(function () { e.target.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 260);
      }
    });
  }

  ;(()=>{
const music=true, el=id=>document.getElementById('studio'+id), box=el('Box'),input=el('Text'),out=el('Rows'),ok=el('Save')
const sample=music?'好的，为你整理了这份歌单：\n粤语慢歌：\n1. 《喜帖街》 谢安琪 72 BPM\n2. 陈奕迅《富士山下》\n国语：\n《晴天》 - 周杰伦  88 BPM\n《日不落》 - 蔡依林  128 BPM':'帮我整理这两天的驻唱记录：\n12月18日 收到鲜花8朵，捧花1束，小费200元，唱了《晴天》《单车》\n12月19日 鲜花12朵，点歌1次，小费300元，亮点：全场大合唱'
el('Open').onclick=()=>{box.showModal(); refresh()}
el('Close').onclick=()=>box.close()
el('Demo').onclick=()=>{input.value=sample;refresh()}
input.placeholder=sample
input.oninput=refresh
const lang=/粤语|国语|英语|英文|韩语|日语|普通话|华语/,tempo=/[慢快中](?:速|歌|板)/
function parseSongs(text){
 let group='',pace='',rows=[]
 for(let line of text.split(/[\n；;]/)){
 let s=line.replace(/[*#`]/g,'').replace(/^\s*(?:[-•]|\d+[.、)）])?\s*/,'').trim()
 if(!s)continue
 let head=s.match(/^(.{1,14}?)[:：]\s*(.*)$/)
 if(head&&(lang.test(head[1])||tempo.test(head[1]))||(!s.includes('《')&&s.length<9&&(lang.test(s)||tempo.test(s))&&!/[|—-]/.test(s))){
 let h=head?head[1]:s;group=h.match(lang)?.[0]||group;pace=h.match(tempo)?.[0]||'';s=head?head[2]:'';if(!s)continue
 }
 const books=[...s.matchAll(/《([^》]+)》/g)]
 if(books.length>1){
 let chunks=s.split(/[，、,]/).filter(v=>v.includes('《'))
 if(chunks.length===books.length){for(let chunk of chunks)rows.push(...parseSongs((group+pace?group+pace+'：':'')+chunk));continue}
 for(let m of books)rows.push(...parseSongs((s.match(lang)?.[0]||group)+(s.match(tempo)?.[0]||pace)+'：'+m[0]));continue}
 const bpm=+(s.match(/(?:bpm\s*[:：]?\s*(\d{2,3})|(\d{2,3})\s*bpm)/i)?.slice(1).find(Boolean)||s.match(/[|,，\s](\d{2,3})(?=\s*(?:[|,，]|$))/)?.[1]||0)
 const l=(s.match(lang)?.[0]||group||'待定').replace(/普通话|华语/,'国语').replace('英文','英语')
 const p=s.match(tempo)?.[0]||pace
 let speed=bpm?(bpm<=76?'慢速':bpm<=120?'中速':'快速'):p?p[0]+'速':'待定'
 let key=s.match(/(?:调性|原调|key)\s*[:：]?\s*([A-G][♯♭b]?m?)|\b([A-G][♯♭b]?m?)调/i)?.slice(1).find(Boolean)||''
 let version=s.match(/(?:Live|Remix|原|现场|摇滚|伴奏)版/i)?.[0]||'原版'
 let clean=s.replace(/^[:：]/,'').replace(/^(?:请|帮我|请帮我)?(?:一键)?(?:导入|添加|加入)(?:以下)?(?:歌曲|歌单)?[:：]?\s*/,'').replace(/(?:调性|原调|key)\s*[:：]?\s*[A-G][♯♭b]?m?|\b[A-G][♯♭b]?m?调/i,'').replace(lang,'').replace(tempo,'').replace(version,'').replace(/bpm\s*[:：]?\s*\d+|\d+\s*bpm/ig,'').replace(/歌手[:：]|演唱[:：]|歌名[:：]|[（）()]/g,'')
 let parts=clean.split(/\s*[-—–|,，、／/]+\s*|\t/).map(v=>v.trim()).filter(v=>v&&!/^\d{2,3}$/.test(v))
 let title=books[0]?.[1]||parts[0],artist=books.length?clean.replace(books[0][0],'').split(/[-—–|,，、／/]+/).map(v=>v.trim()).find(v=>v&&!/^\d+$/.test(v))||'':parts[1]
 if(!title||/^(?:好的|以下是|建议|推荐理由|说明|注意)/.test(title)||(!books.length&&(!artist||/歌名|歌曲|曲名|标题/.test(title)))||/[<>]|[:：]/.test(title+artist)||title.length>70||artist.length>40||bpm>260)continue
 rows.push({title,artist,lang:l,speed,bpm,key,version})
 }
 return rows
}
function parseNotes(text){
 let rows=[],now=new Date(),dateRE=/(?:(\d{4})[年\/-])?(\d{1,2})[月\/-](\d{1,2})(?:日|号)?|今天|昨天|前天/g
 let dates=[...text.matchAll(dateRE)]
 dates.forEach((m,i)=>{
 let day=new Date(+m[1]||now.getFullYear(),+m[2]-1,+m[3])
 if(!m[2]){day=new Date();day.setDate(day.getDate()-['今天','昨天','前天'].indexOf(m[0]))}
 else if(day.getDate()!=m[3]||day.getMonth()+1!=m[2])return
 let date=[day.getFullYear(),String(day.getMonth()+1).padStart(2,'0'),String(day.getDate()).padStart(2,'0')].join('-')
 let s=text.slice(m.index+m[0].length,dates[i+1]?.index).replace(/[*#`]/g,'').trim()
 let num=label=>{let a=s.match(new RegExp('(?:'+label+')[共计收入了：:为 ×x¥￥]*([0-9.]+)|([0-9.]+)\\s*[朵束个次元]?\\s*(?:'+label+')'));return +(a?.[1]||a?.[2]||0)||0}
 let gifts={flower:num('鲜花|(?<!捧|鲜)花'),bouquet:num('捧花'),song:num('(?<!金牌)点歌'),goldSong:num('金牌点歌'),wings:num('翅膀'),otherMoney:num('其他金额|其他')}
 let tipAmount=num('小费'),flowerPrice=+api.getProfile().flowerPrice||20
 let revenue=GIFT_TYPES.reduce((a,g)=>a+(g.unit==='money'?gifts.otherMoney:gifts[g.key]*(g.key==='flower'?flowerPrice:g.price)),0)
 let songs=[...s.matchAll(/《([^》]+)》/g)].map(v=>({name:v[1],flowers:0,tips:0}))
 let highlight=s.match(/(?:亮点|备注)[:：]\s*([^\n]+)/)?.[1]||''
 if(!(revenue||tipAmount||songs.length||highlight)||/[<>]/.test(s))return
 rows.push({date,gifts,flowerPrice,revenue,tipAmount,tipCount:num('小费次数'),flowerCount:gifts.flower,songs,highlight,note:s,nextAction:'',actions:[],actionCount:0,crowd:0,score:0,updatedAt:Date.now()})
 })
 return rows
}
let chosen=[]
function refresh(){
 out.replaceChildren();chosen=[]
 let rows=music?parseSongs(input.value):parseNotes(input.value)
 let old=music?songs:api.listRecords(), seen=old.slice()
 for(let r of rows){
 let dup=seen.some(x=>music?x.title.trim().toLowerCase()===r.title.trim().toLowerCase()&&(!x.artist||!r.artist||x.artist.toLowerCase()===r.artist.toLowerCase())&&x.version===r.version:x.date===r.date)
 seen.push(r)
 let label=document.createElement('label'),check=document.createElement('input'),txt=document.createElement('span')
 check.type='checkbox';check.checked=!dup;check.disabled=dup
 txt.textContent=(dup?'已跳过 · ':'')+(music?r.title+'  /  '+(r.artist||'歌手待定')+'\n'+r.lang+' · '+r.speed+(r.bpm?' · '+r.bpm+' BPM':'')+(r.key?' · '+r.key+'调':''):r.date+'   业绩 '+r.revenue+' · 小费 '+r.tipAmount+'\n'+GIFT_TYPES.filter(g=>r.gifts[g.key]||g.key==='other'&&r.gifts.otherMoney).map(g=>g.name+' × '+(r.gifts[g.key]||r.gifts.otherMoney)).concat(r.songs.map(v=>v.name),r.highlight).filter(Boolean).join(' · '))
 label.append(check,txt);out.append(label);chosen.push([check,r]);check.onchange=count
 }
 if(input.value.trim()&&!rows.length)out.textContent='没有识别到可导入的内容，请参考示例调整格式。'
 count()
}
function count(){let n=chosen.filter(c=>c[0].checked).length;ok.disabled=!n;ok.textContent=n?'确认导入 '+n+(music?' 首':' 天'):'等待识别'}
ok.onclick=()=>{
 let list=chosen.filter(c=>c[0].checked).map(c=>c[1]);if(!list.length)return
 if(music){
 let used={};songs.forEach(x=>used[x.id]=true)
 let next=songs.concat(list.map(r=>({...r,id:normSong(r,used,true).id})))
 if(!save(LS_SONGS,next))return alert('保存失败，请检查存储空间')
 songs=next;renderList();renderSettings()
 }else{
 let old=api.listRecords()
 if(list.some(r=>old.some(x=>x.date===r.date)))return refresh()
 if(!store.write(RECORD_KEY,old.concat(list).sort((a,b)=>a.date.localeCompare(b.date))))return alert('保存失败，请检查存储空间')
 renderHome()
 }
 input.value='';box.close();toast('已导入 '+list.length+(music?' 首歌曲':' 天记录'))
}
})()
;
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else init();
})();
