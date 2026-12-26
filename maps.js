'use strict';
// 아파트 화면(apt-small/web/app.js)의 지도 그리기 코드를 그대로 가져온 것
/**
 * 실거래지도와 같은 모양(정사각형에 가깝게 나누기)이되 받은 순서를 지킨다. 남은 자리가 가로로 길면 왼쪽에 세로줄을,
 * 세로로 길면 위에 가로줄을 만든다. 그래서 앞의 항목(많이 오른 곳)일수록 왼쪽·위에 놓인다
 */
function orderedSquares(items, x, y, w, h) {
  // 일반 지도는 기존대로 세대수(size)를 사용한다. 이상신호 지역 묶음에만
  // layoutSize를 지정해 지역 간 면적 편차를 줄이고, 묶음 내부 단지 면적은 그대로 둔다.
  const weightOf = (item) => Number.isFinite(item.layoutSize) && item.layoutSize > 0 ? item.layoutSize : item.size;
  let rest = items.reduce((s, i) => s + weightOf(i), 0);
  const out = [];
  let from = 0;
  while (from < items.length && w > 0 && h > 0 && rest > 0) {
    const scale = (w * h) / rest;
    const side = Math.min(w, h);
    // 한 줄에서 가장 길쭉한 칸의 비율
    const worst = (sum, min, max) => {
      const length = (sum * scale) / side;
      return Math.max(length / ((min * scale) / length), (max * scale) / length / length);
    };
    const firstWeight = weightOf(items[from]);
    let to = from + 1, sum = firstWeight, min = sum, max = sum, best = worst(sum, min, max);
    while (to < items.length) {
      const size = weightOf(items[to]);
      const score = worst(sum + size, Math.min(min, size), Math.max(max, size));
      if (score > best) break;
      best = score; sum += size; min = Math.min(min, size); max = Math.max(max, size); to++;
    }
    const length = (sum * scale) / side;
    let at = 0;
    for (let i = from; i < to; i++) {
      const part = (weightOf(items[i]) * scale) / length;
      out.push(w >= h ? { item: items[i], x, y: y + at, w: length, h: part } : { item: items[i], x: x + at, y, w: part, h: length });
      at += part;
    }
    if (w >= h) { x += length; w -= length; } else { y += length; h -= length; }
    rest -= sum;
    from = to;
  }
  return out;
}

/**
 * 네모 지도를 캔버스에 그린다. 잎은 {label, sub, fill, tier, size}, 묶음은 {items, title, fill, size, key}.
 * 가리킬 때 다시 그리지 않아 칸이 수만 개여도 팝업이 바로 따라온다
 */
function paintTree(canvas, tree) {
  const width = canvas.clientWidth, height = canvas.clientHeight, ratio = devicePixelRatio || 1;
  if (width < 10 || height < 10) return { tiles: [], heads: [] };
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  const g = canvas.getContext('2d');
  g.scale(ratio, ratio);
  // v19 시안: 크림 배경 위에 둥근 파스텔 블록, 블록 사이 흰 틈
  const gapBg = getComputedStyle(document.body).backgroundColor || '#fff6ea';
  const tileInk = getComputedStyle(document.documentElement).getPropertyValue('--tile-ink').trim() || '#3d2c29';
  g.fillStyle = gapBg;
  g.fillRect(0, 0, width, height);
  const rr = (x, y, w, h, r) => { r = Math.max(0, Math.min(r, w / 2, h / 2)); g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); };
  g.textBaseline = 'middle';
  const font = getComputedStyle(document.body).fontFamily;
  /** 칸에 들어가는 만큼만 쓴다 */
  const write = (text, x, y, room, size, bold) => {
    g.font = `${bold ? 700 : 400} ${size}px ${font}`;
    let shown = text;
    while (shown.length > 1 && g.measureText(shown).width > room) shown = `${shown.slice(0, -2)}…`;
    if (g.measureText(shown).width <= room) g.fillText(shown, x, y);
  };
  const line = (x, y, w, h, thick) => {
    if (thick < 0.2) return;
    g.strokeStyle = gapBg;
    g.lineWidth = thick;
    g.strokeRect(x, y, w, h);
  };
  const tiles = [], heads = [];
  /** 이름 앞의 별만 가격대 색으로 칠해 가운데에 쓴다 */
  const writeName = (item, cx, y, room, size) => {
    const heart = item.watched ? '♥' : '';
    if (!(item.tier >= 0)) { write(`${heart}${item.label}`, cx, y, room, size, true); return; }
    g.font = `700 ${size}px ${font}`;
    const prefix = `${heart}● `;
    const pw = g.measureText(prefix).width;
    let shown = item.label;
    while (shown.length > 1 && pw + g.measureText(shown).width > room) shown = `${shown.slice(0, -2)}…`;
    const width = pw + g.measureText(shown).width;
    if (width > room) return;
    const tierCol = PRICE_TIERS[item.tier][1];
    g.save();
    g.shadowColor = 'rgba(255,246,234,0.55)';
    g.shadowBlur = 2;
    g.textAlign = 'left';
    let xPos = cx - width / 2;
    if (heart) {
      g.fillStyle = '#ff6b81';
      g.fillText(heart, xPos, y);
      xPos += g.measureText(heart).width;
    }
    g.fillStyle = tierCol;
    g.fillText('● ', xPos, y);
    xPos += g.measureText('● ').width;
    g.fillStyle = tileInk;
    g.fillText(shown, xPos, y);
    g.restore();
    g.textAlign = 'center';
  };
  const leaf = (t, parent) => {
    const pad = Math.min(2, t.w / 14, t.h / 14);
    g.fillStyle = t.item.fill;
    rr(t.x + pad, t.y + pad, Math.max(0, t.w - pad * 2), Math.max(0, t.h - pad * 2), Math.min(9, t.w / 5, t.h / 5));
    g.fill();
    // 작은 타일에는 글자를 그리지 않는다. 이름은 칸 너비에 맞춰 말줄임하고,
    // 보조 정보는 실제 타일 높이가 허용할 때만 1~3줄로 표시한다.
    if (t.w >= 34 && t.h >= 28) {
      g.fillStyle = tileInk;
      g.textAlign = 'center';
      const nameSize = Math.min(14, Math.max(9, Math.floor(t.w / 9)));
      const sourceLines = String(t.item.sub ?? '').split(/\r?\n/).map((x) => x.trim()).filter(Boolean);
      const maxLines = t.h >= 62 ? 3 : t.h >= 46 ? 2 : 1;
      const subLines = sourceLines.slice(0, maxLines);
      const subSize = Math.min(11, Math.max(9, Math.floor(t.w / 12)));
      const lineHeight = subSize + 2;
      const blockHeight = nameSize + subLines.length * lineHeight;
      const top = t.y + (t.h - blockHeight) / 2;
      writeName(t.item, t.x + t.w / 2, top + nameSize / 2, t.w - 6, nameSize);
      subLines.forEach((lineText, index) => {
        write(lineText, t.x + t.w / 2, top + nameSize + (index + 0.5) * lineHeight, t.w - 6, subSize, false);
      });
    } else if (t.w >= 12 && t.h >= 40 && t.h > t.w * 1.5) {
      // 세로로 긴 가는 칸은 이름을 눕혀 쓴다(아래에서 위로)
      g.save();
      g.translate(t.x + t.w / 2, t.y + t.h / 2);
      g.rotate(-Math.PI / 2);
      g.fillStyle = tileInk;
      g.textAlign = 'center';
      writeName(t.item, 0, 0, t.h - 6, Math.min(11, Math.floor(t.w - 3)));
      g.restore();
    } else if (t.w >= 120 && t.h >= 12) {
      // 납작하지만 넓은 칸은 이름과 값을 한 줄로 쓴다
      g.fillStyle = tileInk;
      g.textAlign = 'center';
      writeName({ ...t.item, label: `${t.item.label}  ${String(t.item.sub ?? '').split('\n')[0]}` }, t.x + t.w / 2, t.y + t.h / 2, t.w - 6, Math.min(11, Math.floor(t.h - 2)));
    }
    tiles.push({ ...t, parent });
  };
  const group = (box) => {
    const node = box.item;
    const gap = Math.min(1, box.w / 10, box.h / 10);
    const x = box.x + gap, y = box.y + gap, w = box.w - gap * 2, h = box.h - gap * 2;
    const head = w >= 30 && h >= 30 ? MIX_HEAD : 0;
    if (head) {
      g.fillStyle = node.fill;
      rr(x + 1, y + 1, Math.max(0, w - 2), head - 1, 7);
      g.fill();
      g.fillStyle = tileInk;
      g.textAlign = 'left';
      write(node.title, x + 3, y + head / 2, w - 6, 11, true);
      heads.push({ node, x, y, w, h: head });
    }
    const area = { node, x, y, w, h };
    for (const child of orderedSquares(node.items, x, y + head, w, h - head)) draw(child, area);
    line(x, y, w, h, Math.min(node.sido ? 2.4 : 1.6, w / 10, h / 10));
  };
  const draw = (box, parent) => (box.item.items ? group(box) : leaf(box, parent));
  for (const box of orderedSquares(tree, 0, 0, width, height)) draw(box);
  return { tiles, heads };
}

/** 마우스 위치 주변의 타일만 검사하도록 공간 인덱스를 만든다. 타일 수가 많아도 hover 탐색량을 제한한다. */
function makeHitGrid(items, width, height, cellSize = 72) {
  const cols = Math.max(1, Math.ceil(width / cellSize));
  const rows = Math.max(1, Math.ceil(height / cellSize));
  const cells = Array.from({ length: cols * rows }, () => []);
  for (const item of items) {
    const x0 = Math.max(0, Math.min(cols - 1, Math.floor(item.x / cellSize)));
    const y0 = Math.max(0, Math.min(rows - 1, Math.floor(item.y / cellSize)));
    const x1 = Math.max(0, Math.min(cols - 1, Math.floor((item.x + item.w - 0.01) / cellSize)));
    const y1 = Math.max(0, Math.min(rows - 1, Math.floor((item.y + item.h - 0.01) / cellSize)));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) cells[y * cols + x].push(item);
  }
  return (x, y) => {
    const col = Math.max(0, Math.min(cols - 1, Math.floor(x / cellSize)));
    const row = Math.max(0, Math.min(rows - 1, Math.floor(y / cellSize)));
    const candidates = cells[row * cols + col];
    for (const item of candidates) {
      if (x >= item.x && x < item.x + item.w && y >= item.y && y < item.y + item.h) return item;
    }
    return null;
  };
}
/**
 * 캔버스 지도를 container 에 붙인다. 가리키면 hover(단지 칸, 묶음 이름)로 팝업을 띄우고 노란 선을 옮긴다. 누르면 pick
 */
function mountTree(container, tree, { hover, pick }) {
  const wrap = document.createElement('div');
  wrap.className = 'mixwrap';
  const canvas = document.createElement('canvas');
  const outer = document.createElement('i'), inner = document.createElement('i');
  outer.className = 'mixmark';
  inner.className = 'mixmark tile';
  wrap.append(canvas, outer, inner);
  container.append(wrap);

  // 실거래 지도와 복합지도에서 검증된 Canvas 렌더러를 사용한다.
  // 화면이 만들어진 뒤 실제 크기로 그리며, 창 크기 변경 시에도 같은 데이터로 다시 배치한다.
  let layout = { tiles: [], heads: [] };
  let findTile = () => null;
  let findHead = () => null;
  let destroyed = false;
  const mark = (el, box) => {
    el.hidden = !box;
    if (box) Object.assign(el.style, { left: `${box.x}px`, top: `${box.y}px`, width: `${box.w}px`, height: `${box.h}px` });
  };
  const repaint = () => {
    if (destroyed || !canvas.clientWidth || !canvas.clientHeight) return;
    layout = paintTree(canvas, tree);
    findTile = makeHitGrid(layout.tiles, canvas.clientWidth, canvas.clientHeight);
    findHead = makeHitGrid(layout.heads, canvas.clientWidth, canvas.clientHeight);
    mark(outer);
    mark(inner);
  };
  const at = (e) => {
    const tile = findTile(e.offsetX, e.offsetY);
    return [tile, tile ? null : findHead(e.offsetX, e.offsetY)];
  };
  const clear = () => { mark(outer); mark(inner); hidePop(); };
  clear();
  canvas.onmousemove = (e) => {
    const [tile, head] = at(e);
    canvas.style.cursor = tile || head ? 'pointer' : '';
    if (!tile && !head) { clear(); return; }
    mark(outer, tile ? tile.parent : head);
    mark(inner, tile);
    hover?.(tile, head);
  };
  canvas.onmouseleave = clear;
  canvas.onclick = (e) => {
    const [tile, head] = at(e);
    if (!tile && !head) return;
    hidePop();
    pick?.(tile, head);
  };

  let resizeObserver = null;
  let resizeHandler = null;
  if (window.ResizeObserver) {
    resizeObserver = new ResizeObserver(() => requestAnimationFrame(repaint));
    resizeObserver.observe(container);
    resizeObserver.observe(wrap);
  } else {
    resizeHandler = () => requestAnimationFrame(repaint);
    window.addEventListener('resize', resizeHandler, { passive: true });
  }
  requestAnimationFrame(repaint);

  return {
    destroy() {
      if (destroyed) return;
      destroyed = true;
      resizeObserver?.disconnect();
      if (resizeHandler) window.removeEventListener('resize', resizeHandler);
      canvas.onmousemove = null;
      canvas.onmouseleave = null;
      canvas.onclick = null;
      wrap.remove();
      hidePop();
    },
  };
}

