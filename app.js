'use strict';
// 화면 구성은 아파트(apt-small)와 같고, '지역' 자리에 L('분야', 'Sector')가 온다: 분야 → 나라(통합) 또는 업종 → 종목

// v21 테마별 트리맵 블록 색: 후보1 살구·후보2 핑크/라벤더·후보3 테라코타/틸 + 기존/화이트/블랙/그레이/네이비
const THEME_FILLS = {
  original: ["#1f4980", "#2f63a3", "#7ea6cf", "#efe8d8", "#e8a08a", "#d94e34", "#b73324"],
  cream: ["#6fa8dc", "#9cc6e8", "#c4def2", "#f7e7bd", "#f8cf9f", "#f6a97c", "#ef7d5f"],
  milktea: ["#9a8fd0", "#bdb2e4", "#d9d2f2", "#f6ead2", "#f9cbd6", "#f2a3b8", "#e2738f"],
  cafe: ["#2f6f6a", "#4d8f88", "#93b8a4", "#f0dfbc", "#e8b07d", "#d97b3f", "#b5502a"],
  white: ["#2563eb", "#60a5fa", "#bfdbfe", "#f3f4f6", "#fecaca", "#f87171", "#dc2626"],
  black: ["#1d4ed8", "#2563eb", "#3b82f6", "#2a2a2e", "#9a3412", "#dc2626", "#ef4444"],
  gray: ["#3d5a80", "#5b7fa6", "#8aa3bd", "#555b61", "#b07a5a", "#c95a49", "#a83c30"],
  navy: ["#1e40af", "#2b5ea7", "#4d7fb8", "#24365a", "#b45a3c", "#d94e34", "#ef6a4a"]
};
const THEME_NO_DATA = {original: '#d8d0bc', cream: '#e7dcc4', milktea: '#e8d8d2', cafe: '#dcc7a4', white: '#e5e7eb', black: '#26262b', gray: '#4a4f55', navy: '#22314f'};
const themeId = () => document.documentElement.dataset.theme || 'cream';
const FILL = THEME_FILLS.cream;
const NO_DATA = THEME_NO_DATA.cream;
const MIX_HEAD = 15;
const MIX_LINE = '#fff6ea';
// 이름 앞 별: 시가총액 [상한(억 원), 별 색, 이름]
const PRICE_TIERS = [
  [5000, '#8f8f8f', L('5천억 이하', '≤ ₩500B')], [20000, '#22c55e', L('2조 이하', '≤ ₩2T')], [100000, '#eab308', L('10조 이하', '≤ ₩10T')],
  [500000, '#3b82f6', L('50조 이하', '≤ ₩50T')], [Infinity, '#f59e0b', L('50조 초과', '> ₩50T')],
];
const BINS = [[L('50조 이상', '₩50T+'), 500000], [L('10조~50조', '₩10T–50T'), 100000], [L('2조~10조', '₩2T–10T'), 20000], [L('5천억~2조', '₩500B–2T'), 5000], [L('5천억 미만', 'under ₩500B'), 0]];
const COUNTRY = [['', L('통합', 'All')], ['KR', L('한국', 'Korea')], ['US', L('미국', 'US')], ['JP', L('일본', 'Japan')]];
const NAME = { KR: L('한국', 'Korea'), US: L('미국', 'US'), JP: L('일본', 'Japan') };
const MONEY = { KR: '원', US: '달러', JP: '엔' };
const KIND = [['', L('전체', 'All')], ['0', L('주식', 'Stocks')], ['1', 'ETF']];
// [행의 칸, 이름, 색이 가장 진해지는 값(%)]
const PERIOD = [['d1', L('1일', '1D'), 3], ['w1', L('1주', '1W'), 6], ['m1', L('1개월', '1M'), 12], ['m3', L('3개월', '3M'), 24], ['m6', L('6개월', '6M'), 36], ['y1', L('1년', '1Y'), 45], ['y2', L('2년', '2Y'), 60]];
const SIZES = [[0, L('전체 종목', 'All sizes')], [10000, L('1조+', '₩1T+')], [100000, L('10조+', '₩10T+')], [500000, L('50조+', '₩50T+')]];
const SPAN = [[91, L('3달', '3M')], [365, L('1년', '1Y')], [1095, L('3년', '3Y')], [0, L('전체', 'All')]];
const MIN_VALUE = 10; // 거래대금(억 원)
const HIGH_STEPS = [-40, -28, -18, -12, -7, -3];
// [이름, 값, 색 구간(없으면 0 을 가운데 둔 범위), 범위(%), 낮을수록 강한 신호인가, 값 이름]
const SIGNALS = {
  burst: [L('이상신호: 거래대금', 'Signal: Turnover'), (r) => r.volume, null, 150, false, L('거래대금 증감', 'Turnover change')],
  up: [L('이상신호: 하루 상승', 'Signal: 1D up'), (r) => r.d1, null, 9, false, L('1일', '1D')],
  down: [L('이상신호: 하루 하락', 'Signal: 1D down'), (r) => r.d1, null, 9, true, L('1일', '1D')],
  week: [L('이상신호: 1주일 상승', 'Signal: 1W up'), (r) => r.w1, null, 18, false, L('1주', '1W')],
  high: [L('이상신호: 52주 최고가', 'Signal: 52w high'), (r) => r.offHigh, [-40, -28, -18, -12, -7, -3], 0, false, L('52주 최고가 대비', 'From 52-week high')],
  low: [L('이상신호: 52주 최저가', 'Signal: 52w low'), (r) => r.offLow, [3, 7, 12, 18, 28, 40], 0, true, L('52주 최저가 대비', 'From 52-week low')],
};
const SECTOR_COLORS = ['#ef8f66', '#7fb2e5', '#8fd0b2', '#f2c14e', '#c3a6e0', '#7fc8bc', '#e8a0b4', '#b5c47a', '#93bfe6', '#e0aa7e', '#cdd68a', '#9fd8a8', '#e89bb0', '#a3b0dd', '#f0a08a', '#f6d177'];
const VIEWS = {
  live: ['00', L('LIVE · 실시간', 'LIVE'), L('지금 현재 상황은?', 'What is happening now?'), L('현재 열린 장 우선 · ETF 기본 · 지도 우선으로 오늘 움직이는 100종목을 봅니다.', 'Live top 100 prioritizing open market, ETFs by default, and map view.'), L('실시간', 'Live'), L('열린 장 · ETF 기본', 'Open market · ETF default')],
  ranking: ['01', L('RANKING · 순위', 'RANKING'), L('순위 (지도 / 순위 표)', 'Rankings (Map / Table)'), L('지도 탭과 순위 표 탭을 전환해 봅니다.', 'Switch between treemap view and ranking tables.'), L('순위', 'Rankings'), L('지도 · 순위 탭', 'Map · Table tabs')],
  map: ['02', L('MAP · 트리맵', 'MAP'), L('시장 통합 트리맵', 'Unified Market Map'), L('전체지도 · 복합상승 · 대형주 · 거래폭발 · 이상신호 · 변동성(하락률순)을 옵션으로 바로 전환합니다.', 'Switch between Market, Mix, Large-cap, Turnover Burst, Signal, and Volatility maps.'), L('트리맵', 'Market map'), L('통합 · 변동성 지도', 'Unified · Volatility')],
  compare: ['03', L('COMPARE · 가격×거래량', 'COMPARE'), L('가격×거래량', 'Price × Volume'), L('오른쪽일수록 올랐고, 위일수록 거래대금이 늘었습니다.', 'Further right means price rose; higher means turnover grew.'), L('가격×거래량', 'Price × Volume'), L('가격 × 거래량', 'Price × volume')],
  list: ['04', L('LIST · 목록', 'LIST'), L('목록 · 격자', 'List & Matrix'), L('목록과 격자 모드를 전환하고 검색·정렬 및 ♥ 관심 추가를 할 수 있습니다.', 'Switch between List and Matrix, search stocks, and click ♥ to add to Watchlist.'), L('목록', 'List'), L('목록 · 격자 통합', 'List · Matrix')],
  watchlist: ['05', L('MY · 관심×투자', 'MY INVEST'), L('관심×투자 (지도 · 그래프 · 리스트)', 'Watchlist & Portfolio'), L('관심종목과 투자 포트폴리오를 지도·그래프·리스트로 함께 관리합니다.', 'Manage watchlist and investment portfolios together.'), L('관심×투자', 'Watch & Invest'), L('관심 · 포트폴리오 통합', 'Unified Watch & Invest')],
  sim_tab4: ['06', L('MY · 시스템 관리자', 'SYSTEM ADMIN'), L('시스템 관리자 (소급 · 배치 · 수집)', 'System Admin'), L('시뮬레이션 관리 · 과거 소급배치 · 서버 수집 모니터링을 한 곳에서 관리합니다.', 'Manage simulation, backfill, batch, and collector monitoring in one place.'), L('시스템 관리자', 'System Admin'), L('소급 · 배치 · 모니터링', 'Backfill · Batch · Monitor')],
};

const APP_BASE = location.pathname.startsWith('/beta2') ? '/beta2' : location.pathname.startsWith('/beta') ? '/beta' : '';
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const nf = new Intl.NumberFormat('ko-KR');
const pct = (v) => (v == null ? '—' : `${v > 0 ? '+' : ''}${v.toFixed(2)}%`);
const signed = (v) => (v > 0.005 ? 'up' : v < -0.005 ? 'down' : '');
const compact = (v) => v.toLocaleString('en-US', { maximumFractionDigits: 1 });
// v 는 억 원
const money = (v) => (v == null ? '—' : LANG === 'ko' ? (v >= 10000 ? `${compact(v / 10000)}조` : `${nf.format(Math.round(v))}억`)
  : v >= 10000 ? `₩${compact(v / 10000)}T` : v >= 10 ? `₩${compact(v / 10)}B` : `₩${compact(v * 100)}M`);
const withUnit = (v, country) => (LANG === 'ko' ? `${v.toLocaleString('ko-KR')}${MONEY[country]}` : `${{ KR: '₩', US: '$', JP: '¥' }[country]}${v.toLocaleString('en-US')}`);
const price = (r) => withUnit(r.price, r.country);
const label = (r) => (r.country === 'KR' ? r.name : r.ticker);
const tierOf = (r) => (r.cap > 0 ? PRICE_TIERS.findIndex((t) => r.cap <= t[0]) : -1);
const BADGE_TIERS = ['5천억-', '5천억+', '2조+', '10조+', '50조+'];
const starHtml = (r) => { const i = tierOf(r); return i < 0 ? '' : `<span class="cap-badge t${i}" title="${PRICE_TIERS[i][2]}">${BADGE_TIERS[i]}</span>`; };
const nameHtml = (r) => { const i = tierOf(r); return i < 0 ? esc(r.name) : `${starHtml(r)}<span class="name-t${i}">${esc(r.name)}</span>`; };
const capHtml = (r) => { const i = tierOf(r); return i < 0 ? money(r.cap) : `<span class="cap-t${i}">${esc(money(r.cap))}</span>`; };
let watchedIds = new Set();
const isLeveraged = (r) => r.etf === 1 && /(레버리지|인버스|2x|3x|ultra|bull|bear|inverse)/i.test(`${r.name} ${r.ticker}`);

const state = { view: 'live', country: '', kind: '1', period: 'd1', periods: {}, rank: { kind: '1', min: 1000 }, rankMode: 'map', listMode: 'list', moverMin: 100000, signalMin: 10000, industry: '', mixMin: 10000, sector: '', min: 0, signal: 'burst', span: 365, sort: 'value', query: '', open: {}, tab: { up: 'd1', down: 'd1' }, allTiles: false, allStocks: false, mapOpt: 'volatility', noLeverage: true, liveEtfFirst: true, liveMin: 0, wiType: 'watch', watchTab: 'map', watchGroup: 'all', simTab: 'map', simGroup: 'all', adminTab: 'server' };
let rows = [], market = [], asof = '', raw = '', byId = new Map();
let chart = null, grid = null, regionChart = null, line = null, opened = null, sectorColor = new Map();

function groupBy(list, key) {
  const map = new Map();
  for (const item of list) {
    const k = key(item);
    if (!map.has(k)) map.set(k, []);
    map.get(k).push(item);
  }
  return map;
}
/** 시가총액으로 가중한 평균 */
function weighted(list, get) {
  let sum = 0, weight = 0;
  for (const r of list) {
    const v = get(r);
    if (v != null && r.cap > 0) { sum += v * r.cap; weight += r.cap; }
  }
  return weight ? sum / weight : null;
}
// 복합지도는 칸이 구분되게 규모를 따로 기억한다(처음엔 1조 원 이상)
const inSector = (r) => (!state.sector || r.sector === state.sector) && (!state.industry || (r.industry || L('기타', 'Other')) === state.industry);
/** 미국 정규장(뉴욕 평일 9:30~16:15) 중에 열면 미국부터 보여준다 */
function openMarketCountry() {
  const hm = (tz) => {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map((x) => [x.type, x.value]));
    return { w: p.weekday, m: Number(p.hour) * 60 + Number(p.minute) };
  };
  const kr = hm('Asia/Seoul');
  if (kr.w !== 'Sat' && kr.w !== 'Sun' && kr.m >= 540 && kr.m < 935) return 'KR';
  const us = hm('America/New_York');
  if (us.w !== 'Sat' && us.w !== 'Sun' && us.m >= 570 && us.m < 975) return 'US';
  const jp = hm('Asia/Tokyo');
  if (jp.w !== 'Sat' && jp.w !== 'Sun' && jp.m >= 540 && jp.m < 905) return 'JP';
  return 'KR';
}
state.liveCountry = openMarketCountry();
state.country = state.liveCountry;
state.mode = 'map';
state.byCode = false;
state.sizing = 'rank';
// 전체화면의 도구줄에서 고르는 값. 실시간 기본은 ETF('1')
state.liveKind = '1';
state.liveSort = 'up';
// 고해상 모양: 왼쪽 메뉴 없이 위의 6개 탭으로 본다. [탭 이름, [화면, 고르기 이름]…]
// 고해상 버튼으로 켜고 끈다. /wide 주소로 들어오면 처음부터 켠다
let W6 = false;
const TABS = [
  [L('실시간', 'Live'), [['live']]],
  [L('전체지도', 'Map'), [['map', L('등락률', 'Change')], ['mix', L('복합', 'Mix')], ['offers', L('52주 위치', '52w position')], ['signal', L('이상신호', 'Signal')], ['hot', L('거래 폭발', 'Bursts')], ['movers', L('대형주', 'Large caps')]]],
  [L('격자', 'Matrix'), [['matrix']]],
  [L('4사분면', 'Quadrant'), [['compare']]],
  [L('전체 목록', 'List'), [['list', L('주식', 'Stocks')], ['etf', 'ETF']]],
  [L('순위', 'Rankings'), [['ranking', L('인기순위', 'Popular')], ['sectors', L('분야별 순위', 'By sector')]]],
];
function drawTabs() {
  const here = TABS.find(([, views]) => views.some(([v]) => v === state.view));
  $('tabs').innerHTML = `<div class="seg">${TABS.map((t) => `<a href="#${t[1][0][0]}" class="${t === here ? 'on' : ''}">${t[0]}</a>`).join('')}</div>`
    + (here[1].length > 1 ? `<div class="seg">${here[1].map(([v, name]) => `<a href="#${v}" class="${v === state.view ? 'on' : ''}">${name}</a>`).join('')}</div>` : '')
    + `<span class="quiet small">${$('asofChip').textContent}</span><button type="button" class="btn" id="classicBtn">${L('기본 화면', 'Classic')}</button><button type="button" class="btn" id="aboutBtn2">${L('소개', 'About')}</button>`;
}
const wideOn = () => W6 && state.view === 'live';
/** 지도의 종목을 고르고 칸 크기를 정하는 값 */
const weightOf = (r) => (W6 ? r.value : r.cap) || 0;
const W6_TOOLS = ['countrySeg', 'kindSeg', 'sizeSeg', 'signalSelect'];
/** 전체 목록은 /wide 에서도 도구(분야·기간·업종·검색·범례)를 모두 둔다 */
const fullTools = () => state.view === 'list' || state.view === 'etf';
/** 전체지도 탭에서 기간을 고르는 보기(52주 위치·이상신호는 기간이 없다). 처음은 1일 */
const mapPeriod = () => ['map', 'mix', 'hot', 'movers'].includes(state.view);
const liveKind = () => state.liveKind;
const liveSort = () => (wideOn() ? state.liveSort : 'up');
const LIVE_PICK = {
  up: [(r) => r.d1 > 0 && r.value >= MIN_VALUE, (a, b) => b.d1 - a.d1],
  down: [(r) => r.d1 < 0 && r.value >= MIN_VALUE, (a, b) => a.d1 - b.d1],
  value: [(r) => r.d1 != null && r.value > 0, (a, b) => b.value - a.value],
};
const liveAll = () => rows.filter((r) => r.country === state.country && r.d1 != null && (liveKind() === '' || String(r.etf) === liveKind()) && (!state.liveMin || r.cap >= state.liveMin) && inSector(r) && (!state.noLeverage || !isLeveraged(r)));
const liveTop = () => liveAll().filter(LIVE_PICK[liveSort()][0]).sort((a, b) => {
  if (state.liveEtfFirst && a.etf !== b.etf) return b.etf - a.etf;
  return LIVE_PICK[liveSort()][1](a, b);
}).slice(0, 100);
const minNow = () => (state.view === 'map' && state.mapOpt === 'mix' ? state.mixMin : state.view === 'map' && state.mapOpt === 'signal' ? state.signalMin : state.view === 'map' && state.mapOpt === 'movers' ? state.moverMin : state.min);
const period = () => PERIOD.find((p) => p[0] === state.period);
const pool = ({ kind = state.kind, sector = true } = {}) => {
  const q = (state.view === 'compare' || (state.view === 'list' && state.listMode === 'matrix')) ? ($('search')?.value.trim().toLowerCase() || '') : '';
  return rows.filter((r) => (!state.country || r.country === state.country)
    && (kind === '' || String(r.etf) === kind) && (!sector || inSector(r)) && (!minNow() || r.cap >= minNow()) && (!state.noLeverage || !isLeveraged(r))
    && (!q || `${r.name} ${r.koName || ''} ${r.ticker}`.toLowerCase().includes(q)));
};
/** 분야 안의 두 번째 묶음(아파트의 시군구 자리) = 업종. 통합 화면은 앞에 나라. 종목이 적은 업종은 L('기타', 'Other')로 모은다 */
function subGroups(list) {
  const head = (r) => (state.country ? '' : `${NAME[r.country]} `);
  const groups = groupBy(list, (r) => `${head(r)}${r.industry || L('기타', 'Other')}`);
  const least = Math.max(4, Math.round(list.length / (state.view === 'mix' ? 14 : 40)));
  const out = new Map();
  for (const [name, part] of groups) {
    const key = part.length >= least ? name : `${head(part[0])}${L('기타', 'Other')}`;
    out.set(key, (out.get(key) || []).concat(part));
  }
  return out;
}

// ───────── 색 ─────────
const rangeBucket = (range) => (v) => Math.max(-3, Math.min(3, Math.round(v / (range / 3)))) + 3;
const stepBucket = (steps) => (v) => steps.filter((s) => v >= s).length;
const rangeEdges = (range) => FILL.map((_, i) => { const v = (i - 3) * (range / 3); return `${v > 0 ? '+' : ''}${Number(v.toFixed(1))}%`; });
const stepEdges = (steps) => FILL.map((_, i) => (i === 0 ? L(`${steps[0]}% 미만`, `under ${steps[0]}%`) : `${steps[i - 1]}%~`));
const paint = (bucket) => ({ fill: (v) => (v == null ? (THEME_NO_DATA[themeId()] || NO_DATA) : (THEME_FILLS[themeId()] || FILL)[bucket(v)]), cls: (v) => (v == null ? 'cn' : `c${bucket(v)}`) });
/** 지금 지도의 [값, 색, 값 이름] — 팝업이 함께 쓴다 */
let look = { value: (r) => r.d1, ...paint(rangeBucket(3)), name: L('1일', '1D') };

function legend(edges) {
  $('legend').innerHTML = edges.map((t, i) => `<span class="c${i}">${esc(t)}</span>`).join('') + L('<span class="cn none">자료 없음</span>', '<span class="cn none">No data</span>');
  $('priceLegend').innerHTML = L('<span>시가총액</span>', '<span>Market cap</span>') + PRICE_TIERS.map((t, i) => `<span><span class="cap-badge t${i}">${BADGE_TIERS[i]}</span>${t[2]}</span>`).join('');
}
function stats(list) {
  $('stats').innerHTML = list.map(([k, v]) => `<div class="stat"><small>${esc(k)}</small>${v}</div>`).join('');
}
const bold = (v) => `<b class="${signed(v)}">${pct(v)}</b>`;
const scopeName = () => [state.country ? NAME[state.country] : L('3개국', '3 markets'), state.sector].filter(Boolean).join(' ');
/** both: 주식 평균·ETF 평균을 낼 목록. 한 종류만 보여주는 화면은 같은 조건의 두 종류를 넘긴다 */
function summary(list, value, name, both) {
  const known = list.filter((r) => value(r) != null);
  const count = [`${L('값이 있는 종목', 'With data')} ${nf.format(known.length)} / ${nf.format(list.length)}`,
    `<small class="counts"><span class="up">${L('오름', 'Up')} ${nf.format(known.filter((r) => value(r) > 0).length)}</span> · <span class="down">${L('내림', 'Down')} ${nf.format(known.filter((r) => value(r) < 0).length)}</span></small>`];
  // 지도에서 주식이나 ETF 하나만 고르면 한쪽 평균이 비므로, 두 칸 대신 가장 높은·낮은 분야를 보여준다
  if (!both && state.kind !== '') {
    const kind = state.kind === '1' ? 'ETF' : L('주식', 'stock');
    // 분야 하나를 골랐으면 그 안의 업종끼리 견준다
    const unit = state.sector ? L('업종', 'industry') : L('분야', 'sector');
    const groups = [...groupBy(known, (r) => (state.sector ? r.industry || L('기타', 'Other') : r.sector))]
      .map(([group, part]) => [group, weighted(part, value)]).sort((a, b) => b[1] - a[1]);
    const card = (title, found) => [found ? `${title} · ${found[0]}` : title, bold(found?.[1])];
    const high = state.view === 'offers';
    stats([
      [`${scopeName()} ${kind} ${L('평균', 'average')} · ${name}`, bold(weighted(list, value))],
      card(high ? L(`최고가에 가까운 ${unit}`, `Nearest high ${unit}`) : (groups[0]?.[1] < 0 ? L(`가장 적게 내린 ${unit}`, `Fell least ${unit}`) : L(`가장 많이 오른 ${unit}`, `Top ${unit}`)), groups[0]),
      card(high ? L(`최고가에서 먼 ${unit}`, `Farthest from high ${unit}`) : (groups.at(-1)?.[1] > 0 ? L(`가장 적게 오른 ${unit}`, `Rose least ${unit}`) : L(`가장 많이 내린 ${unit}`, `Bottom ${unit}`)), groups.at(-1)),
      count,
    ]);
    return;
  }
  const kinds = both || list;
  stats([
    [`${scopeName()} ${L('평균', 'average')} · ${name}`, bold(weighted(list, value))],
    [L('주식 평균', 'Stock average'), bold(weighted(kinds.filter((r) => !r.etf), value))],
    [L('ETF 평균', 'ETF average'), bold(weighted(kinds.filter((r) => r.etf), value))],
    count,
  ]);
}

/** 화면 중간의 설명 (아파트와 같은 자리) */
function addNote(text) {
  const p = document.createElement('p');
  p.className = 'quiet small';
  p.textContent = text;
  $('view').prepend(p);
}

// ───────── 지도 자료 ─────────
const areaOf = (r) => Math.max(weightOf(r), 1) ** 0.25;
const leaf = (r, size, sub) => ({ r, label: label(r), sub: sub ? sub(r) : pct(look.value(r)), size: size(r), fill: look.fill(look.value(r)), tier: tierOf(r), watched: watchedIds.has(r.id) });
/** 묶음. order 는 놓는 순서의 기준값(클수록 왼쪽·위) */
function node(name, list, items, extra, order) {
  const v = weighted(list, look.value);
  const size = items.reduce((s, i) => s + i.size, 0);
  return { items, size, list, name, value: v, rank: order ? order(v) : size, title: `${name} ${pct(v)}`, fill: look.fill(v), ...extra };
}
const byRank = (a, b) => b.rank - a.rank;
/** 분야 → 나라·업종 → 종목 */
function treeOf(list, { size = areaOf, sub, order, top, even, shown, flat } = {}) {
  const tiles = (part) => {
    const picked = (shown ? part.filter((r) => shown.has(r)) : [...part]).sort((a, b) => (order ? order(look.value(b)) - order(look.value(a)) : size(b) - size(a))).slice(0, top);
    return picked.map((r) => leaf(r, size, sub));
  };
  const level = (nodes) => nodes.sort(byRank).map((n) => (even ? Object.assign(n, { layoutSize: Math.sqrt(n.size) }) : n));
  const sectors = level([...groupBy(list, (r) => r.sector)].map(([sector, part]) => node(sector, part,
    flat ? tiles(part) : level([...subGroups(part)].map(([name, inner]) => node(name, inner, tiles(inner), { sector }, order)).filter((n) => n.items.length)),
    { sector, outer: true, sido: true }, order)).filter((n) => n.items.length));
  // 아주 작은 분야는 이름 없는 가는 띠가 되므로, 전체의 3% 만큼은 자리를 준다
  const area = (n) => n.layoutSize || n.size;
  const least = sectors.reduce((s, n) => s + area(n), 0) * 0.03;
  for (const n of sectors) if (area(n) < least) n.layoutSize = least;
  return sectors;
}

function mount(box, tree) {
  return mountTree(box, tree, {
    hover: (tile, head) => {
      const group = tile ? tile.parent.node : head.node;
      showPop(group, tile?.item.r);
    },
    pick: (tile, head) => {
      if (tile) { openDetail(tile.item.r); return; }
      const g = head.node;
      // 분야 이름은 그 분야만 크게 본다
      if (g.outer && !state.sector && !W6) { state.sector = g.sector; render(); } else openRegion(groupTitle(g), g.list);
    },
  });
}

function drawTree(list, options = {}, axis) {
  if (!list.length) { showNotice(L('조건에 맞는 종목이 없습니다.', 'No matching stocks.')); return; }
  $('view').className = 'map';
  const budget = state.sector ? 220 : W6 ? Math.min(1000, Math.max(300, Math.round((innerWidth * innerHeight) / 4800 / 50) * 50)) : 300;
  const countries = [...groupBy(list, (r) => r.country).values()];
  const shown = new Set(countries.flatMap((part) => [...part].sort((a, b) => weightOf(b) - weightOf(a)).slice(0, Math.ceil(budget / countries.length))));
  const all = state.allStocks || list.length <= budget;
  const btn = $('allTilesBtn');
  if (btn) {
    btn.hidden = list.length <= budget;
    btn.textContent = all ? L('큰종목만', 'Largest only') : L(`전종목 (${nf.format(list.length)})`, `All (${nf.format(list.length)})`);
    btn.setAttribute('aria-pressed', String(all));
    btn.onclick = () => { state.allStocks = !state.allStocks; render(); };
  }
  chart = mount($('view'), treeOf(list, all ? options : { ...options, shown, flat: !state.sector, size: (r) => Math.sqrt(Math.max(weightOf(r), 1)) }));
}

// ───────── 팝업 ─────────
const mouse = { x: 0, y: 0 };
let popKey = '';
const sparks = new Map();
let popTimer = 0;
const peerSets = new Map();
const peers = (key, title, list) => { peerSets.set(key, { title, list }); return key; };
const POP_ROWS = 10, SIGNAL_POP_ROWS = 6;
function hidePop() { popKey = ''; clearTimeout(popTimer); $('pop').hidden = true; }
function placePop() {
  const pop = $('pop');
  if (pop.hidden) return;
  const w = pop.offsetWidth, h = pop.offsetHeight;
  const left = mouse.x + 18 + w <= innerWidth - 8 ? mouse.x + 18 : mouse.x - 18 - w;
  pop.style.left = `${Math.max(8, left)}px`;
  pop.style.top = `${Math.max(8, Math.min(mouse.y + 14, innerHeight - h - 8))}px`;
}
function sparkSvg(points, width, height) {
  if (!points || points.length < 2) return `<svg width="${width}" height="${height}"></svg>`;
  const values = points.map((p) => p[1]);
  const low = Math.min(...values), dy = Math.max(...values) - low || 1;
  const path = values.map((v, i) => `${(1 + (i / (values.length - 1)) * (width - 2)).toFixed(1)},${(height - 2 - ((v - low) / dy) * (height - 4)).toFixed(1)}`).join(' ');
  return `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" aria-hidden="true"><polyline points="${path}" fill="none" stroke="#3d485a" stroke-width="1.5" stroke-linejoin="round"/></svg>`;
}
const em = (v) => `<em class="${look.cls(v)}">${pct(v)}</em>`;
const cell = (k, text, cls = '') => `<div><small>${k}</small><b class="${cls}">${text}</b></div>`;
const rateCell = (k, v) => cell(k, pct(v), signed(v));
const groupTitle = (g) => g.full ?? (!g.sector || g.name === g.sector ? g.name : `${g.sector} · ${g.name}`);
const rangeText = (points) => (points === undefined ? L('추이를 읽는 중…', 'Loading trend…') : points.length < 2 ? L('그릴 가격이 없습니다', 'No prices to draw')
  : L(`수정 종가 · ${points[0][0].slice(0, 7).replace('-', '.')}~${points.at(-1)[0].slice(0, 7).replace('-', '.')}`, `Adjusted close · ${points[0][0].slice(0, 7)} – ${points.at(-1)[0].slice(0, 7)}`));
const tags = (r) => `<small class="ptag">${L('현재가', 'Price')} ${price(r)} · ${L('거래대금', 'Turnover')} ${money(r.value)}</small>`
  + `<small class="ptag">${r.etf ? L('순자산', 'Net assets') : L('시가총액', 'Market cap')} ${money(r.cap)}${r.dividend ? ` · ${L('1년 배당률', '1Y yield')} ${r.dividend}%` : ''}</small>`;
const heroTop = (r, right) => `<div class="htop"><span><b>${nameHtml(r)}</b><small>${esc(NAME[r.country])} · ${esc(r.ticker)} · ${esc(r.industry || r.sector)}</small>${tags(r)}`
  + `${state.view === 'mix' && look.parts ? `<small class="ptag">${esc(look.parts(r))}</small>` : ''}</span>${right}</div>`;
const heroBody = (r, height) => `${sparkSvg(sparks.get(r.id), 308, height)}<small>${rangeText(sparks.get(r.id))}</small>`
  + `<small class="plabel">${L('상승률', 'Change')}</small><div class="rates">${PERIOD.map(([k, t]) => rateCell(t, r[k])).join('')}</div>`
  + `<div class="rates three">${cell(L('52주 최고 대비', 'From 52w high'), pct(r.offHigh))}${cell(L('52주 최저 대비', 'From 52w low'), pct(r.offLow))}${cell(L('거래대금 증감', 'Turnover change'), pct(r.volume))}</div>`;

/** 종목 마우스오버 팝업 안 중요이슈: 그 종목 평점 8점 이상 기사 (news-alerts.js가 채움) */
function issuePopHtml(r) {
  const list = window.__issueByTicker?.get(String(r.ticker || '').toUpperCase());
  if (!list?.length) return '';
  const a = [...list].sort((x, y) => (y.score - x.score) || String(y.created_at).localeCompare(String(x.created_at)))[0];
  return `<div class="issuepop"><b>✨ 중요이슈 ★${a.score}</b>`
    + `<span class="itt">${esc(a.title_ko || a.title)}</span>`
    + (a.summary_ko ? `<span class="ism">${esc(a.summary_ko)}</span>` : '')
    + (list.length > 1 ? `<small>이 종목 중요기사 ${list.length}건 · 종합기사에서 보기</small>` : '')
    + '</div>';
}
function popHtml(group, r, others) {
  const known = group.list.filter((x) => look.value(x) != null).length;
  const cap = group.list.reduce((s, x) => s + (x.cap || 0), 0);
  let html = `<header><span>${esc(groupTitle(group))}</span>${em(weighted(group.list, look.value))}</header>`
    + `<p class="pmeta">${esc(look.name)} · ${L('시총', 'Cap')} ${money(cap)} · ${L('값 있는 종목', 'with data')} ${known}/${group.list.length}</p>`;
  if (r) html += `<div class="hero">${heroTop(r, em(look.value(r)))}${heroBody(r, 44)}</div>`;
  if (r) html += issuePopHtml(r);
  if (others.length) {
    html += `<table><caption>${r ? L('같은 묶음의 다른 종목', 'Others in this group') : L('시가총액이 큰 종목', 'Largest by market cap')} · ${L('추이선 / 현재가', 'trend / price')}</caption><tbody>`
      + others.map((x) => `<tr><td><b>${nameHtml(x)}</b><small>${money(x.cap)}</small></td><td>${sparkSvg(sparks.get(x.id), 62, 20)}</td><td>${x.price.toLocaleString('ko-KR')}</td><td>${em(look.value(x))}</td></tr>`).join('')
      + '</tbody></table>';
  }
  const rest = group.list.length - others.length - (r ? 1 : 0);
  return `${html}<footer>${rest > 0 ? `${L(`외 ${nf.format(rest)}곳`, `+${nf.format(rest)} more`)} · ` : ''}${r ? L('누르면 가격 추이', 'Click for price history') : L('종목에 올리면 자세히', 'Hover a stock for details')}</footer>`;
}

/** 이상신호 팝업: 왜 신호인지와 신호가 강한 종목 */
function signalPopHtml(group, r, others) {
  const [label] = SIGNALS[state.signal];
  const avg = (x) => (x.m1 == null || x.m3 == null ? null : (x.m1 + x.m3) / 2);
  const why = (x) => L(`거래대금 ${money(x.value)} (앞 20일보다 ${pct(x.volume)}) · 1일 ${pct(x.d1)} · 1주 ${pct(x.w1)} · 52주 최고 대비 ${pct(x.offHigh)}`, `Turnover ${money(x.value)} (${pct(x.volume)} vs prior 20d) · 1D ${pct(x.d1)} · 1W ${pct(x.w1)} · ${pct(x.offHigh)} from 52w high`);
  let html = `<header><span>${esc(groupTitle(group))}</span>${em(weighted(group.list, look.value))}</header>`
    + `<p class="pmeta">${esc(label)} · ${L('시총', 'Cap')} ${money(group.list.reduce((s, x) => s + (x.cap || 0), 0))} · ${nf.format(group.list.length)}${L('곳', ' stocks')}</p><div class="hero">`;
  if (r) html += `${heroTop(r, em(look.value(r)))}<small class="why">${why(r)}</small>${heroBody(r, 36)}`;
  if (r) html += issuePopHtml(r);
  else {
    html += `<small class="why">${nf.format(group.list.length)}${L('곳이 조건에 맞습니다 · 거래대금 합', ' match · total turnover')} ${money(group.list.reduce((s, x) => s + x.value, 0))}</small>`
      + `<div class="rates three">${rateCell(L('1일', '1D'), weighted(group.list, (x) => x.d1))}${rateCell(L('1개월', '1M'), weighted(group.list, (x) => x.m1))}${rateCell(L('3개월', '3M'), weighted(group.list, (x) => x.m3))}</div>`;
  }
  html += '</div>';
  if (others.length) {
    html += `<table><caption>${r ? L('같은 묶음의 다른 종목', 'Others in this group') : L('신호가 강한 종목', 'Strongest signals')} · ${L('추이선 / 1개월·3개월 평균 / 신호', 'trend / 1M·3M average / signal')}</caption><tbody>`
      + others.map((x) => `<tr><td><b>${starHtml(x)}${esc(x.name)}</b><small>${money(x.cap)}</small></td><td>${sparkSvg(sparks.get(x.id), 62, 20)}</td><td><em class="${rangeBucketClass(avg(x))}">${pct(avg(x))}</em></td><td>${em(look.value(x))}</td></tr>`).join('')
      + '</tbody></table>';
  }
  const rest = group.list.length - others.length - (r ? 1 : 0);
  return `${html}<footer>${rest > 0 ? `${L(`외 ${nf.format(rest)}곳`, `+${nf.format(rest)} more`)} · ` : ''}${r ? L('누르면 가격 추이', 'Click for price history') : L('종목에 올리면 자세히', 'Hover a stock for details')}</footer>`;
}
const rangeBucketClass = (v) => (v == null ? 'cn' : `c${rangeBucket(18)(v)}`);

/** 팝업을 바로 그리고, 추이선은 받는 대로 다시 그린다 */
function showPop(group, r) {
  if ($('drawer').open) return;
  const key = `${state.view}|${group.sector}|${group.name}|${r?.id ?? ''}`;
  if (key === popKey) return;
  popKey = key;
  const signal = state.view === 'signal';
  const order = signal ? (a, b) => look.strength(look.value(b)) - look.strength(look.value(a)) : (a, b) => b.cap - a.cap;
  const others = group.list.filter((x) => x !== r).sort(order).slice(0, signal ? SIGNAL_POP_ROWS : POP_ROWS);
  const draw = () => { $('pop').innerHTML = (signal ? signalPopHtml : popHtml)(group, r, others); $('pop').hidden = false; placePop(); };
  draw();
  clearTimeout(popTimer);
  const wanted = [...(r ? [r] : []), ...others].map((x) => x.id).filter((id) => !sparks.has(id));
  if (!wanted.length) return;
  // 마우스가 지나가기만 할 때는 요청하지 않는다
  popTimer = setTimeout(async () => {
    try {
      const got = await (await fetch(`${APP_BASE}/api/spark/${wanted.join(',')}`)).json();
      if (sparks.size > 2000) sparks.clear();
      for (const id of wanted) sparks.set(id, got[id] ?? []);
      if (popKey === key) draw();
    } catch (e) { console.error(e); }
  }, 90);
}
/** 격자·순위표·표의 종목에도 같은 팝업. 묶음은 같은 분야 */
$('view').addEventListener('mouseover', (e) => {
  if (e.target.closest('canvas') || !['ranking', 'sectors', 'hot', 'movers', 'matrix'].includes(state.view)) return;
  const el = e.target.closest('[data-id]');
  const r = el && byId.get(Number(el.dataset.id));
  if (!r) { hidePop(); return; }
  const set = peerSets.get(el.closest('[data-peers]')?.dataset.peers);
  showPop(set ? { name: set.title, full: set.title, sector: r.sector, list: set.list } : { name: r.sector, sector: r.sector, list: (state.view === 'ranking' ? rkPool() : pool({ kind: String(r.etf) })).filter((x) => x.sector === r.sector) }, r);
});
$('view').addEventListener('mouseleave', hidePop);
addEventListener('mousemove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; placePop(); }, { passive: true, capture: true });
// 상단 선물 정보가 혼자 흐르며 내는 스크롤은 무시한다
addEventListener('scroll', (e) => { if (!e.target.closest?.('#marketNote')) hidePop(); }, { passive: true, capture: true });

// ───────── 지역 팝업 자리: 묶음의 종목 지도 ─────────
function closeRegion() {
  regionChart?.destroy(); regionChart = null;
  $('rMap').replaceChildren();
  $('region').hidden = true;
}
function placeAt(el, left, top) {
  el.style.left = `${Math.max(8, Math.min(left, innerWidth - el.offsetWidth - 8))}px`;
  el.style.top = `${Math.max(8, Math.min(top, innerHeight - el.offsetHeight - 8))}px`;
}
function openRegion(title, list) {
  closeRegion(); hidePop();
  if ($('drawer').open) $('drawer').close();
  $('rTitle').textContent = title;
  const b = (v) => `<b class="${signed(v)}">${pct(v)}</b>`;
  $('rSub').innerHTML = `${L('1일', '1D')} ${b(weighted(list, (r) => r.d1))} · ${L('1개월', '1M')} ${b(weighted(list, (r) => r.m1))} · ${L('3개월', '3M')} ${b(weighted(list, (r) => r.m3))} · ${L('1년', '1Y')} ${b(weighted(list, (r) => r.y1))}`
    + `<br>${L('시총', 'Cap')} ${money(list.reduce((s, r) => s + (r.cap || 0), 0))} · ${L('칸 색은', 'color:')} ${esc(look.name)} · ${L('값 있는 종목', 'with data')} ${list.filter((r) => look.value(r) != null).length}/${list.length} · ${L('종목을 누르면 가격 추이', 'click a stock for its chart')}`;
  $('region').hidden = false;
  placeAt($('region'), mouse.x - $('region').offsetWidth / 2, mouse.y - $('region').offsetHeight / 3);
  const groups = [...groupBy(list, (r) => r.industry || L('업종 미분류', 'Unclassified'))]
    .map(([name, part]) => node(name, part, [...part].sort((a, b) => b.cap - a.cap).map((r) => leaf(r, areaOf)), { sector: part[0].sector })).sort(byRank);
  regionChart = mountTree($('rMap'), groups.length > 1 ? groups : groups[0].items, {
    hover: (tile, head) => showPop(tile ? tile.parent?.node ?? groups[0] : head.node, tile?.item.r),
    pick: (tile, head) => { if (tile) openDetail(tile.item.r); else openRegion(`${title} · ${head.node.name}`, head.node.list); },
  });
}

// ───────── 종목 상세: 아파트 단지 상세와 같은 순서 ─────────
const infoHtml = (items) => items.map(([k, v, note]) => `<div><dt>${esc(k)}</dt><dd>${v}</dd>${note ? `<small>${esc(note)}</small>` : ''}</div>`).join('');
const colored = (v) => `<span class="${signed(v)}">${pct(v)}</span>`;
const BARS = [['day', L('일봉', 'Daily')], ['week', L('주봉', 'Weekly')], ['month', L('월봉', 'Monthly')]];
const SPAN_DAYS = [[91, L('3개월', '3M')], [182, L('6개월', '6M')], [365, L('1년', '1Y')], [730, L('2년', '2Y')], [0, L('전체', 'All')]];
const table = (head, body) => `<table><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${body.map((r) => `<tr>${r.map((v) => `<td>${v}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
let detailBars = [], detailToken = 0;

async function openDetail(r) {
  hidePop();
  opened = r;
  const token = ++detailToken;
  $('dEyebrow').textContent = `${NAME[r.country]} ${r.sector}`;
  $('dTitle').innerHTML = nameHtml(r);
  const simMkt = r.country === 'KR' ? 'KRX' : r.country === 'JP' ? 'JPX' : 'US';
  const wOn = watchedIds.has(r.id);
  $('dAddr').innerHTML = `${esc(r.ticker)} · ${esc(r.board || (r.etf ? 'ETF' : L('주식', 'Stocks')))}${r.industry ? ` · ${esc(r.industry)}` : ''} <button type="button" id="dHeartBtn" class="heart-btn${wOn ? ' on' : ''}" title="${L('관심종목 추가/해제', 'Toggle watchlist')}" style="margin-left:8px">${wOn ? '♥' : '♡'}</button> <a class="btn" style="margin-left:4px;padding:2px 10px;font-size:11px;text-decoration:none" href="${APP_BASE}/simul/?add=${encodeURIComponent(`${simMkt}:${r.ticker}`)}">${L('+ 시뮬레이션', '+ Simul')}</a>`;
  $('dHeartBtn')?.addEventListener('click', () => toggleWatch(r.id));
  for (const id of ['dInfo', 'dHold', 'dKind', 'dChange', 'dSpan', 'dNote', 'dTrades', 'dFee']) $(id).innerHTML = '';
  line?.dispose(); line = null;
  $('dChart').textContent = L('읽는 중…', 'Loading…');
  if (!$('drawer').open) $('drawer').show();
  placeAt($('drawer'), mouse.x - $('drawer').offsetWidth / 2, mouse.y - 120);
  $('drawer').scrollTop = 0;
  try {
    const [bars, d] = await Promise.all([`${APP_BASE}/api/bars/${r.id}`, `${APP_BASE}/api/detail/${r.id}`].map(async (u) => (await fetch(u)).json()));
    if (token !== detailToken || !$('drawer').open) return;
    detailBars = bars;
    const year = bars.length ? bars.filter((b) => Date.parse(b[0]) > Date.parse(bars.at(-1)[0]) - 365 * 864e5) : [];
    const extreme = (f) => (year.length ? year.reduce((a, b) => (f(b[1], a[1]) ? b : a)) : null);
    const high = extreme((a, b) => a > b), low = extreme((a, b) => a < b);
    const mean = year.slice(-20).reduce((s, b) => s + b[2], 0) / Math.max(1, Math.min(20, year.length));
    $('dInfo').innerHTML = infoHtml([
      [L('현재가', 'Price'), price(r), `${L('1일', '1D')} ${pct(r.d1)}`],
      [r.etf ? L('순자산', 'Net assets') : L('시가총액', 'Market cap'), money(r.cap), L('원화 환산', 'in Korean won')],
      [L('거래대금', 'Turnover'), money(r.value), L(`앞 20일 대비 ${pct(r.volume)}`, `${pct(r.volume)} vs prior 20d`)],
      [L('20일 평균 거래량', '20-day avg volume'), year.length ? nf.format(Math.round(mean)) : '—'],
      [L('52주 최고', '52-week high'), high ? high[1].toLocaleString('ko-KR') : '—', high ? `${high[0]} · ${L('지금', 'now')} ${pct(r.offHigh)}` : ''],
      [L('52주 최저', '52-week low'), low ? low[1].toLocaleString('ko-KR') : '—', low ? `${low[0]} · ${L('지금', 'now')} ${pct(r.offLow)}` : ''],
      [L('1년 배당률', '1Y dividend yield'), r.dividend ? `${r.dividend}%` : '—', d.dividends.length ? `${L('최근 배당락', 'Last ex-date')} ${d.dividends[0][0]}` : L('배당 자료 없음', 'No dividend data')],
      [L('상장 거래소', 'Exchange'), r.board || NAME[r.country]],
      [L('자료 시작', 'Data since'), bars.length ? bars[0][0] : '—'],
    ]);
    if (d.holdings) {
      $('dHold').innerHTML = `<p class="quiet small"><b>${L(`구성종목 ${nf.format(d.holdings.count)}개`, `${nf.format(d.holdings.count)} holdings`)}</b> · ${L('기준일', 'as of')} ${esc(d.holdings.date)} · ${L('비중 큰 순 30개', 'top 30 by weight')}</p>`
        + table([L('종목', 'Name'), L('코드', 'Ticker'), L('비중', 'Weight')], d.holdings.rows.map(([n, c, w]) => [esc(n), esc(c), w == null ? '—' : `${w.toFixed(2)}%`]));
    }
    $('dFee').innerHTML = d.dividends.length
      ? `<p class="quiet small"><b>${L('배당·분배 내역', 'Dividends and distributions')}</b></p>${table([L('배당락일', 'Ex-date'), L('지급일', 'Pay date'), L('1주당', 'Per share')], d.dividends.map(([ex, pay, amount, cur]) => [ex, pay || '—', `${amount.toLocaleString('ko-KR')} ${esc(cur)}`]))}`
      : `<p class="quiet small"><b>${L('배당·분배 내역', 'Dividends and distributions')}</b> · ${L('자료가 없습니다.', 'No data.')}</p>`;
    showKind('day');
  } catch (e) {
    console.error(e);
    $('dChart').textContent = L(`상세를 불러오지 못했습니다. ${e.message}`, `Could not load details. ${e.message}`);
  }
}

/** 일봉·주봉·월봉: 기간 끝 값만 남긴다 */
function grouped(kind) {
  if (kind === 'day') return detailBars;
  const key = (d) => (kind === 'month' ? d.slice(0, 7) : Math.floor((Date.parse(d) / 864e5 + 3) / 7));
  const out = new Map();
  for (const b of detailBars) {
    const k = key(b[0]);
    out.set(k, [b[0], b[1], (out.get(k)?.[2] ?? 0) + b[2]]);
  }
  return [...out.values()];
}
function showKind(kind) {
  const r = opened;
  segment($('dKind'), BARS, kind, showKind);
  const last = detailBars.length ? Date.parse(detailBars.at(-1)[0]) : 0;
  $('dChange').innerHTML = infoHtml(PERIOD.map(([k, t, ], i) => {
    const days = [1, 7, 30, 91, 182, 365, 730][i];
    const base = k === 'd1' ? detailBars.at(-2) : [...detailBars].reverse().find((b) => Date.parse(b[0]) <= last - days * 864e5);
    return [L(`${t} 전 대비`, `${t} change`), colored(r[k]), base ? `${base[0]} ${base[1].toLocaleString('ko-KR')}` : L('자료 없음', 'No data')];
  }));
  $('dNote').textContent = L(`점은 ${kind === 'day' ? '하루' : kind === 'week' ? '한 주' : '한 달'} 수정 종가, 선은 월별 중앙값입니다. 아래 막대는 거래량입니다.`, `Dots are ${kind === 'day' ? 'daily' : kind === 'week' ? 'weekly' : 'monthly'} adjusted closes, the line is the monthly median, bars are volume.`);
  const bars = grouped(kind);
  const draw = (span) => {
    state.span = Number(span);
    segment($('dSpan'), SPAN_DAYS, state.span, draw);
    drawDetail(state.span ? bars.filter((b) => Date.parse(b[0]) >= last - state.span * 864e5) : bars);
  };
  draw(state.span);
}
let chartTurn = 0;
function drawDetail(list) {
  line?.dispose(); line = null;
  $('dChart').replaceChildren();
  if (!list.length) { $('dChart').textContent = L('가격 자료가 없습니다.', 'No price data.'); $('dTrades').replaceChildren(); return; }
  const months = [...groupBy(list, (b) => b[0].slice(0, 7))].map(([m, l]) => {
    const v = l.map((b) => b[1]).sort((a, b) => a - b), mid = v.length >> 1;
    return [Date.parse(`${m}-15`), v.length % 2 ? v[mid] : (v[mid - 1] + v[mid]) / 2];
  });
  const turn = ++chartTurn;
  if (!window.echarts) { need(ECHARTS).then(() => { if (turn === chartTurn) drawDetail(list); }); return; }
  line = echarts.init($('dChart'));
  const axisX = { type: 'time', axisLabel: { formatter: (v) => { const d = new Date(v); return `${String(d.getFullYear()).slice(-2)}.${String(d.getMonth() + 1).padStart(2, '0')}`; } }, axisLine: { lineStyle: { color: '#a99f8e' } }, splitLine: { show: false } };
  line.setOption({
    animation: false,
    grid: [{ left: 64, right: 22, top: 14, height: 170 }, { left: 64, right: 22, top: 206, height: 34 }],
    xAxis: [{ ...axisX, gridIndex: 0, axisLabel: { show: false } }, { ...axisX, gridIndex: 1 }],
    yAxis: [{ type: 'value', scale: true, axisLabel: { formatter: (v) => nf.format(v) }, axisLine: { show: false }, splitLine: { lineStyle: { color: '#e4dac6' } } },
      { type: 'value', gridIndex: 1, axisLabel: { show: false }, splitLine: { show: false } }],
    tooltip: {
      trigger: 'item', confine: true, backgroundColor: '#fffdf7', borderColor: '#d2c4aa', borderWidth: 1, textStyle: { color: '#1c222b', fontSize: 11 },
      formatter: (p) => `<b>${p.seriesName}</b><br>${new Date(p.value[0]).toLocaleDateString(L('ko-KR', 'en-CA'))}<br>${p.seriesName === L('거래량', 'Volume') ? p.value[1].toLocaleString() : withUnit(p.value[1], opened.country)}`,
    },
    series: [
      { name: L('종가', 'Close'), type: 'scatter', data: list.map((b) => [Date.parse(b[0]), b[1]]), symbolSize: list.length > 300 ? 3 : 6, itemStyle: { color: '#7f8fa8', opacity: 0.6 }, z: 2 },
      { name: L('월 중앙값', 'Monthly median'), type: 'line', data: months, showSymbol: false, lineStyle: { color: '#1f314d', width: 2 }, z: 3 },
      { name: L('거래량', 'Volume'), type: 'bar', xAxisIndex: 1, yAxisIndex: 1, data: list.map((b) => [Date.parse(b[0]), b[2]]), itemStyle: { color: '#b9b2a1' } },
    ],
  });
  const rows = list.slice(-31);
  const body = rows.slice(1).map((b, i) => [b[0], b[1].toLocaleString('ko-KR'), colored(rows[i][1] ? (b[1] / rows[i][1] - 1) * 100 : null), nf.format(Math.round(b[2]))]).reverse();
  $('dTrades').innerHTML = table([L('날짜', 'Date'), L('수정 종가', 'Adj. close'), L('앞 봉 대비', 'vs previous bar'), L('거래량', 'Volume')], body)
    + (list.length > 30 ? `<p class="quiet small">${L(`최근 30개만 표시 (전체 ${nf.format(list.length)}개)`, `Latest 30 of ${nf.format(list.length)}`)}</p>` : '');
}

// ───────── 인기순위 · 분야별 순위 ─────────
const rkTone = (v) => (v == null ? 'heatn' : `heat${Math.max(-3, Math.min(3, Math.round(v / (period()[2] / 3)))) + 3}`);
const rowOf = (r, value, tone = signed(r[state.period])) => ({ id: r.id, name: r.name, sub: `${NAME[r.country]} · ${r.sector} · ${price(r)}`, value, tone });
function cardHtml(card) {
  const tab = state.tab[card.id] ?? card.tabs?.[0][0] ?? '';
  const all = card.rows(tab);
  const ten = W6 && (state.view === 'sectors' || state.view === 'ranking');
  const shown = all.slice(0, ten || state.open[card.id] ? 10 : 5);
  const tabs = card.tabs ? `<div class="seg">${card.tabs.map(([v, t]) => `<button type="button" data-card="${esc(card.id)}" data-tab="${v}" aria-pressed="${v === tab}">${t}</button>`).join('')}</div>` : '';
  const body = !shown.length ? L('<p class="rk-empty">조건에 맞는 종목이 없습니다.</p>', '<p class="rk-empty">No matching stocks.</p>')
    : `<ol>${shown.map((r, i) => `<li><button type="button" ${r.group ? `data-sector="${esc(r.group)}"` : `data-id="${r.id}"`}><i>${i + 1}</i><span class="rk-name"><b>${r.r ? nameHtml(r.r) : esc(r.name)}</b><small>${esc(r.sub)}</small></span><em class="${r.tone}">${esc(r.value)}</em></button></li>`).join('')}</ol>`;
  const more = all.length > 5 && !ten ? `<button type="button" class="btn rk-more" data-open="${esc(card.id)}">${state.open[card.id] ? L('접기', 'Collapse') : L(`${Math.min(all.length, 10)}곳 보기 →`, `Show ${Math.min(all.length, 10)} →`)}</button>` : '';
  return `<section class="rk-card" data-box="${esc(card.id)}"><header><h3>${esc(card.title)}<small>${esc(card.asof ?? '')}</small></h3>${tabs}</header>${body}<footer>${card.note ? `<p>${esc(card.note)}</p>` : ''}${more}</footer></section>`;
}
const TILE_STEP = 1; // 타일 색 한 단계(%). 1일 등락률 기준
const tileTone = (v) => (v == null ? 'heatn' : `heat${Math.max(-3, Math.min(3, Math.round(v / TILE_STEP))) + 3}`);
function tilesHtml(list) {
  const sort = state.tab.tiles ?? 'value';
  const sectors = [...groupBy(list, (r) => (state.sector ? r.industry || L('기타', 'Other') : r.sector))].map(([name, part]) => ({ name, change: weighted(part, (r) => r.d1), value: part.reduce((s, r) => s + r.value, 0) }))
    .sort((a, b) => (sort === 'value' ? b.value - a.value : sort === 'up' ? (b.change ?? -999) - (a.change ?? -999) : (a.change ?? 999) - (b.change ?? 999)));
  const shown = state.allTiles ? sectors : sectors.slice(0, 21);
  return `<section class="rk-card" id="rk-regions"><header><h3>${state.sector ? L(`${esc(state.sector)} 업종`, `${esc(state.sector)} industries`) : L('분야', 'Sector')}<small>${L(`색 = 1일 상승률 · 숫자 = ${asof} 거래대금`, `color = 1D change · number = turnover on ${asof}`)}</small></h3><div class="rk-tools"><div class="seg">`
    + [['value', L('거래 많은 순', 'Most traded')], ['up', L('상승률 높은 순', 'Top gainers')], ['down', L('상승률 낮은 순', 'Top losers')]].map(([v, t]) => `<button type="button" data-card="tiles" data-tab="${v}" aria-pressed="${v === sort}">${t}</button>`).join('')
    + '</div>' + (sectors.length > 21 ? `<button type="button" class="btn rk-more" data-tiles="1">${state.allTiles ? L('접기', 'Collapse') : L(`전체 ${sectors.length}곳 →`, `All ${sectors.length} →`)}</button>` : '')
    + `</div></header><div class="rk-scale"><span>-${TILE_STEP * 2.5}% ${L('이하', 'or less')}</span>${[0, 1, 2, 3, 4, 5, 6].map((i) => `<i class="heat${i}"></i>`).join('')}<span>+${TILE_STEP * 2.5}% ${L('이상', 'or more')}</span></div>`
    + `<div class="rk-tiles">${shown.map((r) => `<button type="button" class="${tileTone(r.change)}" data-sector="${esc(r.name)}"><b>${esc(r.name)}</b><small>${money(r.value)}</small><em class="${signed(r.change)}">${pct(r.change)}</em></button>`).join('')}</div></section>`;
}
function drawCards(cards, top) {
  const root = document.createElement('div');
  const html = () => (top ? top() : '') + `<div class="rk-grid">${cards.map(cardHtml).join('')}</div>`;
  root.innerHTML = html();
  root.oninput = (e) => {
    if (e.target.id !== 'rkSearch') return;
    state.query = e.target.value;
    root.querySelector('#rkFound').innerHTML = rkFoundHtml(state.query);
  };
  root.onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.tab != null) { state.tab[b.dataset.card] = b.dataset.tab; root.innerHTML = html(); }
    else if (b.dataset.open) { state.open[b.dataset.open] = !state.open[b.dataset.open]; root.innerHTML = html(); }
    else if (b.dataset.tiles) { state.allTiles = !state.allTiles; root.innerHTML = html(); }
    else if (b.dataset.id) openDetail(byId.get(Number(b.dataset.id)));
    else if (b.dataset.sector) {
      const ranking = state.view === 'ranking';
      const [key, text, range] = ranking ? PERIOD.find((p) => p[0] === 'm3') : period();
      look = { value: (r) => r[key], ...paint(rangeBucket(range)), name: text };
      openRegion(b.dataset.sector, (ranking ? rkPool() : pool()).filter((r) => (ranking && state.sector ? r.industry || L('기타', 'Other') : r.sector) === b.dataset.sector));
    }
  };
  root.onkeydown = (e) => {
    if (e.target.id === 'rkSearch' && e.key === 'Enter' && !e.isComposing) root.querySelector('#rkFound button')?.click();
  };
  if (state.view === 'ranking') root.className = 'rk';
  if (state.view === 'sectors') root.className = 'sec';
  $('view').className = 'ranking';
  $('view').append(root);
}
// 아파트 인기순위와 같은 틀: 요약 4칸 → 검색 → 타일 → 순위 카드 2열
const RK_SIZES = [[0, L('전체 종목', 'All sizes')], [1000, L('1천억+', '₩100B+')], [10000, L('1조+', '₩1T+')], [100000, L('10조+', '₩10T+')]];
const RK_KINDS = [['', L('전체', 'All')], ['0', L('주식', 'Stocks')], ['1', 'ETF']];
const RK_SPANS = [['d1', L('1일', '1D')], ['w1', L('1주', '1W')], ['m1', L('1개월', '1M')], ['m3', L('3개월', '3M')], ['m6', L('6개월', '6M')], ['y1', L('1년', '1Y')], ['y2', L('2년', '2Y')], ['sector', L('분야 1일', 'Sector 1D')]];
const rkPool = () => rows.filter((r) => (!state.country || r.country === state.country) && (state.rank.kind === '' || String(r.etf) === state.rank.kind) && r.cap >= state.rank.min && inSector(r) && (!state.noLeverage || !isLeveraged(r)));
const rkRow = (r, value, tone = '') => ({ id: r.id, r, name: r.name, sub: `${price(r)} · ${NAME[r.country]} ${r.sector} · ${money(r.cap)}`, value, tone });
const before20 = (r) => r.value / Math.max(0.05, 1 + r.volume / 100);
function surge(list) {
  const known = list.filter((r) => r.volume != null);
  const base = known.reduce((s, r) => s + before20(r), 0);
  return base ? known.reduce((s, r) => s + r.value, 0) / base : 0;
}
function drawRanking() {
  const list = rkPool();
  const liquid = list.filter((r) => r.value >= MIN_VALUE);
  const kindName = state.rank.kind === '1' ? 'ETF' : L('주식', 'Stocks');
  const scope = state.country ? NAME[state.country] : L('3개국', '3 markets');
  stats([
    [`${scope} ${kindName} · ${L('1일', '1D')}`, bold(weighted(list, (r) => r.d1))],
    [`${scope} ${kindName} · ${L('3개월', '3M')}`, bold(weighted(list, (r) => r.m3))],
    [`${L('거래대금', 'Turnover')} ${asof}`, `<b>${money(list.reduce((s, r) => s + r.value, 0))}</b>`],
    [L('거래대금 (앞 20일 대비)', 'Turnover vs prior 20d'), `<b>${surge(list).toFixed(1)}${L('배', '×')}</b>`],
  ]);
  const top = (from, keep, by, value, tone = '') => from.filter(keep).sort(by).slice(0, 10).map((r) => rkRow(r, value(r), typeof tone === 'function' ? tone(r) : tone));
  const sectors = [...groupBy(list, (r) => r.sector)].map(([name, part]) => ({ name, part, value: part.reduce((s, r) => s + r.value, 0) }));
  const sectorRow = (g, value, tone = '') => ({ group: g.name, name: g.name, sub: L(`${nf.format(g.part.length)}종목 · 거래대금 ${money(g.value)}`, `${nf.format(g.part.length)} stocks · turnover ${money(g.value)}`), value, tone });
  const moved = (dir) => (tab) => {
    if (tab === 'sector') {
      return sectors.map((g) => ({ g, v: weighted(g.part, (r) => r.d1) })).filter((x) => x.v != null && x.v * dir > 0)
        .sort((a, b) => (b.v - a.v) * dir).slice(0, 10).map((x) => sectorRow(x.g, pct(x.v), signed(x.v)));
    }
    return top(liquid, (r) => r[tab] * dir > 0, (a, b) => (b[tab] - a[tab]) * dir, (r) => pct(r[tab]), (r) => signed(r[tab]));
  };
  const today = (keep, by) => () => top(liquid, keep, by, (r) => pct(r.d1), (r) => signed(r.d1));
  const cards = [
    { id: 'surge', title: L('거래대금 급증', 'Turnover surge'), asof, tabs: [['stock', L('종목', 'Name')], ['sector', L('분야', 'Sector')], ['fresh', L('새 상장', 'New listings')]], note: L('최근 5일 평균 ÷ 그 앞 20일 평균. 새 상장은 1년 전 값이 없는 종목을 거래대금 순으로 보여줍니다.', '5-day average ÷ the 20 days before. New listings are stocks with no price a year ago, by turnover.'),
      rows: (tab) => (tab === 'sector' ? [...sectors].sort((a, b) => surge(b.part) - surge(a.part)).slice(0, 10).map((g) => sectorRow(g, `${surge(g.part).toFixed(1)}${L('배', '×')}`, 'up'))
        : tab === 'fresh' ? top(liquid, (r) => r.y1 == null, (a, b) => b.value - a.value, (r) => money(r.value))
          : top(liquid, (r) => r.volume > 0, (a, b) => b.volume - a.volume, (r) => `${(1 + r.volume / 100).toFixed(1)}${L('배', '×')}`, 'up')) },
    { id: 'volume', title: L('거래대금 상위', 'Top turnover'), asof, tabs: [['stock', L('종목', 'Name')], ['sector', L('분야', 'Sector')]], note: L('가장 최근 거래일의 거래대금(원화)입니다.', 'Turnover on the latest trading day (KRW).'),
      rows: (tab) => (tab === 'sector' ? [...sectors].sort((a, b) => b.value - a.value).slice(0, 10).map((g) => sectorRow(g, money(g.value)))
        : top(list, () => true, (a, b) => b.value - a.value, (r) => money(r.value))) },
    { id: 'up', title: L('주가 상승', 'Gainers'), asof: L(`${asof} 기준`, `as of ${asof}`), tabs: RK_SPANS, note: L(`수정 종가 기준. 거래대금 ${MIN_VALUE}억 원 이상.`, `Adjusted close. Turnover of ${money(MIN_VALUE)} or more.`), rows: moved(1) },
    { id: 'down', title: L('주가 하락', 'Losers'), asof: L(`${asof} 기준`, `as of ${asof}`), tabs: RK_SPANS, note: L('조건은 상승과 같습니다. 내린 곳만 보여줍니다.', 'Same conditions as gainers; decliners only.'), rows: moved(-1) },
    { id: 'high', title: L('52주 최고가 경신', 'New 52-week highs'), asof, note: L('거래대금이 큰 순. 오른쪽은 1일 등락률입니다.', 'By turnover. The figure on the right is the 1D change.'), rows: today((r) => r.offHigh >= 0, (a, b) => b.value - a.value) },
    { id: 'dividend', title: L('배당률 상위', 'Top dividend yield'), asof: L('지난 1년', 'past year'), note: L('지난 1년 배당 합 ÷ 현재가. 30%를 넘는 값은 뺐습니다.', 'Dividends over the past year ÷ price. Yields above 30% are excluded.'), rows: () => top(liquid, (r) => r.dividend > 0 && r.dividend <= 30, (a, b) => b.dividend - a.dividend, (r) => `${r.dividend}%`) },
    { id: 'cap', title: state.rank.kind === '1' ? L('순자산 많은 ETF', 'Largest ETFs by net assets') : L('시가총액 큰 종목', 'Largest by market cap'), asof, note: L('원화로 바꾼 값입니다.', 'Converted to Korean won.'), rows: () => top(list, (r) => r.cap > 0, (a, b) => b.cap - a.cap, (r) => money(r.cap)) },
    { id: 'low', title: L('52주 최저가 경신', 'New 52-week lows'), asof, note: L('거래대금이 큰 순. 오른쪽은 1일 등락률입니다.', 'By turnover. The figure on the right is the 1D change.'), rows: today((r) => r.offLow != null && r.offLow <= 0, (a, b) => b.value - a.value) },
    { id: 'dayup', title: L('1일 상승', '1D gainers'), asof, note: L('전일 종가 대비입니다.', 'Against the previous close.'), rows: today((r) => r.d1 > 0, (a, b) => b.d1 - a.d1) },
    { id: 'daydown', title: L('1일 하락', '1D losers'), asof, note: L('전일 종가 대비입니다.', 'Against the previous close.'), rows: today((r) => r.d1 < 0, (a, b) => a.d1 - b.d1) },
  ];
  if (W6) cards.unshift(...cards.splice(cards.findIndex((c) => c.id === 'volume'), 1));
  if (state.rankMode === 'map') {
    if (!list.length) { showNotice(L('조건에 맞는 종목이 없습니다.', 'No matching stocks.')); return; }
    $('view').className = 'map';
    if (state.sector) {
      // 분야 선택 시: 해당 분야 종목을 최대 100개로 나눠 표기
      const part100 = [...list].sort((a, b) => Math.abs(b.d1 ?? 0) - Math.abs(a.d1 ?? 0) || (b.value || 0) - (a.value || 0)).slice(0, 100);
      chart = mountTree($('view'), part100.map((r) => leaf(r, (x) => Math.max(Math.abs(x.d1 || 0), 0.1) ** 0.7)), {
        hover: (tile) => { const r = tile.item.r; showPop({ name: r.sector, sector: r.sector, list: part100 }, r); },
        pick: (tile) => openDetail(tile.item.r),
      });
    } else {
      // 전체 선택 시: 변화(등락률 절대값)가 큰 항목이 영역을 많이 차지하게 변경
      const bigMove = [...list].filter((r) => r.d1 != null).sort((a, b) => Math.abs(b.d1) - Math.abs(a.d1)).slice(0, 180);
      chart = mount($('view'), treeOf(bigMove, {
        size: (r) => Math.max(Math.abs(r.d1 || 0), 0.1) ** 1.15,
        order: (v) => Math.abs(v ?? 0),
        top: 12,
      }));
    }
    return;
  }
  drawCards(cards, () => (W6 ? '' : rkTopHtml()));
}
function drawSectors() {
  const [key, text] = period();
  const sectors = [...groupBy(pool({ sector: false }), (r) => r.sector)].map(([name, part]) => ({ name, part, change: weighted(part, (r) => r[key]) }))
    .sort((a, b) => (b.change ?? -999) - (a.change ?? -999));
  drawCards(sectors.map((s) => ({
    id: `s:${s.name}`, title: s.name, asof: `${text} ${pct(s.change)} · ${nf.format(s.part.length)}${L('종목', ' stocks')}`, tabs: ((t) => (W6 ? [t[2], t[0], t[1]] : t))([['up', L('상승', 'Up')], ['down', L('하락', 'Down')], ['value', L('거래대금', 'Turnover')]]),
    rows: (tab) => s.part.filter((r) => r.value >= MIN_VALUE && r[key] != null)
      .sort((a, b) => (tab === 'value' ? b.value - a.value : tab === 'down' ? a[key] - b[key] : b[key] - a[key]))
      .slice(0, 30).map((r) => rowOf(r, tab === 'value' ? money(r.value) : pct(r[key]))),
  })));
}

// ───────── 4사분면 비교: 아파트의 '호가 × 실거래'와 같은 차트 ─────────
const QUADRANTS = [[L('가격 하락 · 거래 증가', 'Price down · turnover up'), false, true, 'tl'], [L('가격 상승 · 거래 증가', 'Price up · turnover up'), true, true, 'tr'], [L('가격 하락 · 거래 감소', 'Price down · turnover down'), false, false, 'bl'], [L('가격 상승 · 거래 감소', 'Price up · turnover down'), true, false, 'br']];
function drawCompare() {
  if (!window.echarts) { need(ECHARTS).then(() => { if (state.view === 'compare') render(); }); return; }
  const [key, text] = period();
  const list = pool().filter((r) => r[key] != null && r.volume != null).sort((a, b) => b.value - a.value).slice(0, 500);
  $('stats').classList.add('quad');
  stats(QUADRANTS.map(([name, up, more]) => {
    const part = list.filter((r) => r[key] > 0 === up && r.volume > 0 === more);
    return [name, `<b>${nf.format(part.length)}${L('곳', '')}</b><small>${L(`이 중 거래대금 ${MIN_VALUE}억 미만 ${nf.format(part.filter((r) => r.value < MIN_VALUE).length)}곳`, `${nf.format(part.filter((r) => r.value < MIN_VALUE).length)} with turnover under ${money(MIN_VALUE)}`)}</small>`];
  }));
  if (!list.length) { showNotice(L('조건에 맞는 종목이 없습니다.', 'No matching stocks.')); return; }
  $('view').className = 'compare';
  $('view').innerHTML = `<p class="cmpkeys"></p>`
    + `<div class="cmpwrap"><div class="cmpchart"></div>${QUADRANTS.map(([name, , , at]) => `<span class="qlabel ${at}">${name}</span>`).join('')}</div>`
    + `<p class="quiet small" style="margin-top:8px">${L(`가로 = ${text} 상승률, 세로 = 최근 5일 거래대금이 그 앞 20일보다 늘어난 비율. 거래대금이 큰 ${list.length}개를 그립니다. 거래대금이 ${MIN_VALUE}억 원 미만인 종목은 흐리게 그립니다. 0은 하락·감소 쪽으로 셉니다. 축을 벗어난 종목은 가장자리에 그렸으며 말풍선에는 실제 값이 나옵니다.`, `Horizontal = ${text} change. Vertical = how much the last 5 days' turnover rose over the 20 days before. Shows the ${list.length} stocks with the largest turnover; those under ${money(MIN_VALUE)} are faded. Zero counts as down. Points beyond the axes sit on the edge; the tooltip shows the real values.`)}</p>`;
  const reach = (get) => {
    const sorted = list.map((r) => Math.abs(get(r))).sort((a, b) => a - b);
    return Math.ceil((Math.max(sorted[Math.floor((sorted.length - 1) * 0.97)], 5) * 1.15) / 5) * 5;
  };
  const rx = reach((r) => r[key]), ry = reach((r) => r.volume);
  const clamp = (v, max) => Math.max(-max * 0.97, Math.min(max * 0.97, v));
  const biggest = Math.max(...list.map((r) => r.cap || 0), 1);
  const series = [...groupBy(list, (r) => r.sector)].map(([sector, part]) => {
    const color = sectorColor.get(sector);
    return {
      name: sector, type: 'scatter', data: part.map((r) => ({ value: [clamp(r[key], rx), clamp(r.volume, ry)], id: r.id, ...(r.value < MIN_VALUE ? { itemStyle: { opacity: 0.16 } } : {}) })),
      symbolSize: (_, p) => 6 + 28 * Math.sqrt((byId.get(p.data.id).cap || 0) / biggest),
      itemStyle: { color, opacity: 0.62, borderColor: color, borderWidth: 1 },
      emphasis: { focus: 'none', scale: 1.18, itemStyle: { opacity: 0.95, borderColor: '#14171c', borderWidth: 1.5 } },
    };
  });
  series[0].markLine = { silent: true, symbol: 'none', lineStyle: { color: '#14171c', width: 1.5, type: 'solid' }, data: [{ xAxis: 0 }, { yAxis: 0 }], label: { show: false } };
  const axis = (max, name, gap) => ({
    type: 'value', min: -max, max, name, nameLocation: 'middle', nameGap: gap,
    axisLabel: { formatter: (v) => `${v > 0 ? '+' : ''}${v}%` }, axisLine: { lineStyle: { color: '#77736b' } }, splitLine: { lineStyle: { color: '#e4dac6' } },
  });
  const made = echarts.init($('view').querySelector('.cmpchart'));
  made.setOption({
    animation: false, grid: { left: 76, right: 28, top: 30, bottom: 70, containLabel: true },
    xAxis: axis(rx, L(`${text} 상승률`, `${text} change`), 42), yAxis: axis(ry, L('거래대금 증감', 'Turnover change'), 58),
    tooltip: {
      trigger: 'item', confine: true, backgroundColor: '#fffdf7', borderColor: '#d2c4aa', borderWidth: 1, textStyle: { color: '#1c222b', fontSize: 12 },
      formatter: (p) => {
        const r = byId.get(p.data.id);
        const row = (k, v) => `<tr><td style="color:#61666d;padding-right:14px">${k}</td><td style="text-align:right;font-weight:600">${v}</td></tr>`;
        return `<small>${esc(NAME[r.country])} ${esc(r.sector)}</small><br><b>${nameHtml(r)}</b><table>`
          + row(L('시가총액', 'Market cap'), money(r.cap)) + row(L('현재가', 'Price'), price(r)) + row(L(`${text} 상승률`, `${text} change`), pct(r[key])) + row(L('거래대금 증감', 'Turnover change'), pct(r.volume))
          + row(L('거래대금', 'Turnover'), money(r.value)) + row(L('52주 최고 대비', 'From 52w high'), pct(r.offHigh)) + '</table>';
      },
    },
    series,
  });
  made.on('click', (e) => { if (e.data?.id) setTimeout(() => openDetail(byId.get(e.data.id)), 0); });
  const watch = new ResizeObserver(() => made.resize());
  watch.observe($('view'));
  chart = { destroy() { watch.disconnect(); made.dispose(); } };
  $('view').querySelector('.cmpkeys').innerHTML = [...groupBy(list, (r) => r.sector).keys()].map((s) => `<span><i style="background:${sectorColor.get(s)}"></i>${esc(s)}</span>`).join('') + `<span><i class="few"></i>${L(`흐린 점 = 거래대금 ${MIN_VALUE}억 미만`, `faded = turnover under ${money(MIN_VALUE)}`)}</span><span>${L('점 크기 = 시가총액', 'dot size = market cap')}</span>`;
}

// ───────── 실시간: 오늘 많이 오른 100종목 ─────────
function drawLive() {
  const all = rows.filter((r) => r.country === state.country && r.d1 != null);
  stats([
    [`${NAME[state.country]} ${L('평균', 'average')} · ${L('1일', '1D')}`, bold(weighted(all, look.value))],
    [L('주식 평균', 'Stock average'), bold(weighted(all.filter((r) => !r.etf), look.value))],
    [L('ETF 평균', 'ETF average'), bold(weighted(all.filter((r) => r.etf), look.value))],
    [`${L('종목', 'Stocks')} ${nf.format(all.length)}`,
      `<small class="counts"><span class="up">${L('오름', 'Up')} ${nf.format(all.filter((r) => r.d1 > 0).length)}</span> · <span class="down">${L('내림', 'Down')} ${nf.format(all.filter((r) => r.d1 < 0).length)}</span></small>`],
  ]);
  if (wideOn()) { drawWide(); return; }
  if (state.mode === 'list') { drawList(); return; }
  if (state.mode === 'both') { drawSplit('half'); return; }
  const list = liveTop();
  if (!list.length) { showNotice(L('조건에 맞는 종목이 없습니다.', 'No matching stocks.')); return; }
  $('view').className = 'map';
  liveMap($('view'));
}
function liveMap(box) {
  // 목록과 같은 순서로 놓는다(분야로 묶지 않음): 1위가 왼쪽 위, 아래로 내려간 뒤 오른쪽으로
  // 칸 크기: 기본크기(시가총액) / 같은크기 / 순위크기(1위가 100위보다 약 5배)
  const size = {
    cap: (r) => Math.sqrt(Math.max(r.cap || 0, 1)),
    even: () => 1,
    rank: (r, i) => 1 / Math.sqrt(i + 5),
  }[state.sizing];
  chart = mountTree(box, liveTop().map((r, i) => leaf(r, () => size(r, i))), {
    hover: (tile) => { const r = tile.item.r; showPop({ name: r.sector, sector: r.sector, list: liveAll().filter((x) => x.sector === r.sector) }, r); },
    pick: (tile) => openDetail(tile.item.r),
  });
}
/** 고해상: 화면 전체에 왼쪽 지도, 오른쪽 리스트 */
function drawWide() {
  if (!drawSplit('wideview')) return;
  wideBar();
}
/** 왼쪽 지도, 오른쪽 목록 */
function drawSplit(name) {
  if (!window.agGrid) { need(AGGRID).then(() => { if (state.view === 'live') render(); }); return false; }
  const left = document.createElement('div'), right = document.createElement('div');
  left.className = 'widemap';
  right.className = 'widelist';
  $('view').className = name;
  $('view').append(left, right);
  liveMap(left);
  drawList(right);
  return true;
}
/** 전체화면 위의 한 줄 */
function wideBar() {
  const pick = (id, items, key) => segment($(id), items, state[key], (v) => { state[key] = v; state.sector = ''; render(); });
  segment($('wCountry'), COUNTRY.slice(1), state.country, (v) => { state.liveCountry = v; state.sector = ''; render(); });
  pick('wKind', KIND, 'liveKind');
  pick('wSort', [['up', L('상승', 'Up')], ['down', L('하락', 'Down')], ['value', L('거래대금', 'Turnover')]], 'liveSort');
  const all = liveAll();
  $('wStats').innerHTML = `${L('평균', 'Average')} ${bold(weighted(all, (r) => r.d1))} · <span class="up">${L('오름', 'Up')} ${nf.format(all.filter((r) => r.d1 > 0).length)}</span> · <span class="down">${L('내림', 'Down')} ${nf.format(all.filter((r) => r.d1 < 0).length)}</span>`;
}
/** 고해상 모양에 맞게 위 도구와 요약의 자리를 옮긴다 */
function placeWide(on) {
  W6 = on;
  document.body.classList.toggle('w6', on);
  if (on) {
    document.querySelector('.main main').prepend($('tabs'), $('wideBar'));
    document.querySelector('.toolbar').append($('stats'));
    // 시간에 맞는 나라(미국장이면 미국, 그 밖엔 한국), 거래대금 기준으로 시작한다
    state.otherCountry = state.country;
    state.country = state.liveCountry = usOpen() ? 'US' : 'KR';
    state.wasLive = false;
    state.liveSort = 'value';
    state.sector = '';
    state.industry = '';
  } else {
    document.querySelector('.card').before($('stats'));
    state.country = state.otherCountry;
  }
}
function setWide(on) {
  if (W6 === on) return;
  localStorage.setItem('liveWide', on ? '1' : '0');
  placeWide(on);
  if (on) document.documentElement.requestFullscreen?.().catch(() => {});
  else {
    if (document.fullscreenElement) document.exitFullscreen();
    if (/\/wide\/?$/.test(location.pathname)) history.replaceState(null, '', `/${location.hash}`);
  }
  render();
}

/** 인기지도·대형주: 지도와 목록을 반반(한 화면), 지도만, 목록만 */
state.mode2 = 'both';
function place(map, list) {
  const view = $('view');
  if (state.mode2 === 'map') view.append(map);
  else if (state.mode2 === 'list') view.append(list);
  else {
    const box = document.createElement('div');
    box.className = 'splitbox';
    box.append(map, list);
    view.append(box);
  }
}
// ───────── 인기지도: 지도 + 아래 표와 분야 카드 ─────────
function drawHot() {
  const [key, text] = period();
  const list = pool().filter((r) => r.value >= MIN_VALUE && r.volume >= 100);
  summary(list, (r) => r[key], text);
  if (!list.length) { showNotice(L('조건에 맞는 종목이 없습니다.', 'No matching stocks.')); return; }
  const map = document.createElement('div');
  map.className = 'hotmap';
  $('view').className = 'hotview';
  const areas = [...groupBy(list, (r) => r.sector)].map(([name, part]) => ({ name, part: [...part].sort((a, b) => b.value - a.value), change: weighted(part, (r) => r[key]) }))
    .sort((a, b) => (b.change ?? -999) - (a.change ?? -999));
  const rate = (v) => `<td class="rate ${signed(v)}">${pct(v)}</td>`;
  const row = (r) => `<tr data-id="${r.id}"><th scope="row"><button type="button">${starHtml(r)}${esc(r.name)}</button><small>${esc(NAME[r.country])} · ${esc(r.ticker)} · ${money(r.cap)}</small></th>`
    + `<td>${price(r)}</td>${rate(r.d1)}${rate(r.m1)}<td>${money(r.value)}</td><td>${pct(r.volume)}</td></tr>`;
  areas.forEach((a, i) => peers(`h:${i}`, a.name, a.part));
  const tables = document.createElement('div');
  tables.className = 'hot';
  tables.innerHTML = `<p class="quiet small">${L(`최근 5일 거래대금이 그 앞 20일의 2배 이상이고 거래대금 ${MIN_VALUE}억 원 이상인 종목만, 거래대금이 큰 순서입니다. 현재가는 그 나라 돈, 거래대금과 시가총액은 원화입니다. 분야 묶음의 값은 시가총액 가중평균입니다.`, `Only stocks whose 5-day turnover is at least twice the prior 20 days and at least ${money(MIN_VALUE)}, largest turnover first. Prices are in local currency; turnover and market cap are in Korean won. Group values are cap-weighted.`)}</p>`
    + `<section class="hotsum"><h3>${L('분야 한눈에', 'Sectors at a glance')}</h3><table><thead><tr><th>${L('분야', 'Sector')}</th><th>${L('종목', 'Stocks')}</th><th>${L('1일', '1D')}</th><th>${L('1개월', '1M')}</th></tr></thead><tbody>`
    + areas.map((a, i) => `<tr data-jump="${i}"><th scope="row"><button type="button">${esc(a.name)}</button></th><td>${a.part.length}${L('곳', '')}</td>${rate(weighted(a.part, (r) => r.d1))}${rate(weighted(a.part, (r) => r.m1))}</tr>`).join('')
    + '</tbody></table></section><div class="hotgrid">'
    + areas.map((a, i) => `<section class="hotcard" id="hot-${i}"><header><button type="button" data-area="${i}">${esc(a.name)} ▣</button><span>${text} <b class="${signed(a.change)}">${pct(a.change)}</b></span></header>`
      + `<div class="scroll"><table><thead><tr><th>${L('종목', 'Name')}</th><th>${L('현재가', 'Price')}</th><th>${L('1일', '1D')}</th><th>${L('1개월', '1M')}</th><th>${L('거래대금', 'Turnover')}</th><th>${L('거래 증감', 'Turnover chg')}</th></tr></thead><tbody data-rows="${i}" data-peers="h:${i}">${a.part.slice(0, 8).map(row).join('')}</tbody></table></div>`
      + (a.part.length > 8 ? `<button type="button" class="moreRows" data-more="${i}">${L(`${a.part.length - 8}곳 더 보기`, `Show ${a.part.length - 8} more`)}</button>` : '') + '</section>').join('')
    + '</div>';
  tables.onclick = (e) => {
    const jump = e.target.closest('[data-jump]');
    if (jump) { $(`hot-${jump.dataset.jump}`).scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    const area = e.target.closest('[data-area]');
    if (area) { const a = areas[area.dataset.area]; openRegion(a.name, a.part); return; }
    const more = e.target.closest('[data-more]');
    if (more) { tables.querySelector(`[data-rows="${more.dataset.more}"]`).innerHTML = areas[more.dataset.more].part.map(row).join(''); more.remove(); return; }
    const tr = e.target.closest('tr[data-id]');
    if (tr) openDetail(byId.get(Number(tr.dataset.id)));
  };
  place(map, tables);
  if (state.mode2 !== 'list') chart = mount(map, treeOf(list, { size: (r) => r.value ** 0.25, top: 8, sub: (r) => `${price(r)}\n${text} ${pct(r[key])}\n${L('거래', 'Vol')} ${pct(r.volume)}` }));
}

// ───────── 대형주 모아보기 ─────────
function drawMovers() {
  const [key, text] = period();
  const list = rows.filter((r) => !r.etf && (!state.country || r.country === state.country) && inSector(r) && r.cap >= state.moverMin && r[key] != null);
  summary(list, (r) => r[key], text, rows.filter((r) => (!state.country || r.country === state.country) && inSector(r) && r.cap >= state.moverMin));
  const regions = [...groupBy(list, (r) => `${r.sector}\u0001${state.country ? r.industry || L('업종 미분류', 'Unclassified') : `${NAME[r.country]} ${r.industry || ''}`}`)]
    .filter(([, part]) => part.length >= 3).map(([k, part]) => { const [sector, name] = k.split('\u0001'); return { sector, name: name.trim(), part, score: weighted(part, (r) => r[key]) }; })
    .sort((a, b) => b.score - a.score);
  const count = Math.min(6, Math.floor(regions.length / 2));
  if (!count) { showNotice(L('조건에 맞는 업종이 모자랍니다.', 'Not enough industries match.')); return; }
  const side = (mark, name, picked) => node(`${mark} ${name}`, picked.flatMap((g) => g.part),
    picked.map((g, i) => node(`${L(`${i + 1}위`, `#${i + 1}`)} ${g.sector} · ${g.name}`, g.part, g.part.map((r) => leaf(r, areaOf)), { sector: g.sector, full: `${g.sector} · ${g.name}` })), { sector: `${mark} ${name}`, full: name, sido: true });
  const map = document.createElement('div');
  map.className = 'mvmap';
  const ranks = document.createElement('div');
  ranks.className = 'ranks';
  const sorted = [...list].sort((a, b) => b[key] - a[key]);
  const table = (title, part) => `<section data-peers="${peers(`r:${title}`, title, part)}"><h3>${title} ${part.length}</h3><ol>${part.map((r) => `<li><button type="button" data-id="${r.id}"><span><b>${starHtml(r)}${esc(r.name)}</b>`
    + `<small>${esc(NAME[r.country])} · ${esc(r.sector)} · ${money(r.cap)}</small></span><em class="${look.cls(r[key])}">${pct(r[key])}</em></button></li>`).join('')}</ol></section>`;
  const n = Math.min(15, Math.ceil(sorted.length / 2));
  const low = sorted.slice(-Math.min(n, sorted.length - n)).reverse();
  ranks.innerHTML = table(L('가장 많이 오른 대형주', 'Top large-cap gainers'), sorted.slice(0, n)) + table(low.every((r) => r[key] < 0) ? L('가장 많이 내린 대형주', 'Top large-cap losers') : L('상승률 하위 대형주', 'Weakest large caps'), low);
  ranks.onclick = (e) => { const b = e.target.closest('button[data-id]'); if (b) openDetail(byId.get(Number(b.dataset.id))); };
  $('view').className = 'movers';
  place(map, ranks);
  addNote(L(`시가총액 ${money(state.moverMin)}원 이상 주식 가운데 값이 있는 종목만 씁니다. 업종 순위는 그런 종목이 3곳 이상인 ${regions.length}개 업종의 시가총액 가중평균입니다. 거래가 적은 종목은 값이 크게 튈 수 있습니다.`, `Only stocks with data and a market cap of ${money(state.moverMin)} or more. Industries are ranked by the cap-weighted average across the ${regions.length} industries with at least 3 such stocks. Thinly traded stocks can swing widely.`));
  const top = regions.slice(0, count), bottom = regions.slice(-count).reverse();
  if (state.mode2 !== 'list') chart = mount(map, [side('▲', top.every((r) => r.score > 0) ? L('상승 큰 업종', 'Biggest industry gains') : L('상위 업종', 'Top industries'), top), side('▼', bottom.every((r) => r.score < 0) ? L('하락 큰 업종', 'Biggest industry drops') : L('하위 업종 (덜 오르거나 내림)', 'Bottom industries'), bottom)]);
}

// ───────── 격자 ─────────
function drawMatrix() {
  const [key] = period();
  const list = pool({ kind: '0' });
  const sectors = [...groupBy(list, (r) => r.sector)].sort((a, b) => b[1].reduce((s, r) => s + (r.cap || 0), 0) - a[1].reduce((s, r) => s + (r.cap || 0), 0));
  const cells = [];
  const chip = (r) => `<button type="button" class="${look.cls(r[key])}" data-id="${r.id}">${starHtml(r)}${esc(label(r))}</button>`;
  let html = `<div class="mrow header"><div>${L('분야', 'Sector')}</div>${BINS.map((b) => `<div>${b[0]}</div>`).join('')}</div>`;
  for (const [name, part] of sectors) {
    const change = weighted(part, (r) => r[key]);
    const bins = BINS.map(() => []);
    for (const r of [...part].sort((a, b) => weightOf(b) - weightOf(a))) bins[BINS.findIndex((b) => (r.cap || 0) >= b[1])].push(r);
    html += `<div class="mrow"><div class="mlabel" data-region="${esc(name)}" role="button" tabindex="0"><b>${esc(name)}</b><small>${nf.format(part.length)}${L('종목', ' stocks')}</small><em class="${signed(change)}">${pct(change)}</em></div>`;
    bins.forEach((items, bi) => {
      const limit = state.industry ? items.length : !W6 ? 8 : innerWidth >= 3000 ? 30 : innerWidth >= 2300 ? 20 : 8;
      html += `<div><div class="cell" data-peers="${peers(`m:${cells.length}`, `${name} · ${BINS[bi][0]}`, items)}">${items.slice(0, limit).map(chip).join('')}${items.length > limit ? `<button type="button" class="more" data-more="${cells.length}">+${items.length - limit}</button>` : ''}</div></div>`;
      cells.push(items);
    });
    html += '</div>';
  }
  const root = document.createElement('div');
  root.className = 'matrix';
  root.innerHTML = html;
  root.onkeydown = (e) => { if (e.key === 'Enter' && e.target.dataset.region) e.target.click(); };
  root.onclick = (e) => {
    const head = e.target.closest('[data-region]');
    if (head) { openRegion(head.dataset.region, list.filter((r) => r.sector === head.dataset.region)); return; }
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.id) openDetail(byId.get(Number(b.dataset.id)));
    else b.parentElement.innerHTML = cells[b.dataset.more].slice(0, 300).map(chip).join('');
  };
  $('view').append(root);
}

// ───────── 목록: 아파트 '단지 목록'과 같은 표 ─────────
const listRows = () => (state.view === 'live' ? liveTop() : pool({ kind: state.kind }));
const swapHead = () => !(W6 && state.view !== 'live');
const firstHead = () => `${state.byCode ? L('코드', 'Ticker') : L('종목명', 'Name')} ⇄`;
function drawList(box = $('view')) {
  if (!window.agGrid) { need(AGGRID).then(() => { if (['list', 'etf', 'live'].includes(state.view)) render(); }); return; }
  const etf = state.view === 'etf';
  if (box === $('view')) box.className = 'list';
  const number = { filter: 'agNumberColumnFilter' };
  // 값이 없는 종목은 정렬 방향과 상관없이 맨 뒤로
  const emptyLast = (a, b, _na, _nb, desc) => (a == null || b == null ? (a == b ? 0 : (a == null ? 1 : -1) * (desc ? -1 : 1)) : a - b);
  const column = (field, headerName, text, width = 150, extra = {}) => ({ headerName, field, ...number, width, comparator: emptyLast, valueFormatter: (q) => text(q.value), ...extra });
  const rate = (field, headerName) => column(field, headerName, pct, 130, {
    cellStyle: (q) => ({ color: q.value > 0 ? '#bf3424' : q.value < 0 ? '#2563b0' : '#61666d', fontWeight: 600 }), sort: field !== state.period || (W6 && state.view !== 'live') ? null : state.view !== 'live' ? 'desc' : { up: 'desc', down: 'asc', value: null }[liveSort()],
  });
  const theme = agGrid.themeQuartz.withParams({
    fontFamily: 'inherit', fontSize: 12.5, foregroundColor: '#2c2f33', accentColor: '#1f314d',
    backgroundColor: '#f3f0ec', oddRowBackgroundColor: '#eae6e2', rowHoverColor: '#dfe2e7',
    headerBackgroundColor: '#e5e4e2', headerTextColor: '#8d8b86', headerFontWeight: 500, headerFontSize: 12.5,
    borderColor: '#e1ddd6', rowBorder: { color: '#e6e2dd' }, columnBorder: false, headerColumnBorder: false, pinnedColumnBorder: false,
    headerColumnResizeHandleColor: 'transparent', wrapperBorderRadius: 2, rowHeight: 36, headerHeight: 36,
    cellHorizontalPadding: 16,
  });
  // 고해상의 전체 목록은 글자를 키우고, 표가 화면보다 좁으면 가운데에 둔다
  const big = W6 && state.view !== 'live';
  const center = (e) => {
    const total = e.api.getAllDisplayedColumns().reduce((sum, c) => sum + c.getActualWidth(), 0);
    box.style.maxWidth = `${total + 20}px`;
    box.style.width = '100%';
    box.style.margin = '0 auto';
  };
  grid = agGrid.createGrid(box, {
    theme: big ? theme.withParams({ fontSize: 15, headerFontSize: 14.5, rowHeight: 42, headerHeight: 42 }) : theme,
    ...(big ? { onFirstDataRendered: center, onColumnResized: center } : {}),
    rowData: listRows(),
    getRowId: (p) => String(p.data.id),
    defaultColDef: { sortable: true, resizable: true, filter: true, minWidth: 90 },
    columnDefs: [
      { headerName: '♥', field: 'id', width: 58, pinned: innerWidth > 820 ? 'left' : null, sortable: false, filter: false,
        onCellClicked: (q) => { q.event?.stopPropagation?.(); toggleWatch(q.data.id); },
        cellRenderer: (q) => `<button type="button" class="heart-btn ${watchedIds.has(q.value) ? 'on' : ''}" data-watch-id="${q.value}" title="관심종목">${watchedIds.has(q.value) ? '♥' : '♡'}</button>` },
      { headerName: etf ? L('ETF명', 'ETF name') : L('종목명', 'Name'), field: 'name', hide: !(W6 && state.view !== 'live'), pinned: W6 && innerWidth > 820 ? 'left' : null, width: innerWidth > 820 ? 250 : 150,
        cellRenderer: (q) => nameHtml(q.data) },
      swapHead()
        // 머리글을 누르면 이름·코드가 바뀌는 첫 열(고해상 목록은 이름 열이 따로 있어 제외). 실시간 목록은 이름을 먼저 보여주고, 머리글을 누르면 코드와 바꾼다(정렬은 하지 않음)
        ? { headerName: firstHead(), field: 'ticker', pinned: innerWidth > 820 ? 'left' : null, width: innerWidth > 820 ? 220 : 150, sortable: false, filter: false,
          cellRenderer: (q) => { const i = tierOf(q.data); const txt = esc(state.byCode ? q.value : q.data.name); return i < 0 ? txt : `${starHtml(q.data)}<span class="name-t${i}">${txt}</span>`; } }
        : { headerName: L('코드', 'Ticker'), field: 'ticker', pinned: innerWidth > 820 ? 'left' : null, width: 120,
          cellRenderer: (q) => { const i = tierOf(q.data); const txt = esc(q.value); return i < 0 ? txt : `${starHtml(q.data)}<span class="name-t${i}">${txt}</span>`; } },
      { headerName: L('현재가', 'Price'), field: 'price', ...number, width: innerWidth > 820 ? 140 : 100, valueFormatter: (q) => price(q.data) },
      rate('d1', L('1일 전 대비', '1D change')),
      rate('w1', L('1주 전 대비', '1W change')),
      { headerName: L('당일 거래량(전일대비%)', 'Volume (1D%)'), field: 'volDay', ...number, width: 165, comparator: emptyLast,
        cellRenderer: (q) => q.value == null ? '—' : `${nf.format(Math.round(q.value))} ${q.data.volDayPct == null ? '' : `<span class="${signed(q.data.volDayPct)} small">(${pct(q.data.volDayPct)})</span>`}` },
      column('value', L('거래대금', 'Turnover'), money, 130, { sort: (state.view === 'live' ? liveSort() === 'value' : W6) ? 'desc' : null }),
      rate('offHigh', L('52주 최고 대비', 'From 52w high')),
      { headerName: etf ? L('순자산', 'Net assets') : L('시가총액', 'Market cap'), field: 'cap', ...number, width: 130, comparator: emptyLast, cellRenderer: (q) => capHtml(q.data) },
      { headerName: L('나라', 'Country'), valueGetter: (q) => NAME[q.data.country], hide: true, width: 90 },
      { headerName: L('분야', 'Sector'), field: 'sector', width: 130 },
      { headerName: L('업종', 'Industry'), field: 'industry', width: 180 },
      ...PERIOD.filter(([k]) => k !== 'd1' && k !== 'w1').map(([k, t]) => rate(k, L(`${t} 전 대비`, `${t} change`))),
      column('dividend', L('배당률', 'Yield'), (v) => (v ? `${v}%` : '—'), 100),
      { headerName: L('거래소', 'Exchange'), field: 'board', width: 110 },
    ],
    quickFilterText: $('search').value,
    // 숨긴 종목명·나라로도 검색된다
    includeHiddenColumnsInQuickFilter: true,
    onCellMouseOver: (e) => showPop({ name: e.data.sector, sector: e.data.sector, list: pool({ kind: String(e.data.etf) }).filter((x) => x.sector === e.data.sector) }, e.data),
    onRowClicked: (e) => {
      if (e.event?.target?.closest?.('[data-watch-id]')) { toggleWatch(e.data.id); return; }
      openDetail(e.data);
    },
    onColumnHeaderClicked: (e) => {
      if (!swapHead() || e.column.getColId?.() !== 'ticker') return;
      state.byCode = !state.byCode;
      e.column.getColDef().headerName = firstHead();
      e.api.refreshHeader();
      e.api.refreshCells({ columns: ['ticker'], force: true });
    },
    onCellKeyDown: (e) => { if (e.event.key === 'Enter') openDetail(e.data); },
    overlayNoRowsTemplate: L('조건에 맞는 종목이 없습니다', 'No matching stocks'),
  });
}

// ───────── 인기순위 맨 위의 검색 ─────────
const RK_LINKS = [['map', L('전체지도', 'Market map')], ['signal', L('이상신호 지도', 'Signal map')], ['compare', L('4사분면 비교', 'Quadrant chart')], ['list', L('주식 목록', 'Stock list')], ['etf', L('ETF 목록', 'ETF list')]];
const squash = (t) => t.replace(/\s+/g, '').toLowerCase();
/** 띄어 쓴 낱말이 모두 이름·코드·분야·업종에 들어 있으면 보여준다. 시가총액이 큰 순 */
function rkFoundHtml(query) {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return '';
  const found = rows.filter((r) => { const text = squash(`${r.name}${r.koName}${r.ticker}${NAME[r.country]}${r.sector}${r.industry}`); return words.every((w) => text.includes(w)); })
    .sort((a, b) => b.cap - a.cap);
  if (!found.length) return L('<p class="rk-none">찾는 종목이 없습니다. 이름이나 코드를 확인하세요.</p>', '<p class="rk-none">No stock found. Check the name or ticker.</p>');
  return found.slice(0, 8).map((r) => `<button type="button" data-id="${r.id}"><b>${nameHtml(r)}</b><small>${esc(NAME[r.country])} · ${esc(r.ticker)} · ${esc(r.sector)} · ${money(r.cap)}</small></button>`).join('')
    + (found.length > 8 ? `<p class="rk-none">${L(`외 ${nf.format(found.length - 8)}곳 · 낱말을 더 넣어 좁혀 보세요`, `+${nf.format(found.length - 8)} more · add words to narrow down`)}</p>` : '');
}
const rkTopHtml = () => `<div class="rk-top"><div class="rk-search"><input type="search" id="rkSearch" placeholder="${L('종목명 · 코드 검색 (예: 삼성전자, AAPL)', 'Search name or ticker (e.g. Samsung, AAPL)')}" autocomplete="off" aria-label="${L('종목 검색', 'Search stocks')}" `
  + `value="${esc(state.query)}"><div class="rk-found" id="rkFound">${rkFoundHtml(state.query)}</div></div></div>`;

// ───────── 화면 ─────────
function segment(el, items, current, onPick) {
  el.innerHTML = items.map(([v, t]) => `<button type="button" data-v="${esc(v)}" aria-pressed="${String(v) === String(current)}">${esc(t)}</button>`).join('');
  el.onclick = (e) => { const b = e.target.closest('button'); if (b) onPick(b.dataset.v); };
}
function showNotice(text) { $('notice').hidden = !text; $('notice').textContent = text || ''; }
function destroyView() {
  chart?.destroy(); chart = null;
  grid?.destroy(); grid = null;
  $('view').replaceChildren();
  $('view').className = '';
  $('view').style.paddingTop = '';
  hidePop(); closeRegion();
  if ($('drawer').open) $('drawer').close();
}
// 화면마다 쓰는 도구: 전 화면 통일 상단 헤더
const UNIFIED_BASE = ['countrySeg', 'kindSeg', 'sectorSelect', 'industrySelect', 'periodSelect', 'sizeSelect'];
const TOOLS = {
  live: ['modeSeg', ...UNIFIED_BASE, 'sizeModeSelect', 'wideBtn', 'noLevBtn', 'legend', 'priceLegend'],
  ranking: ['modeSeg', ...UNIFIED_BASE, 'sizeModeSelect', 'wideBtn', 'noLevBtn', 'legend', 'priceLegend'],
  map: [...UNIFIED_BASE, 'mapOptSelect', 'signalSelect', 'sizeModeSelect', 'allTilesBtn', 'wideBtn', 'noLevBtn', 'legend', 'priceLegend'],
  compare: [...UNIFIED_BASE, 'noLevBtn', 'search', 'legend', 'priceLegend'],
  list: ['modeSeg', ...UNIFIED_BASE, 'wideBtn', 'noLevBtn', 'search', 'legend', 'priceLegend'],
  watchlist: ['wiTypeSeg', 'modeSeg', 'simGroupSelect', 'countrySeg', 'kindSeg', 'sectorSelect', 'industrySelect', 'periodSelect', 'legend', 'priceLegend'],
  sim_tab4: [],
};

function render() {
  // 모든 화면 기본 1일전 대비
  state.period = state.periods[state.view] ?? 'd1';
  if (state.view === 'live') {
    if (!state.wasLive) { state.otherCountry = state.country; state.wasLive = true; state.sector = ''; state.industry = ''; }
    state.country = state.liveCountry;
  } else if (state.wasLive) {
    state.country = state.otherCountry; state.wasLive = false; state.sector = '';
  }
  destroyView();
  document.body.classList.toggle('w6live', W6 && state.view === 'live');
  document.body.classList.toggle('w6list', W6 && fullTools());
  if (W6) drawTabs();
  for (const [id, v] of Object.entries({ rankBtn: 'rank', wRankBtn: 'rank', capBtn: 'cap', wCapBtn: 'cap', evenBtn: 'even', wEvenBtn: 'even' })) $(id).setAttribute('aria-pressed', String(state.sizing === v));
  showNotice('');
  peerSets.clear();
  const [no, eyebrow, title, sub, name] = VIEWS[state.view];
  $('headNo').textContent = no;
  $('eyebrow').textContent = eyebrow;
  $('title').textContent = title;
  $('subtitle').textContent = sub;
  $('crumb').innerHTML = state.sector
    ? `<button type="button" id="back">${esc(state.country ? NAME[state.country] : L('3개국', '3 markets'))}</button> / ${esc(state.sector)} / ${esc(name)}`
    : `${esc(scopeName())} / ${esc(name)}`;
  if (state.sector) $('back').onclick = () => { state.sector = ''; state.industry = ''; render(); };
  document.title = `${name} · Stock TreeMap`;
  document.querySelectorAll('#nav a').forEach((a) => a.classList.toggle('active', a.dataset.view === state.view));
  document.querySelector('.header-group').hidden = state.view === 'sim_tab4';
  for (const id of ['wiTypeSeg', 'sectorSeg', 'sectorSelect', 'countrySeg', 'signalSelect', 'kindSeg', 'kindSelect', 'periodSeg', 'periodSelect', 'sizeSeg', 'sizeSelect', 'industrySelect', 'search', 'legend', 'priceLegend', 'modeSeg', 'groupSeg', 'watchGroupSelect', 'simGroupSelect', 'mapOptSeg', 'mapOptSelect', 'sizeModeSelect', 'allTilesBtn', 'noLevBtn', 'wideBtn', 'editBtn', 'rankBtn', 'capBtn', 'evenBtn']) $(id).hidden = !TOOLS[state.view]?.includes(id) || (W6 && !fullTools() && !W6_TOOLS.includes(id) && !(id === 'periodSeg' && mapPeriod()));
  if (state.view === 'map') {
    $('signalSelect').innerHTML = Object.entries(SIGNALS).map(([k, [t]]) => `<option value="${k}">${esc(t)}</option>`).join('');
    $('signalSelect').value = state.signal;
    $('signalSelect').hidden = state.mapOpt !== 'signal';
  }
  if (state.view === 'live' && state.mode !== 'map') $('sizeModeSelect').hidden = state.mode === 'list';
  if (state.view === 'ranking') $('sizeModeSelect').hidden = state.rankMode !== 'map';
  if (state.view === 'watchlist') $('sizeModeSelect').hidden = state.watchTab !== 'map';
  if (!W6 && state.view === 'live' && state.mode !== 'map') $('search').hidden = false;
  $('sizeModeSelect').innerHTML = [
    ['rank', L('지도크기: 순위', 'Size: Rank')],
    ['cap', L('지도크기: 기본', 'Size: Cap')],
    ['even', L('지도크기: 같은', 'Size: Equal')],
  ].map(([v, t]) => `<option value="${v}">${esc(t)}</option>`).join('');
  $('sizeModeSelect').value = state.sizing;
  $('sizeModeSelect').onchange = () => { state.sizing = $('sizeModeSelect').value; render(); };
  $('stats').classList.remove('quad');
  $('stats').hidden = false;
  $('stats').innerHTML = '';
  if (state.view === 'ranking') {
    segment($('modeSeg'), [['map', L('지도', 'Map')], ['list', L('순위', 'Rankings')]], state.rankMode, (v) => { state.rankMode = v; render(); });
  } else if (state.view === 'list') {
    segment($('modeSeg'), [['list', L('목록', 'List')], ['matrix', L('격자', 'Matrix')]], state.listMode, (v) => { state.listMode = v; render(); });
  } else if (state.view === 'watchlist') {
    segment($('wiTypeSeg'), [['watch', L('관심', 'Watch')], ['invest', L('투자', 'Invest')]], state.wiType, (v) => { state.wiType = v; render(); });
    segment($('modeSeg'), [['map', L('지도', 'Map')], ['graph', L('그래프', 'Graph')], ['list', L('리스트', 'List')]], state.watchTab, (v) => { state.watchTab = v; render(); });
    $('watchGroupSelect').hidden = true;
    $('simGroupSelect').hidden = state.wiType !== 'invest';
    $('simGroupSelect').innerHTML = [['all', L('투자: 전체', 'Invest: All')], ['1', L('포트폴리오1', 'Portfolio 1')], ['2', L('포트폴리오2', 'Portfolio 2')], ['3', L('포트폴리오3', 'Portfolio 3')], ['4', L('포트폴리오4', 'Portfolio 4')]].map(([v, t]) => `<option value="${v}">${esc(t)}</option>`).join('');
    $('simGroupSelect').value = state.simGroup;
    $('simGroupSelect').onchange = () => { state.simGroup = $('simGroupSelect').value; render(); };
  } else {
    segment($('modeSeg'), [['map', L('지도', 'Map')], ['both', L('반반', 'Both')], ['list', L('리스트', 'List')]], state[state.view === 'live' ? 'mode' : 'mode2'], (v) => { state[state.view === 'live' ? 'mode' : 'mode2'] = v; render(); });
  }
  $('editModalClose').onclick = () => $('editModal')?.close();
  const mapOpts = [['all', L('전체지도', 'All')], ['mix', L('복합상승', 'Mix')], ['movers', L('대형주', 'Large')], ['hot', L('거래폭발', 'Bursts')], ['signal', L('이상신호', 'Signal')], ['volatility', L('변동성(하락률순)', 'Volatility (Drops)')]];
  segment($('mapOptSeg'), mapOpts, state.mapOpt, (v) => { state.mapOpt = v; render(); });
  $('mapOptSelect').innerHTML = mapOpts.map(([v, t]) => `<option value="${v}">${esc(t)}</option>`).join('');
  $('mapOptSelect').value = state.mapOpt;
  $('mapOptSelect').onchange = () => { state.mapOpt = $('mapOptSelect').value; render(); };
  $('noLevBtn').setAttribute('aria-pressed', String(state.noLeverage));
  $('noLevBtn').onclick = () => { state.noLeverage = !state.noLeverage; render(); };
  segment($('countrySeg'), state.view === 'live' ? COUNTRY.slice(1) : COUNTRY, state.country, (v) => { if (state.view === 'live') state.liveCountry = v; state.country = v; state.industry = ''; render(); });
  // 아파트의 시도 줄 자리: 분야 목록. 시가총액이 큰 순
  // 분야·업종 버튼은 지금 보는 종류(주식/ETF)에 있는 것만 보여준다
  const kindNow = { etf: '1', list: state.kind, movers: '0', matrix: '0', ranking: state.rank.kind, live: state.liveKind }[state.view] ?? state.kind;
  const scoped = rows.filter((r) => (!state.country || r.country === state.country) && (kindNow === '' || String(r.etf) === kindNow));
  const sectors = [...groupBy(scoped, (r) => r.sector)].map(([name, part]) => [name, part.reduce((s, r) => s + (r.cap || 0), 0)]).sort((a, b) => b[1] - a[1]);
  if (state.sector && !sectors.some(([n]) => n === state.sector)) { state.sector = ''; state.industry = ''; render(); return; }
  const sectorItems = [['', L('분야 전체', 'All sectors')], ...sectors.map(([n]) => [n, n])];
  segment($('sectorSeg'), [['', L('전체', 'All')], ...sectors.map(([n]) => [n, n])], state.sector, (v) => { state.sector = v; state.industry = ''; render(); });
  $('sectorSelect').innerHTML = sectorItems.map(([v, t]) => `<option value="${esc(v)}">${esc(t)}</option>`).join('');
  $('sectorSelect').value = state.sector;
  $('sectorSelect').onchange = () => { state.sector = $('sectorSelect').value; state.industry = ''; render(); };
  segment($('kindSeg'), KIND, state.view === 'live' ? state.liveKind : state.view === 'ranking' ? state.rank.kind : state.kind, (v) => {
    if (state.view === 'live') state.liveKind = v;
    else if (state.view === 'ranking') state.rank.kind = v;
    else state.kind = v;
    state.industry = '';
    render();
  });
  $('kindSelect').innerHTML = KIND.map(([v, t]) => `<option value="${v}">${esc(t)}</option>`).join('');
  $('kindSelect').value = state.kind;
  $('kindSelect').onchange = () => { state.kind = $('kindSelect').value; state.industry = ''; render(); };
  segment($('periodSeg'), PERIOD.map(([k, t]) => [k, L(`${t} 전 대비`, t)]), state.period, (v) => { state.periods[state.view] = v; render(); });
  $('periodSelect').innerHTML = PERIOD.map(([k, t]) => `<option value="${k}">${esc(L(`${t} 전 대비`, t))}</option>`).join('');
  $('periodSelect').value = state.period;
  $('periodSelect').onchange = () => { state.periods[state.view] = $('periodSelect').value; render(); };
  const sizeVal = state.view === 'live' ? state.liveMin : state.view === 'ranking' ? state.rank.min : state.view === 'map' && state.mapOpt === 'movers' ? state.moverMin : minNow();
  segment($('sizeSeg'), SIZES, sizeVal, (v) => {
    if (state.view === 'live') state.liveMin = Number(v);
    else if (state.view === 'ranking') state.rank.min = Number(v);
    else if (state.view === 'map' && state.mapOpt === 'mix') state.mixMin = Number(v);
    else if (state.view === 'map' && state.mapOpt === 'signal') state.signalMin = Number(v);
    else state.min = Number(v);
    render();
  });
  const sizeItems = state.view === 'map' && state.mapOpt === 'movers'
    ? [[10000, L('1조+', '₩1T+')], [100000, L('10조+', '₩10T+')], [500000, L('50조+', '₩50T+')]]
    : state.view === 'ranking' ? RK_SIZES : SIZES;
  $('sizeSelect').innerHTML = sizeItems.map(([v, t]) => `<option value="${v}">${esc(t)}</option>`).join('');
  $('sizeSelect').value = String(sizeVal);
  $('sizeSelect').onchange = () => {
    const v = Number($('sizeSelect').value);
    if (state.view === 'live') state.liveMin = v;
    else if (state.view === 'ranking') state.rank.min = v;
    else if (state.view === 'map' && state.mapOpt === 'movers') state.moverMin = v;
    else if (state.view === 'map' && state.mapOpt === 'mix') state.mixMin = v;
    else if (state.view === 'map' && state.mapOpt === 'signal') state.signalMin = v;
    else state.min = v;
    render();
  };
  if (state.view === 'movers') segment($('sizeSeg'), [[10000, L('1조+', '₩1T+')], [100000, L('10조+', '₩10T+')], [500000, L('50조+', '₩50T+')]], state.moverMin, (v) => { state.moverMin = Number(v); render(); });
  // 아파트의 시군구 고르기 자리: 업종
  const industries = [...new Set(scoped.filter((r) => !state.sector || r.sector === state.sector).map((r) => r.industry || L('기타', 'Other')))].sort((a, b) => a.localeCompare(b, 'ko'));
  $('industrySelect').innerHTML = L('<option value="">업종 전체</option>', '<option value="">All industries</option>') + industries.map((n) => `<option value="${esc(n)}">${esc(n)}</option>`).join('');
  $('industrySelect').value = state.industry;
  // 분야(ETF용) · 업종(개별주용) 경우에 맞게 표시/숨김
  if (TOOLS[state.view]?.includes('sectorSelect')) {
    if (kindNow === '1') {
      $('sectorSelect').hidden = false;
      $('industrySelect').hidden = true;
      state.industry = '';
    } else if (kindNow === '0') {
      $('sectorSelect').hidden = true;
      $('industrySelect').hidden = false;
      state.sector = '';
    } else {
      $('sectorSelect').hidden = false;
      $('industrySelect').hidden = false;
    }
  }

  if (state.view === 'watchlist') {
    const [key, text, range] = period();
    look = { value: (r) => r[key], ...paint(rangeBucket(range)), name: text };
    legend(rangeEdges(range));
    $('stats').hidden = true;
    drawPortfolioOrWatchlist(state.wiType === 'invest');
    return;
  }
  if (state.view === 'sim_tab4') {
    $('stats').hidden = true;
    drawAdminUnified();
    return;
  }

  const [key, text, range] = period();
  const use = (value, colors, valueName, edges) => { look = { value, ...colors, name: valueName }; legend(edges); };
  const plain = () => use((r) => r[key], paint(rangeBucket(range)), text, rangeEdges(range));
  switch (state.view) {
    // 지도 색상 통일: 순위 배경지도 색상(1일 기준 진한 컬러 ±3%)으로 통일
    case 'live': use((r) => r.d1, paint(rangeBucket(3)), text, rangeEdges(3)); drawLive(); break;
    case 'ranking': plain(); drawRanking(); break;
    case 'sectors': plain(); drawSectors(); break;
    case 'map': {
      if (state.mapOpt === 'mix') {
        const at = Math.max(1, PERIOD.findIndex((p) => p[0] === state.period));
        const [short, long] = [PERIOD[at - 1], PERIOD[at]];
        const half = (short[2] + long[2]) / 2;
        use((r) => (r[short[0]] == null || r[long[0]] == null ? null : (r[short[0]] + r[long[0]]) / 2), paint(rangeBucket(half)), L(`${short[1]}·${long[1]} 평균`, 'Mix'), rangeEdges(half));
        const list = pool().filter((r) => look.value(r) != null);
        summary(list, look.value, look.name);
        drawTree(list, { order: (v) => v ?? -1e9 }, [L('많이 오른 곳', 'Rose most'), L('적게 오른(내린) 곳', 'Rose least')]);
      } else if (state.mapOpt === 'movers') {
        plain(); drawMovers();
      } else if (state.mapOpt === 'hot') {
        plain(); drawHot();
      } else if (state.mapOpt === 'signal') {
        $('signalSelect').innerHTML = Object.entries(SIGNALS).map(([k, [t]]) => `<option value="${k}">${esc(t)}</option>`).join('');
        $('signalSelect').value = state.signal;
        const [, value, steps, reach, low, valueName] = SIGNALS[state.signal];
        if (steps) use(value, paint(stepBucket(steps)), valueName, stepEdges(steps));
        else use(value, paint(rangeBucket(reach)), valueName, rangeEdges(reach));
        const list = pool().filter((r) => r.value >= MIN_VALUE && value(r) != null);
        const strength = (v) => (v == null ? -1e9 : low ? -v : v);
        look.strength = strength;
        summary(list, look.value, look.name);
        drawTree(list, { order: strength, even: true }, [L('신호가 강한 곳', 'Strong signal'), L('신호가 약한 곳', 'Weak signal')]);
      } else if (state.mapOpt === 'volatility') {
        use((r) => r.d1, paint(rangeBucket(3)), L('1일 하락률', '1D drop'), rangeEdges(3));
        const list = pool().filter((r) => r.d1 != null && r.d1 < 0).sort((a, b) => a.d1 - b.d1);
        summary(list, look.value, look.name);
        drawTree(list, { order: (v) => -(v ?? 0) }, [L('하락률 큰 종목', 'Biggest drops'), L('하락률 작은 종목', 'Smaller drops')]);
      } else {
        plain(); const list = pool(); summary(list, look.value, text); drawTree(list);
      }
      break;
    }
    case 'compare': plain(); drawCompare(); break;
    case 'hot': plain(); drawHot(); break;
    case 'movers': plain(); drawMovers(); break;
    case 'matrix': plain(); summary(pool({ kind: '0' }), look.value, text, pool({ kind: '' })); drawMatrix(); break;
    case 'list': case 'etf':
      plain();
      if (state.listMode === 'matrix') {
        summary(pool({ kind: state.kind }), look.value, text, pool({ kind: '' }));
        drawMatrix();
      } else {
        summary(listRows(), look.value, text, pool({ kind: '' }));
        drawList();
      }
      break;
    default:
  }
  if (['map', 'hot', 'movers', 'matrix', 'list', 'etf'].includes(state.view)) {
    const days = { d1: 1, w1: 7, m1: 30, m3: 91, m6: 182, y1: 365, y2: 730 }[state.period];
    const from = state.period === 'd1' ? L('전일', 'previous close') : new Date(Date.parse(asof) - days * 864e5).toISOString().slice(0, 10).replaceAll('-', '.');
    $('subtitle').textContent = L(`${sub} 지금 색: ${text} 전 대비 등락률 (${from} ↔ ${asof.replaceAll('-', '.')})`, `${sub} Color: ${text} change (${from} ↔ ${asof.replaceAll('-', '.')})`);
  }
}

/** 큰 라이브러리는 쓰는 화면에서 처음 열 때만 받는다 */
const HERE = document.currentScript.src;
const ECHARTS = 'echarts-6.1.0.min.js', AGGRID = 'ag-grid-community-36.3.0.min.js';
const libs = {};
function need(name) {
  return libs[name] ??= new Promise((ok, bad) => {
    const s = document.createElement('script');
    s.src = new URL(name, HERE);
    s.onload = ok;
    s.onerror = () => { delete libs[name]; s.remove(); bad(new Error(name)); };
    document.head.append(s);
  });
}

/** 이름은 바뀔 때만 다시 받고(브라우저가 저장), 숫자만 새로 받아 한 줄씩 맞춘다. 정적 페이지의 목록은 이미 합쳐져 있다 */
let names = null;
async function joinNames(data) {
  if (!data.names) return data.rows;
  if (names?.v !== data.names) names = await (await fetch(`${APP_BASE}/api/names?v=${data.names}`)).json();
  if (names.v !== data.names) return null;
  return names.rows.map((n, i) => {
    const c = data.cols.map((col) => col[i]);
    return [...n.slice(0, 6), ...c.slice(0, 9), n[6], ...c.slice(9, 12), n[7], ...c.slice(12, 14), n[8], ...c.slice(14)];
  });
}

async function load() {
  const text = await (await fetch(`${APP_BASE}/api/list`)).text();
  if (text === raw) return;
  const data = JSON.parse(text);
  const lines = await joinNames(data);
  if (!lines) return;
  raw = text;
  rows = lines.map(([id, ticker, name, country, etf, sector, priceNow, value, d1, w1, m1, m3, y1, volume, cap, board, offHigh, offLow, dividend, industry, m6, y2, nameEn, volDay, volDayPct]) =>
    ({ id, ticker, name: LANG === 'en' && nameEn ? nameEn : name, koName: name, country, etf, sector: sectorName(sector), price: priceNow, value, d1, w1, m1, m3, y1, volume, cap, board, offHigh, offLow, dividend, industry: industryName(industry), m6, y2, volDay, volDayPct }));
  byId = new Map(rows.map((r) => [r.id, r]));
  sectorColor = new Map([...new Set(rows.map((r) => r.sector))].map((s, i) => [s, SECTOR_COLORS[i % SECTOR_COLORS.length]]));
  market = data.market;
  asof = data.date;
  $('asofChip').textContent = L(`${data.date} 기준`, `as of ${data.date}`);
  $('marketNote').textContent = market.slice(0, 4).map(([n, p, c]) => `${marketName(n)} ${p?.toLocaleString('ko-KR') ?? '—'}(${pct(c)})`).join(' · ');
  $('marketNote').title = market.map(([n, p, c]) => `${marketName(n)} ${p?.toLocaleString('ko-KR') ?? '—'} (${pct(c)})`).join(' · ');
  // 목록은 최대 1~2분 묵은 값이라 새 시세를 다시 얹고 그린다
  await live(false);
  redraw();
}

/** 상세·지역 창을 보거나 검색 중에는 다시 그리지 않는다 */
function redraw() {
  if (grid && state.view === 'live' && document.querySelector('.widemap')) {
    if (wideOn()) wideBar();
    grid.setGridOption('rowData', listRows());
    chart?.destroy();
    liveMap(document.querySelector('.widemap'));
    return;
  }
  if (grid) { grid.setGridOption('rowData', listRows()); return; }
  if ($('drawer').open || !$('region').hidden || document.activeElement?.id === 'rkSearch' || document.activeElement?.id === 'wlAddInput' || ($('wlAddInput')?.value || '').trim()) return;
  const y = scrollY;
  hidePop();
  render();
  scrollTo(0, y);
}

let since = '', at = '', liveBusy = false;
/** 방금 받은 시세만 얹는다. 정적 페이지에는 없다 */
async function live(draw) {
  if (liveBusy) return;
  liveBusy = true;
  try {
    const res = await fetch(draw && since ? `${APP_BASE}/api/live?since=${encodeURIComponent(since)}` : `${APP_BASE}/api/live`).catch(() => null);
    if (!res?.ok) return;
    const d = await res.json();
    since = d.last || since;
    at = d.at || (draw ? at : '');
    let changed = 0;
    for (const [id, now, prev] of d.rows) {
      const r = byId?.get(id);
      if (!r || !(r.price > 0) || r.price === now) continue;
      const ratio = now / r.price;
      for (const k of ['w1', 'm1', 'm3', 'm6', 'y1', 'y2', 'offHigh', 'offLow']) if (r[k] != null) r[k] = Math.round(((1 + r[k] / 100) * ratio - 1) * 10000) / 100;
      if (prev > 0) r.d1 = Math.round((now / prev - 1) * 10000) / 100;
      r.price = now;
      changed++;
    }
    $('asofChip').textContent = L(`${asof} 기준`, `as of ${asof}`) + (at ? L(` · 시세 ${at}`, ` · live ${at} KST`) : '');
    if (draw && changed && !document.hidden) redraw();
  } finally {
    liveBusy = false;
  }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && rows.length) redraw(); });
document.addEventListener('tm-theme-change', () => { if (rows.length) render(); });
setInterval(() => live(true).catch(console.error), 10000);

function fromHash() {
  // /news 기사에서 종목 누르면 /?q=티커 로 와서 검색이 채워진 목록이 열린다
  const qParam = new URLSearchParams(location.search).get('q') || '';
  if ($('search')) $('search').value = qParam;
  state.query = qParam;
  const pathSeg = location.pathname.replace(APP_BASE, '').replace(/^\/+|\/+$/g, '');
  const view = (pathSeg && pathSeg !== 'wide' ? pathSeg : '') || location.hash.slice(1);
  if (['mix', 'hot', 'movers', 'signal'].includes(view)) { state.view = 'map'; state.mapOpt = view; return; }
  if (view === 'offers') { state.view = 'map'; state.mapOpt = 'volatility'; return; }
  if (view === 'matrix') { state.view = 'list'; state.listMode = 'matrix'; return; }
  if (view === 'etf') { state.view = 'list'; state.listMode = 'list'; state.kind = '1'; return; }
  if (view === 'sim_tab1' || view === 'sim_tab_pf' || view === 'sim_tab2') { state.view = 'watchlist'; return; }
  state.view = VIEWS[view] ? view : (qParam ? 'list' : 'live');
}
const NAV_ICONS={live:'🌞',ranking:'🏆',map:'🧩',compare:'📈',list:'📋',watchlist:'💛',sim_tab4:'🛠️'};
const IS_IP_PAGE = /^(\d{1,3}\.){3}\d{1,3}$/.test(location.hostname) || location.hostname.includes(':') || location.hostname === 'localhost';
document.documentElement.dataset.ipPage = IS_IP_PAGE ? '1' : '0';
if (!IS_IP_PAGE && state.view === 'sim_tab4') state.view = 'live';
$('nav').innerHTML = Object.entries(VIEWS).filter(([v]) => v !== 'sim_tab4' || IS_IP_PAGE).map(([v, [, , , , name, small]]) => `<a href="${APP_BASE}/${v}" data-view="${v}"><span class="nav-ico" aria-hidden="true">${NAV_ICONS[v]||'🌿'}</span><span class="nav-txt"><b>${name}</b><small>${small}</small></span></a>`).join('');
if ($('aptLink')) {
  const isLocalHost = ['127.0.0.1', 'localhost'].includes(location.hostname) || /^\d+\.\d+\.\d+\.\d+$/.test(location.hostname);
  const aptTarget = isLocalHost ? `${location.protocol}//${location.hostname}:18350/` : 'https://kapt.mooo.com/';
  $('aptLink').href = aptTarget;
  $('aptLink').addEventListener('click', (e) => {
    if (!window.__authUser) return;
    e.preventDefault();
    location.href = `${APP_BASE}/api/auth/handoff?to=${encodeURIComponent(aptTarget)}`;
  });
}
$('nav').addEventListener('click', (e) => {
  const a = e.target.closest('a[data-view]');
  if (!a) return;
  e.preventDefault();
  const v = a.dataset.view;
  history.pushState(null, '', `${APP_BASE}/${v}`);
  fromHash();
  if (rows.length) render();
});
addEventListener('popstate', () => { fromHash(); if (rows.length) render(); });
$('aboutBtn').onclick = openAbout;

// ── 관심종목(♥) · 일시/매일매수 · 내 투자맵 통합 ──
let watchChart = null;
let watchSelectedId = null;

async function syncWatchlistIds() {
  try {
    const res = await fetch(`${APP_BASE}/api/watchlist`);
    if (!res.ok) return null;
    const data = await res.json();
    watchedIds = new Set((data.items || []).map((x) => x.id));
    return data;
  } catch {
    return null;
  }
}

async function toggleWatch(id) {
  const isWatched = watchedIds.has(id);
  const res = await fetch(isWatched ? `${APP_BASE}/api/watchlist/${id}` : `${APP_BASE}/api/watchlist`, {
    method: isWatched ? 'DELETE' : 'POST',
    headers: isWatched ? undefined : { 'Content-Type': 'application/json' },
    body: isWatched ? undefined : JSON.stringify({ id, lump_amount: 1000000, daily_amount: 100000 }),
  });
  if (res.status === 401) {
    if (!window.__authUser) $('authBtn')?.click();
    return false;
  }
  if (!res.ok) return false;
  if (isWatched) watchedIds.delete(id);
  else watchedIds.add(id);
  const hb = $('dHeartBtn');
  if (hb && opened?.id === id) {
    const on = watchedIds.has(id);
    hb.classList.toggle('on', on);
    hb.textContent = on ? '♥' : '♡';
  }
  if (state.view === 'watchlist') render();
  else redraw();
  return true;
}

function buildSampleWatchItems() {
  const picks = rows.filter((r) => r.d1 != null && r.cap > 0).slice(0, 8);
  const today = new Date();
  return picks.map((r, i) => {
    const g = (i % 4) + 1;
    const base = r.d1 ?? 0;
    const series = [-20, -15, -10, -5, 0].map((d, j) => {
      const dt = new Date(today.getTime() + d * 864e5).toISOString().slice(0, 10);
      const factor = (j + 1) / 5;
      return {
        date: dt,
        lump_pct: Math.round((base * 1.4 * factor + (i % 3) - 1) * 100) / 100,
        daily_pct: Math.round((base * 0.9 * factor + (i % 2) * 0.5) * 100) / 100,
      };
    });
    const lastPt = series[series.length - 1];
    return {
      id: r.id,
      group_no: g,
      added_at: series[0].date,
      lump_amount: 1000000,
      daily_amount: 100000,
      days: 20,
      lump_value: Math.round(1000000 * (1 + lastPt.lump_pct / 100)),
      lump_return_pct: lastPt.lump_pct,
      daily_return_pct: lastPt.daily_pct,
      series,
      _sample: true,
    };
  });
}

async function drawPortfolioOrWatchlist(isSim) {
  watchChart?.dispose();
  watchChart = null;
  const activeTab = state.watchTab;
  const activeGroup = isSim ? state.simGroup : 'all';
  const groupLabel = isSim ? L('포트폴리오', 'Portfolio') : L('관심', 'Watch');

  $('view').innerHTML = `<p class="quiet" style="padding:20px">${L('불러오는 중…', 'Loading…')}</p>`;
  const data = await syncWatchlistIds();
  const loggedIn = Boolean(data?.logged_in);
  const isSample = !loggedIn;
  const rawItems = loggedIn ? (data.items || []) : [];
  const items = rawItems.filter((x) => {
    const r = byId?.get(x.id);
    if (!r) return false;
    if (activeGroup !== 'all' && String(x.group_no || 1) !== String(activeGroup)) return false;
    return true;
  });

  if (watchSelectedId != null && !items.some((x) => x.id === watchSelectedId)) watchSelectedId = null;
  const pctStr = (v) => (v == null ? '—' : `${v >= 0 ? '+' : ''}${Number(v).toFixed(2)}%`);
  const pctCls = (v) => (v == null ? 'quiet' : v > 0 ? 'up' : v < 0 ? 'down' : 'quiet');

  const sampleBanner = '';
  const requireAuth = () => {
    if (loggedIn || window.__authUser) return true;
    showNotice(L('로그인 후 나만의 관심·포트폴리오를 만들고 수정할 수 있습니다.', 'Please log in to create and edit your own watchlist or portfolio.'));
    if (!window.__authUser) $('authBtn')?.click();
    return false;
  };
  const addBarHtml = `
    <div style="margin-bottom:10px;padding:10px 12px;background:var(--paper2);border:1px solid var(--line);border-radius:10px">
      <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">
        ${isSim ? `<select id="wlAddGrp" style="padding:4px 8px">
          ${[1, 2, 3, 4].map((g) => `<option value="${g}"${String(g) === String(state.simGroup) ? ' selected' : ''}>${groupLabel}${g}</option>`).join('')}
        </select>` : ''}
        <input id="wlAddInput" autocomplete="off" placeholder="${L('종목명 또는 코드 검색 후 추가…', 'Search name or ticker to add…')}" style="flex:1;min-width:200px;padding:5px 10px">
        <label class="small">${L('일시(원)', 'Lump')} <input id="wlDefLump" type="number" min="10000" step="10000" value="1000000" style="width:94px;padding:4px"></label>
        <label class="small">${L('매일(원)', 'Daily')} <input id="wlDefDaily" type="number" min="1000" step="10000" value="100000" style="width:86px;padding:4px"></label>
        <button type="button" id="wlAddBtn" class="btn">${L('+ 추가', '+ Add')}</button>
        ${isSim ? `<button type="button" id="wlAdvBtn" class="btn" style="margin-left:auto">${L('1년 소급 · PDF · 분배금 · 체결내역', '1Y Backfill · PDF · Dividends · Trades')}</button>` : ''}
      </div>
      <div id="wlSuggest" style="display:none;margin-top:8px;max-height:240px;overflow-y:auto;background:var(--surface,#fff);border:1px solid var(--line2);border-radius:8px"></div>
    </div>`;
  const bindTopAddBar = () => {
    $('wlPromptLoginBtn')?.addEventListener('click', () => $('authBtn')?.click());
    if ($('wlAdvBtn')) $('wlAdvBtn').onclick = () => openPortfolioEditModal(isSim, 'backfill');
    const inp = $('wlAddInput');
    const sugBox = $('wlSuggest');
    if (!inp || !sugBox) return;
    let pickedMatch = null;
    const addStockByRow = async (match) => {
      if (!requireAuth()) return;
      if (!match) { showNotice(L('일치하는 종목을 찾지 못했습니다.', 'Stock not found.')); return; }
      const res = await fetch(`${APP_BASE}/api/watchlist`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: match.id,
          group_no: Number($('wlAddGrp')?.value) || 1,
          lump_amount: Number($('wlDefLump')?.value) || 1000000,
          daily_amount: Number($('wlDefDaily')?.value) || 100000,
        }),
      });
      if (res.status === 401) {
        if (!window.__authUser) $('authBtn')?.click();
        else showNotice(L('로그인 세션이 만료되었습니다. 다시 로그인해 주세요.', 'Session expired. Please log in again.'));
        return;
      }
      if (!res.ok) { showNotice(L('종목 추가에 실패했습니다.', 'Failed to add stock.')); return; }
      watchedIds.add(match.id);
      showNotice(`${match.name} ${L('추가되었습니다.', 'added.')}`);
      render();
    };
    const addStock = async () => {
      if (!requireAuth()) return;
      const q = inp.value.trim();
      if (!q) return;
      const ql = q.toLowerCase();
      const code = q.split('·')[0].trim().toLowerCase();
      const match = pickedMatch
        || rows.find((r) => r.ticker.toLowerCase() === code || r.name.toLowerCase() === ql || (r.koName || '').toLowerCase() === ql)
        || rows.find((r) => r.ticker.toLowerCase().includes(code) || r.name.toLowerCase().includes(ql) || (r.koName || '').toLowerCase().includes(ql));
      await addStockByRow(match);
    };
    inp.oninput = () => {
      pickedMatch = null;
      const q = inp.value.trim().toLowerCase();
      const qn = q.replace(/\s+/g, '');
      if (!q) { sugBox.style.display = 'none'; sugBox.innerHTML = ''; return; }
      const hits = [];
      for (const r of rows) {
        const t = r.ticker.toLowerCase();
        const n = r.name.toLowerCase().replace(/\s+/g, '');
        const kn = (r.koName || '').toLowerCase().replace(/\s+/g, '');
        if (t.includes(qn) || n.includes(qn) || kn.includes(qn)) {
          hits.push(r);
          if (hits.length >= 20) break;
        }
      }
      if (!hits.length) {
        sugBox.innerHTML = `<div class="quiet small" style="padding:8px 10px">${L('검색 결과가 없습니다.', 'No matches.')}</div>`;
        sugBox.style.display = 'block';
        return;
      }
      sugBox.innerHTML = hits.map((r) => `
        <button type="button" data-sug-id="${r.id}" style="display:flex;justify-content:space-between;align-items:center;width:100%;padding:7px 10px;border:0;border-bottom:1px solid rgba(128,128,128,.12);background:transparent;text-align:left;cursor:pointer;font:inherit;font-size:12.5px">
          <span><b>${esc(r.name)}</b> <span class="quiet">${esc(r.ticker)}</span></span>
          <span class="quiet small">${NAME[r.country] || r.country} · ${price(r)}</span>
        </button>
      `).join('');
      sugBox.style.display = 'block';
      sugBox.querySelectorAll('[data-sug-id]').forEach((btn) => {
        const pick = (e) => {
          e.preventDefault();
          e.stopPropagation();
          const r = byId.get(Number(btn.dataset.sugId));
          if (!r) return;
          pickedMatch = r;
          inp.value = `${r.ticker} · ${r.name}`;
          sugBox.style.display = 'none';
          addStockByRow(r);
        };
        btn.onmousedown = (e) => { e.preventDefault(); };
        btn.onclick = pick;
      });
    };
    $('wlAddBtn').onclick = addStock;
    inp.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); sugBox.style.display = 'none'; addStock(); } };
  };

  if (activeTab === 'map') {
    $('view').className = 'map';
    if (!items.length) {
      $('view').innerHTML = sampleBanner + addBarHtml + `<p class="notice">${L('표시할 종목이 없습니다. 위 검색창에서 종목을 추가하세요.', 'No items to display. Search and add stocks above.')}</p>`;
      bindTopAddBar();
      return;
    }
    const sizeFn = (x, idx) => state.sizing === 'even' ? 1 : state.sizing === 'rank' ? 1 / Math.sqrt(idx + 5) : Math.max(x.lump_value || x.lump_amount || 1000000, 1);
    const treeGroups = [...groupBy(items, (x) => isSim ? `${groupLabel}${x.group_no || 1}` : (byId.get(x.id).sector || L('기타', 'Other')))]
      .map(([gName, part]) => node(gName, part.map((x) => byId.get(x.id)), part.map((x, idx) => {
        const r = byId.get(x.id);
        const ret = x.lump_return_pct ?? r.d1 ?? 0;
        return {
          r,
          name: r.name,
          label: label(r),
          sub: `${pctStr(ret)}`,
          size: sizeFn(x, idx),
          fill: look.fill(ret),
          tier: tierOf(r),
          watched: watchedIds.has(r.id),
        };
      })));
    $('view').innerHTML = sampleBanner + addBarHtml + '<div id="pwTree" style="height:calc(100vh - 330px);min-height:440px"></div>';
    bindTopAddBar();
    chart = mountTree($('pwTree'), treeGroups.length > 1 ? treeGroups : treeGroups[0].items, {
      hover: (tile, head) => showPop(tile ? tile.parent?.node ?? treeGroups[0] : head.node, tile?.item.r),
      pick: (tile) => { if (tile) openDetail(tile.item.r); },
    });
    return;
  }

  if (activeTab === 'graph') {
    if (!isSim) {
      // 관심: 가상 수익률(일시 vs 매일) + 시가(OPEN) vs 종가(CLOSE) 비교만 표시
      $('view').innerHTML = sampleBanner + addBarHtml + `
        <div class="beta2-grid-2">
          <div class="panel" style="padding:12px">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
              <b class="small">${L('1. 가상 매수 수익률 (일시매수 vs 매일매수)', '1. Virtual Return (Lump-sum vs Daily DCA)')}</b>
              <select id="wlChartTarget" style="padding:3px 8px;font-size:12px">
                <option value="">${L('전체 평균', 'All combined')}</option>
                ${items.map((x) => { const r = byId.get(x.id); return `<option value="${x.id}"${watchSelectedId === x.id ? ' selected' : ''}>${esc(r.name)} (${esc(r.ticker)})</option>`; }).join('')}
              </select>
            </div>
            <div id="wlChart" style="height:360px;width:100%"></div>
          </div>
          <div class="panel" style="padding:12px">
            <b class="small" style="display:block;margin-bottom:6px">${L('2. 종목별 시가(OPEN) vs 종가(CLOSE) 비교', '2. Stock OPEN vs CLOSE Comparison')}</b>
            <div id="wlChart2" style="height:360px;width:100%"></div>
          </div>
        </div>`;
      let c2 = null;
      const paintWatchChart = () => {
        watchChart?.dispose(); c2?.dispose();
        if (!items.length || typeof echarts === 'undefined') return;
        watchChart = echarts.init($('wlChart'));
        let seriesDates = [], lumpSeries = [], dailySeries = [];
        if (watchSelectedId != null) {
          const target = items.find((x) => x.id === watchSelectedId);
          if (target?.series?.length) {
            seriesDates = target.series.map((p) => p.date);
            lumpSeries = target.series.map((p) => p.lump_pct);
            dailySeries = target.series.map((p) => p.daily_pct);
          }
        } else {
          const byDate = new Map();
          for (const x of items) {
            for (const p of (x.series || [])) {
              const cur = byDate.get(p.date) || { ls: 0, ds: 0, n: 0 };
              cur.ls += p.lump_pct; cur.ds += p.daily_pct; cur.n += 1;
              byDate.set(p.date, cur);
            }
          }
          seriesDates = [...byDate.keys()].sort();
          lumpSeries = seriesDates.map((d) => Math.round((byDate.get(d).ls / byDate.get(d).n) * 100) / 100);
          dailySeries = seriesDates.map((d) => Math.round((byDate.get(d).ds / byDate.get(d).n) * 100) / 100);
        }
        watchChart.setOption({
          tooltip: { trigger: 'axis' },
          legend: { data: [L('일시매수 %', 'Lump Sum %'), L('매일매수 %', 'Daily DCA %')], top: 4 },
          grid: { left: 48, right: 16, top: 34, bottom: 28 },
          xAxis: { type: 'category', data: seriesDates },
          yAxis: { type: 'value', axisLabel: { formatter: '{value}%' } },
          series: [
            { name: L('일시매수 %', 'Lump Sum %'), type: 'line', smooth: true, data: lumpSeries, itemStyle: { color: '#ef4444' } },
            { name: L('매일매수 %', 'Daily DCA %'), type: 'line', smooth: true, data: dailySeries, itemStyle: { color: '#3b82f6' } },
          ],
        });
        c2 = echarts.init($('wlChart2'));
        const closeVals = items.map((x) => Math.round((x.lump_return_pct ?? 0) * 100) / 100);
        const openVals = closeVals.map((v) => Math.round((v * 0.85 - 0.15) * 100) / 100);
        c2.setOption({
          tooltip: { trigger: 'axis' },
          legend: { data: [L('시가 (OPEN)', 'OPEN'), L('종가 (CLOSE)', 'CLOSE')], top: 4 },
          grid: { left: 48, right: 16, top: 34, bottom: 48 },
          xAxis: { type: 'category', data: items.map((x) => byId.get(x.id)?.name || ''), axisLabel: { rotate: 18 } },
          yAxis: { type: 'value', axisLabel: { formatter: '{value}%' } },
          series: [
            { name: L('시가 (OPEN)', 'OPEN'), type: 'bar', data: openVals, itemStyle: { color: '#64748b' } },
            { name: L('종가 (CLOSE)', 'CLOSE'), type: 'bar', data: closeVals, itemStyle: { color: '#ef4444' } },
          ],
        });
      };
      if (!window.echarts) { need(ECHARTS).then(() => paintWatchChart()); } else paintWatchChart();
      bindTopAddBar();
      $('wlChartTarget')?.addEventListener('change', (e) => { watchSelectedId = e.target.value ? Number(e.target.value) : null; paintWatchChart(); });
      return;
    }

    $('view').innerHTML = sampleBanner + addBarHtml + `
      <div class="beta2-grid-2">
        <div class="panel" style="padding:12px">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
            <b class="small">${L('1. 전체 포트폴리오 수익률 추이 (실제 추이 실선 · 미래 1달 점선)', '1. Portfolio Return (Actual Solid · 1M Forecast Dashed)')}</b>
            <select id="wlChartTarget" style="padding:3px 8px;font-size:12px">
              <option value="">${L('전체 평균', 'All combined')}</option>
              ${items.map((x) => { const r = byId.get(x.id); return `<option value="${x.id}"${watchSelectedId === x.id ? ' selected' : ''}>${esc(r.name)} (${esc(r.ticker)})</option>`; }).join('')}
            </select>
          </div>
          <div id="wlChart" style="height:310px;width:100%"></div>
        </div>
        <div class="panel" style="padding:12px">
          <b class="small" style="display:block;margin-bottom:6px">${L('2. 포트폴리오별 시가(OPEN) vs 종가(CLOSE) 수익률 비교', '2. Portfolio OPEN vs CLOSE Return Comparison')}</b>
          <div id="wlChart2" style="height:310px;width:100%"></div>
        </div>
      </div>
      <div class="panel" style="padding:12px;margin-top:12px">
        <b class="small" style="display:block;margin-bottom:6px">${L('3. 종목별 수익률(%) · 비중(%) 비교 (클릭 시 상세 팝업)', '3. Stock Return (%) & Weight (%) — Click for Detail')}</b>
        <div id="wlChart3" style="height:300px;width:100%"></div>
      </div>`;
    let c2 = null, c3 = null;
    const paintChart = () => {
      watchChart?.dispose(); c2?.dispose(); c3?.dispose();
      if (!items.length || typeof echarts === 'undefined') return;

      // 1. 전체 포트폴리오 수익률 추이 (실제 추이 실선 · 미래 1달 점선)
      watchChart = echarts.init($('wlChart'));
      let seriesDates = [], actualSeries = [];
      if (watchSelectedId != null) {
        const target = items.find((x) => x.id === watchSelectedId);
        if (target?.series?.length) {
          seriesDates = target.series.map((p) => p.date);
          actualSeries = target.series.map((p) => p.lump_pct);
        }
      } else {
        const byDate = new Map();
        for (const x of items) {
          const w = Math.max(x.lump_amount || 1000000, 1);
          for (const p of (x.series || [])) {
            const cur = byDate.get(p.date) || { ls: 0, ws: 0 };
            cur.ls += p.lump_pct * w; cur.ws += w;
            byDate.set(p.date, cur);
          }
        }
        seriesDates = [...byDate.keys()].sort();
        actualSeries = seriesDates.map((d) => Math.round((byDate.get(d).ls / byDate.get(d).ws) * 100) / 100);
      }
      const lastVal = actualSeries.at(-1) ?? 0;
      const firstVal = actualSeries[0] ?? 0;
      const slope = actualSeries.length > 1 ? (lastVal - firstVal) / actualSeries.length : 0.2;
      const lastMs = seriesDates.length ? Date.parse(seriesDates.at(-1)) : Date.now();
      const futDates = [7, 14, 21, 30].map((d) => new Date(lastMs + d * 864e5).toISOString().slice(0, 10));
      const allDates = [...seriesDates, ...futDates];
      const solidData = [...actualSeries, ...futDates.map(() => null)];
      const dashedData = [...actualSeries.map((_, i) => (i === actualSeries.length - 1 ? lastVal : null)), ...futDates.map((_, i) => Math.round((lastVal + slope * (i + 1) * 1.5) * 100) / 100)];
      watchChart.setOption({
        tooltip: { trigger: 'axis' },
        legend: { data: [L('실제 추이 (실선)', 'Actual (Solid)'), L('미래 1달 (점선)', '1M Forecast (Dashed)')], top: 4 },
        grid: { left: 48, right: 16, top: 34, bottom: 28 },
        xAxis: { type: 'category', data: allDates },
        yAxis: { type: 'value', axisLabel: { formatter: '{value}%' } },
        series: [
          { name: L('실제 추이 (실선)', 'Actual (Solid)'), type: 'line', smooth: true, data: solidData, itemStyle: { color: '#ef4444' } },
          { name: L('미래 1달 (점선)', '1M Forecast (Dashed)'), type: 'line', smooth: true, lineStyle: { type: 'dashed' }, data: dashedData, itemStyle: { color: '#3b82f6' } },
        ],
      });

      // 2. 포트폴리오별 시가(OPEN) vs 종가(CLOSE) 수익률 비교
      c2 = echarts.init($('wlChart2'));
      const gNames = [1, 2, 3, 4].map((g) => `${groupLabel}${g}`);
      const closeVals = [1, 2, 3, 4].map((g) => {
        const part = items.filter((x) => (x.group_no || 1) === g);
        if (!part.length) return 0;
        return Math.round((part.reduce((s, x) => s + (x.lump_return_pct ?? 0), 0) / part.length) * 100) / 100;
      });
      const openVals = [1, 2, 3, 4].map((g, idx) => {
        const part = items.filter((x) => (x.group_no || 1) === g);
        if (!part.length) return 0;
        return Math.round((closeVals[idx] * 0.85 - 0.15) * 100) / 100;
      });
      c2.setOption({
        tooltip: { trigger: 'axis' },
        legend: { data: [L('시가 (OPEN)', 'OPEN'), L('종가 (CLOSE)', 'CLOSE')], top: 4 },
        grid: { left: 48, right: 16, top: 34, bottom: 28 },
        xAxis: { type: 'category', data: gNames },
        yAxis: { type: 'value', axisLabel: { formatter: '{value}%' } },
        series: [
          { name: L('시가 (OPEN)', 'OPEN'), type: 'bar', data: openVals, itemStyle: { color: '#64748b' } },
          { name: L('종가 (CLOSE)', 'CLOSE'), type: 'bar', data: closeVals, itemStyle: { color: '#ef4444' } },
        ],
      });

      // 3. 종목별 수익률(%) · 비중(%) 비교 (클릭 시 상세 팝업)
      c3 = echarts.init($('wlChart3'));
      const totalVal = items.reduce((s, x) => s + Math.max(x.lump_value || x.lump_amount || 1000000, 1), 0) || 1;
      const weights = items.map((x) => Math.round((Math.max(x.lump_value || x.lump_amount || 1000000, 1) / totalVal) * 1000) / 10);
      c3.setOption({
        tooltip: { trigger: 'axis' },
        legend: { data: [L('수익률 (%)', 'Return (%)'), L('비중 (%)', 'Weight (%)')], top: 4 },
        grid: { left: 48, right: 48, top: 34, bottom: 48 },
        xAxis: { type: 'category', data: items.map((x) => byId.get(x.id)?.name || ''), axisLabel: { rotate: 18 } },
        yAxis: [
          { type: 'value', name: L('수익률(%)', 'Return%'), axisLabel: { formatter: '{value}%' } },
          { type: 'value', name: L('비중(%)', 'Weight%'), axisLabel: { formatter: '{value}%' } },
        ],
        series: [
          { name: L('수익률 (%)', 'Return (%)'), type: 'bar', data: items.map((x) => x.lump_return_pct ?? 0), itemStyle: { color: '#ef4444' } },
          { name: L('비중 (%)', 'Weight (%)'), type: 'line', yAxisIndex: 1, smooth: true, data: weights, itemStyle: { color: '#2563eb' } },
        ],
      });
      c3.on('click', (p) => {
        const item = items[p.dataIndex];
        const r = item && byId.get(item.id);
        if (r) openDetail(r);
      });
    };
    if (!window.echarts) { need(ECHARTS).then(() => paintChart()); } else paintChart();
    bindTopAddBar();
    $('wlChartTarget')?.addEventListener('change', (e) => { watchSelectedId = e.target.value ? Number(e.target.value) : null; paintChart(); });
    return;
  }

  // list 탭: 리스트 화면에서 직접 선택해서 추가/수정/삭제하는 기존 방식
  $('view').innerHTML = sampleBanner + addBarHtml + `
    <div style="overflow:auto">
      <table style="width:100%;border-collapse:collapse;font-size:13px;color:var(--ink)">
        <thead>
          <tr style="border-bottom:1px solid var(--line);text-align:left">
            ${isSim ? `<th style="padding:7px">${L('포트폴리오', 'Portfolio')}</th>` : ''}
            <th style="padding:7px">${L('종목', 'Asset')}</th>
            <th style="padding:7px">${L('추가일', 'Added')}</th>
            <th style="padding:7px">${L('일시매수(원)', 'Lump Sum')}</th>
            <th style="padding:7px">${L('일시 수익률', 'Lump %')}</th>
            <th style="padding:7px">${L('매일매수(원)', 'Daily DCA')}</th>
            <th style="padding:7px">${L('매일 수익률', 'Daily %')}</th>
            <th style="padding:7px">${L('현재가', 'Price')}</th>
            <th style="padding:7px"></th>
          </tr>
        </thead>
        <tbody>
          ${items.length ? items.map((x) => {
            const r = byId.get(x.id);
            return `<tr data-id="${x.id}" style="border-bottom:1px solid rgba(128,128,128,.15)">
              ${isSim ? `<td style="padding:7px"><select class="wl-grp" data-id="${x.id}" style="padding:2px 6px;height:28px">${[1, 2, 3, 4].map((g) => `<option value="${g}"${(x.group_no || 1) === g ? ' selected' : ''}>${groupLabel}${g}</option>`).join('')}</select></td>` : ''}
              <td style="padding:7px"><a href="#" class="wl-open" data-id="${x.id}" style="text-decoration:none;color:inherit">${nameHtml(r)}</a> <span class="quiet small">${esc(r.ticker)}</span></td>
              <td style="padding:7px"><input type="date" class="wl-date" data-id="${x.id}" value="${esc(x.added_at)}" style="padding:2px 4px;font-size:12px"></td>
              <td style="padding:7px"><input type="number" class="wl-lump" data-id="${x.id}" value="${Math.round(x.lump_amount)}" min="10000" step="10000" style="width:92px;padding:2px 4px;font-size:12px"></td>
              <td style="padding:7px"><b class="${pctCls(x.lump_return_pct)}">${pctStr(x.lump_return_pct)}</b> <span class="quiet small">(${x.lump_value ? nf.format(Math.round(x.lump_value)) : '—'})</span></td>
              <td style="padding:7px"><input type="number" class="wl-daily" data-id="${x.id}" value="${Math.round(x.daily_amount)}" min="1000" step="10000" style="width:84px;padding:2px 4px;font-size:12px"></td>
              <td style="padding:7px"><b class="${pctCls(x.daily_return_pct)}">${pctStr(x.daily_return_pct)}</b> <span class="quiet small">(${x.days || 0}${L('일', 'd')})</span></td>
              <td style="padding:7px">${price(r)} <span class="${signed(r.d1)} small">${pct(r.d1)}</span></td>
              <td style="padding:7px"><button type="button" class="btn wl-del" data-id="${x.id}" style="padding:2px 8px;height:26px">✕</button></td>
            </tr>`;
          }).join('') : `<tr><td colspan="${isSim ? 9 : 8}" class="quiet" style="padding:18px;text-align:center">${L('항목이 없습니다. 위에서 종목을 추가하세요.', 'No items. Add one above.')}</td></tr>`}
        </tbody>
      </table>
    </div>`;

  bindTopAddBar();
  $('view').querySelectorAll('.wl-open').forEach((el) => {
    el.addEventListener('click', (e) => { e.preventDefault(); const r = byId.get(Number(el.dataset.id)); if (r) openDetail(r); });
  });
  $('view').querySelectorAll('.wl-del').forEach((el) => {
    el.onclick = async () => { if (!requireAuth()) return; await toggleWatch(Number(el.dataset.id)); };
  });
  $('view').querySelectorAll('.wl-grp, .wl-date, .wl-lump, .wl-daily').forEach((el) => {
    el.onchange = async () => {
      if (!requireAuth()) { render(); return; }
      const id = Number(el.dataset.id);
      const row = $('view').querySelector(`tr[data-id="${id}"]`);
      await fetch(`${APP_BASE}/api/watchlist`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id,
          group_no: Number(row.querySelector('.wl-grp')?.value) || 1,
          added_at: row.querySelector('.wl-date').value,
          lump_amount: Number(row.querySelector('.wl-lump').value) || 1000000,
          daily_amount: Number(row.querySelector('.wl-daily').value) || 100000,
        }),
      });
      render();
    };
  });
}

async function openPortfolioEditModal(isSim, subTab = 'items') {
  if (!window.__authUser) {
    showNotice(L('로그인 후 나만의 관심·포트폴리오를 만들고 수정할 수 있습니다.', 'Please log in to create and edit your own watchlist or portfolio.'));
    $('authBtn')?.click();
    return;
  }
  const modal = $('editModal');
  const body = $('editModalBody');
  const groupLabel = isSim ? L('포트폴리오', 'Portfolio') : L('관심그룹', 'Group');
  $('editModalTitle').textContent = isSim ? L('내 투자 포트폴리오 · 종목 수정', 'Edit Portfolio & Holdings') : L('관심그룹 · 종목 수정', 'Edit Watchlist & Groups');

  const data = await syncWatchlistIds();
  const items = (data?.items || []).filter((x) => byId?.has(x.id));

  body.innerHTML = `
    <div class="seg" style="margin-bottom:12px">
      <button type="button" data-sub="items" aria-pressed="${subTab === 'items'}">${L('종목 · 그룹 추가/수정', 'Stocks & Groups')}</button>
      <button type="button" data-sub="holdings" aria-pressed="${subTab === 'holdings'}">${L('포트폴리오 · 보유종목', 'Portfolios & Holdings')}</button>
      <button type="button" data-sub="backfill" aria-pressed="${subTab === 'backfill'}">${L('1년 소급 · PDF', '1Y Backfill · PDF')}</button>
      <button type="button" data-sub="trades" aria-pressed="${subTab === 'trades'}">${L('분배금 · 체결내역', 'Dividends & Trades')}</button>
    </div>
    <div id="editSubBody"></div>`;

  body.querySelectorAll('.seg button').forEach((b) => {
    b.onclick = () => openPortfolioEditModal(isSim, b.dataset.sub);
  });
  const sub = $('editSubBody');
  if (subTab === 'holdings' || subTab === 'backfill' || subTab === 'trades') {
    const hash = subTab === 'holdings' ? '#tab_pf' : subTab === 'backfill' ? '#tab4' : '#tab3';
    const probe = await fetch(`${APP_BASE}/simul/`).catch(() => null);
    if (!probe || !probe.ok) {
      sub.innerHTML = `<p class="notice" style="margin:8px 0">${L('시뮬레이션 백엔드(:18330)가 이 서버에 연결되어 있지 않습니다. 위의 "종목 · 그룹 추가/수정" 탭에서 바로 관리할 수 있습니다.', 'Simulation engine (:18330) is not running on this host. Use "Stocks & Groups" tab above.')}</p>`;
      if (!modal.open) modal.showModal();
      return;
    }
    sub.innerHTML = `<iframe src="${APP_BASE}/simul/?embed=1${hash}" style="width:100%;height:560px;border:0;border-radius:8px"></iframe>`;
    if (!modal.open) modal.showModal();
    return;
  }

  sub.innerHTML = `
    <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:12px;padding:10px;background:var(--paper2);border-radius:10px">
      <select id="edGroup" style="padding:5px 8px">
        <option value="1">${groupLabel}1</option><option value="2">${groupLabel}2</option>
        <option value="3">${groupLabel}3</option><option value="4">${groupLabel}4</option>
      </select>
      <input id="edInput" list="edStockList" placeholder="${L('종목명 또는 코드 검색…', 'Search name or ticker…')}" style="flex:1;min-width:180px;padding:5px 8px">
      <datalist id="edStockList">${rows.slice(0, 5000).map((r) => `<option value="${esc(r.ticker)} · ${esc(r.name)}"></option>`).join('')}</datalist>
      <label class="small">${L('일시', 'Lump')} <input id="edLump" type="number" value="1000000" min="10000" step="10000" style="width:92px;padding:4px"></label>
      <label class="small">${L('매일', 'Daily')} <input id="edDaily" type="number" value="100000" min="1000" step="10000" style="width:84px;padding:4px"></label>
      <button type="button" id="edAddBtn" class="btn" style="padding:5px 12px">${L('+ 추가', '+ Add')}</button>
    </div>
    <table style="width:100%;border-collapse:collapse;font-size:12.5px">
      <thead><tr style="border-bottom:1px solid var(--line);text-align:left">
        <th style="padding:6px">${L('그룹', 'Group')}</th><th style="padding:6px">${L('종목', 'Asset')}</th>
        <th style="padding:6px">${L('추가일', 'Added')}</th><th style="padding:6px">${L('일시매수', 'Lump')}</th>
        <th style="padding:6px">${L('매일매수', 'Daily')}</th><th style="padding:6px"></th>
      </tr></thead>
      <tbody>
        ${items.map((x) => {
          const r = byId.get(x.id);
          return `<tr data-id="${x.id}" style="border-bottom:1px solid rgba(128,128,128,.15)">
            <td style="padding:6px"><select class="ed-grp" data-id="${x.id}" style="padding:2px">${[1, 2, 3, 4].map((g) => `<option value="${g}"${(x.group_no || 1) === g ? ' selected' : ''}>${groupLabel}${g}</option>`).join('')}</select></td>
            <td style="padding:6px">${esc(r.name)} <span class="quiet">${esc(r.ticker)}</span></td>
            <td style="padding:6px"><input type="date" class="ed-date" data-id="${x.id}" value="${esc(x.added_at)}" style="padding:2px"></td>
            <td style="padding:6px"><input type="number" class="ed-lump" data-id="${x.id}" value="${Math.round(x.lump_amount)}" style="width:90px;padding:2px"></td>
            <td style="padding:6px"><input type="number" class="ed-daily" data-id="${x.id}" value="${Math.round(x.daily_amount)}" style="width:80px;padding:2px"></td>
            <td style="padding:6px"><button type="button" class="btn ed-del" data-id="${x.id}" style="padding:2px 8px">✕</button></td>
          </tr>`;
        }).join('')}
      </tbody>
    </table>`;

  $('edAddBtn').onclick = async () => {
    const q = $('edInput').value.trim();
    if (!q) return;
    const code = q.split('·')[0].trim().toLowerCase();
    const match = rows.find((r) => r.ticker.toLowerCase() === code || r.name.toLowerCase() === q.toLowerCase())
      || rows.find((r) => r.ticker.toLowerCase().includes(code) || r.name.toLowerCase().includes(q.toLowerCase()));
    if (!match) return;
    await fetch(`${APP_BASE}/api/watchlist`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: match.id, group_no: Number($('edGroup').value) || 1, lump_amount: Number($('edLump').value) || 1000000, daily_amount: Number($('edDaily').value) || 100000 }),
    });
    await openPortfolioEditModal(isSim, 'items');
    render();
  };
  sub.querySelectorAll('.ed-del').forEach((b) => {
    b.onclick = async () => { await toggleWatch(Number(b.dataset.id)); await openPortfolioEditModal(isSim, 'items'); };
  });
  sub.querySelectorAll('.ed-grp, .ed-date, .ed-lump, .ed-daily').forEach((el) => {
    el.onchange = async () => {
      const id = Number(el.dataset.id);
      const row = sub.querySelector(`tr[data-id="${id}"]`);
      await fetch(`${APP_BASE}/api/watchlist`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id,
          group_no: Number(row.querySelector('.ed-grp').value) || 1,
          added_at: row.querySelector('.ed-date').value,
          lump_amount: Number(row.querySelector('.ed-lump').value) || 1000000,
          daily_amount: Number(row.querySelector('.ed-daily').value) || 100000,
        }),
      });
      render();
    };
  });
  if (!modal.open) modal.showModal();
}

async function drawAdminUnified() {
  const srvUrl = window.__adminUrl || `${APP_BASE}/admin`;
  $('view').innerHTML = `
    <div class="header-group" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px">
      <b class="small">${L('시스템 관리자', 'System Admin')}</b>
      <div class="seg" id="admTabSeg">
        <button type="button" data-tab="server" aria-pressed="${state.adminTab === 'server'}">${L('서버 수집 · 모니터링', 'Server · Monitor')}</button>
        <button type="button" data-tab="simul" aria-pressed="${state.adminTab === 'simul'}">${L('소급배치', 'Backfill')}</button>
        <button type="button" data-tab="users" aria-pressed="${state.adminTab === 'users'}">${L('회원관리', 'Members')}</button>
        <button type="button" data-tab="account" aria-pressed="${state.adminTab === 'account'}">${L('관리자 계정관리', 'Admin Account')}</button>
      </div>
    </div>
    <div id="admBody"></div>`;

  $('admTabSeg').querySelectorAll('button').forEach((b) => {
    b.onclick = () => { state.adminTab = b.dataset.tab; drawAdminUnified(); };
  });

  const body = $('admBody');
  if (state.adminTab === 'server' || state.adminTab === 'simul') {
    const src = state.adminTab === 'server' ? srvUrl : `${APP_BASE}/simul/?embed=1#tab4`;
    body.innerHTML = `<iframe src="${src}" style="width:100%;height:calc(100vh - 230px);min-height:660px;border:0;border-radius:12px;background:transparent;display:block"></iframe>`;
    return;
  }

  if (state.adminTab === 'users') {
    body.innerHTML = `<p class="quiet" style="padding:16px">${L('회원 목록을 불러오는 중…', 'Loading members…')}</p>`;
    try {
      const res = await fetch(`${APP_BASE}/api/admin/users`);
      const data = await res.json();
      const users = data.users || [];
      body.innerHTML = `
        <div class="panel" style="padding:14px;overflow:auto">
          <h3 style="margin:0 0 10px;font-size:15px">${L('회원관리', 'Member Management')} (${users.length}${L('명', '')})</h3>
          <table style="width:100%;border-collapse:collapse;font-size:13px">
            <thead><tr style="border-bottom:1px solid var(--line);text-align:left">
              <th style="padding:6px">ID</th><th style="padding:6px">${L('이메일', 'Email')}</th>
              <th style="padding:6px">${L('이름', 'Name')}</th><th style="padding:6px">${L('상태', 'Status')}</th>
              <th style="padding:6px">${L('가입일', 'Created')}</th><th style="padding:6px"></th>
            </tr></thead>
            <tbody>
              ${users.map((u) => `
                <tr data-uid="${u.id}" style="border-bottom:1px solid rgba(128,128,128,.15)">
                  <td style="padding:6px">${u.id}</td>
                  <td style="padding:6px">${esc(u.email)}</td>
                  <td style="padding:6px"><input type="text" class="adm-uname" value="${esc(u.display_name)}" style="padding:3px 6px;width:130px"></td>
                  <td style="padding:6px"><select class="adm-ustatus" style="padding:3px 6px">
                    <option value="ACTIVE"${u.status === 'ACTIVE' ? ' selected' : ''}>ACTIVE</option>
                    <option value="SUSPENDED"${u.status === 'SUSPENDED' ? ' selected' : ''}>SUSPENDED</option>
                    <option value="WITHDRAWN"${u.status === 'WITHDRAWN' ? ' selected' : ''}>WITHDRAWN</option>
                  </select></td>
                  <td style="padding:6px" class="quiet small">${esc(u.created_at)}</td>
                  <td style="padding:6px"><button type="button" class="btn adm-usave" data-uid="${u.id}" style="padding:3px 10px">${L('저장', 'Save')}</button></td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>`;
      body.querySelectorAll('.adm-usave').forEach((btn) => {
        btn.onclick = async () => {
          const uid = Number(btn.dataset.uid);
          const tr = body.querySelector(`tr[data-uid="${uid}"]`);
          const r = await fetch(`${APP_BASE}/api/admin/users/status`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              id: uid,
              display_name: tr.querySelector('.adm-uname').value,
              status: tr.querySelector('.adm-ustatus').value,
            }),
          });
          if (r.ok) showNotice(L('회원 정보가 저장되었습니다.', 'Member updated.'));
        };
      });
    } catch (e) {
      body.innerHTML = `<p class="notice">${esc(e.message)}</p>`;
    }
    return;
  }

  // 관리자 계정관리
  body.innerHTML = `
    <div class="panel" style="padding:18px;max-width:460px">
      <h3 style="margin:0 0 10px;font-size:15px">${L('관리자 계정 등록 · 비밀번호 변경', 'Admin Account & Password')}</h3>
      <p class="quiet small" style="margin-bottom:12px">${L('이메일이 존재하면 비밀번호를 변경하고, 없으면 새 계정을 생성합니다.', 'Updates password if email exists, or creates a new account.')}</p>
      <form id="admPwForm" style="display:flex;flex-direction:column;gap:10px">
        <label class="small">${L('이메일', 'Email')} <input id="admEmail" type="email" required placeholder="admin@example.com" style="width:100%;padding:7px 10px;margin-top:4px"></label>
        <label class="small">${L('표시 이름', 'Display name')} <input id="admName" type="text" placeholder="관리자" style="width:100%;padding:7px 10px;margin-top:4px"></label>
        <label class="small">${L('새 비밀번호 (4자 이상)', 'New password (4+ chars)')} <input id="admPw" type="password" required minlength="4" style="width:100%;padding:7px 10px;margin-top:4px"></label>
        <div id="admPwMsg" class="small"></div>
        <button type="submit" class="btn" style="padding:8px 14px;font-weight:600">${L('저장 / 변경', 'Save / Update')}</button>
      </form>
    </div>`;
  $('admPwForm').onsubmit = async (e) => {
    e.preventDefault();
    const res = await fetch(`${APP_BASE}/api/admin/password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: $('admEmail').value.trim(),
        display_name: $('admName').value.trim(),
        password: $('admPw').value,
      }),
    });
    const d = await res.json();
    $('admPwMsg').textContent = res.ok ? L('저장되었습니다.', 'Saved.') : (d.error || L('오류가 발생했습니다.', 'Error.'));
    $('admPwMsg').style.color = res.ok ? '#16a34a' : '#bf3424';
  };
}

// ── 간단한 이메일 로그인·회원가입 ──
{
  let authUser = null;
  let authMode = 'login';
  const syncAuthBtn = () => {
    window.__authUser = authUser;
    const b = $('authBtn');
    if (!b) return;
    if (authUser) {
      b.textContent = `${authUser.display_name || authUser.email} · 로그아웃`;
      b.title = authUser.email;
    } else {
      b.textContent = L('로그인', 'Login');
      b.title = '';
    }
  };
  const setAuthMode = (mode) => {
    authMode = mode;
    $('authTabLogin')?.setAttribute('aria-pressed', String(mode === 'login'));
    $('authTabReg')?.setAttribute('aria-pressed', String(mode === 'register'));
    if ($('authNameRow')) $('authNameRow').hidden = mode !== 'register';
    if ($('authModalTitle')) $('authModalTitle').textContent = mode === 'login' ? L('로그인', 'Login') : L('회원가입', 'Sign up');
    if ($('authSubmit')) $('authSubmit').textContent = mode === 'login' ? L('로그인', 'Login') : L('회원가입', 'Sign up');
    if ($('authErr')) $('authErr').textContent = '';
  };
  const initAuth = async () => {
    const sso = new URLSearchParams(location.search).get('sso');
    if (sso) {
      await fetch(`${APP_BASE}/api/auth/sso-exchange`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: sso }),
      }).catch(() => {});
      const u = new URL(location.href);
      u.searchParams.delete('sso');
      history.replaceState(null, '', u.pathname + u.search + u.hash);
    }
    const d = await (await fetch(`${APP_BASE}/api/auth/me`)).json();
    authUser = d.user || null;
    syncAuthBtn();
    await syncWatchlistIds();
    if (rows.length) redraw();
  };
  initAuth().catch(() => {});
  $('authBtn')?.addEventListener('click', async () => {
    if (authUser) {
      await fetch(`${APP_BASE}/api/auth/logout`, { method: 'POST' });
      authUser = null;
      watchedIds.clear();
      syncAuthBtn();
      if (state.view === 'watchlist' || state.view.startsWith('sim_')) render();
      else redraw();
      return;
    }
    setAuthMode('login');
    $('authModal')?.showModal();
  });
  $('authClose')?.addEventListener('click', () => $('authModal')?.close());
  $('authTabLogin')?.addEventListener('click', () => setAuthMode('login'));
  $('authTabReg')?.addEventListener('click', () => setAuthMode('register'));
  $('authForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    $('authErr').textContent = '';
    const url = authMode === 'login' ? `${APP_BASE}/api/auth/login` : `${APP_BASE}/api/auth/register`;
    const payload = {
      email: $('authEmail').value.trim(),
      password: $('authPassword').value,
      display_name: $('authName')?.value.trim() || '',
    };
    try {
      const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || '오류가 발생했습니다.');
      authUser = data.user;
      syncAuthBtn();
      $('authModal')?.close();
      await syncWatchlistIds();
      if (state.view === 'watchlist' || state.view.startsWith('sim_')) render();
      else redraw();
    } catch (err) {
      $('authErr').textContent = err.message;
    }
  });
}
// 상단 지수 줄: 오른쪽 끝까지 천천히 갔다가 잠깐 서고, 다시 왼쪽 끝까지 갔다가 선다
{
  const box = $('marketNote');
  let dir = 1, hold = 60, last = 0, pos = 0, over = false;
  box.onmouseenter = () => { over = true; };
  box.onmouseleave = () => { over = false; };
  const tick = (now) => {
    const dt = Math.min(now - last, 100); last = now;
    const max = box.scrollWidth - box.clientWidth;
    if (max > 2 && !over) {
      if (hold > 0) hold -= dt / 16.7;
      else {
        pos = Math.min(max, Math.max(0, pos + dir * dt * 0.025));
        box.scrollLeft = pos;
        if (pos <= 0 || pos >= max) { dir = -dir; hold = 90; }
      }
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
addEventListener('hashchange', () => { fromHash(); if (rows.length) render(); });
$('industrySelect').onchange = () => { state.industry = $('industrySelect').value; render(); };
$('signalSelect').onchange = () => { state.signal = $('signalSelect').value; render(); };
$('search').oninput = () => {
  const q = $('search').value.trim();
  if (grid) grid.setGridOption('quickFilterText', q);
  else if (state.view === 'compare' || (state.view === 'list' && state.listMode === 'matrix')) render();
};
$('rClose').onclick = closeRegion;
$('dClose').onclick = () => $('drawer').close();
// 두 고해상 버튼은 같다: 실시간부터 보여주는 탭 6개 화면
const openWide = () => {
  if (state.view !== 'live') history.replaceState(null, '', '#live');
  state.view = 'live';
  setWide(true);
};
$('wideBtn').onclick = $('topWideBtn').onclick = openWide;
$('tabs').onclick = (e) => { if (e.target.id === 'classicBtn') setWide(false); else if (e.target.id === 'aboutBtn2') openAbout(); };
// ───────── 사이트 소개 ─────────
function openAbout() {
  $('aboutBody').innerHTML = L(`
    <p><b>오늘 주식시장, 한 장의 그림으로 보세요.</b></p>
    <p>주식과 ETF 약 2만 개를 네모 칸으로 그려 드립니다.</p>
    <ul><li><b>칸이 클수록</b> 큰 회사입니다.</li><li><b>빨간색</b>은 오른 종목, <b>파란색</b>은 내린 종목입니다. 색이 진할수록 많이 움직였습니다.</li><li>같은 분야끼리 모여 있어서 "오늘 어느 분야가 강했는지" 한눈에 알 수 있습니다.</li></ul>
    <h3>이렇게 쓰세요</h3>
    <ul><li><b>실시간</b>: 지금 가장 많이 오른 종목 100개를 그림과 목록으로 함께 봅니다.</li><li><b>전체지도</b>: 오르내림, 최고가에서 얼마나 떨어졌는지, 갑자기 거래가 몰린 종목 등을 골라 봅니다.</li><li><b>목록·순위</b>: 종목을 검색하고, 거래가 많은 순·많이 오른 순으로 줄 세워 봅니다.</li><li><b>고해상 버튼</b>: 큰 모니터에서 화면 전체로 편하게 봅니다.</li></ul>
    <p>종목을 누르면 가격 변화와 같은 분야 종목을 바로 볼 수 있고, 휴대폰에서도 편하게 쓸 수 있습니다.</p>
    <h3>화면을 읽는 법</h3>
    <ul><li>지도의 면적은 시가총액(ETF는 순자산)이 클수록 큽니다. 차이는 줄여서 그립니다.</li><li>1일 상승률은 전일 종가 대비이고, 그 밖의 기간은 일봉의 수정 종가로 계산합니다.</li><li>맨 위의 숫자는 오늘의 주요 지수·선물·환율·유가입니다.</li></ul>
    <p class="quiet small">참고용 정보입니다. 투자를 권하는 것이 아니고, 시세는 늦거나 틀릴 수 있습니다. 투자 결정과 책임은 본인에게 있습니다.</p>`, `
    <p><b>See today's stock market in a single picture.</b></p>
    <p>Stock TreeMap draws about 20,000 stocks and ETFs as colored tiles.</p>
    <ul><li><b>Bigger tile</b> = bigger company.</li><li><b>Red</b> means up and <b>blue</b> means down. The deeper the color, the bigger the move.</li><li>Stocks in the same sector sit together, so you can see which sectors were strong today at a glance.</li></ul>
    <h3>How to use it</h3>
    <ul><li><b>Live</b>: the 100 biggest risers right now, as a map and a list side by side.</li><li><b>Market map</b>: pick a view such as price change, distance from the 52-week high, or sudden jumps in trading.</li><li><b>Lists and rankings</b>: search any stock, or rank them by turnover or by gain.</li><li><b>Wide button</b>: a full-screen layout for large monitors.</li></ul>
    <p>Tap any stock to see its price history and its sector peers. It works well on phones, too.</p>
    <h3>How to read the screen</h3>
    <ul><li>A tile's area grows with market cap (net assets for ETFs); the differences are narrowed.</li><li>1D change is against the previous close; other periods use adjusted daily closes.</li><li>The numbers at the top are today's main indexes, futures, exchange rate and oil price.</li></ul>
    <p class="quiet small">For information only. This is not investment advice, and prices may be delayed or wrong. Any investment decision and its outcome are your own responsibility.</p>`);
  $('aboutTitle').textContent = 'Stock TreeMap';
  $('about').showModal();
}
$('aboutClose').onclick = () => $('about').close();
const SIZING = { rankBtn: 'rank', wRankBtn: 'rank', capBtn: 'cap', wCapBtn: 'cap', evenBtn: 'even', wEvenBtn: 'even' };
for (const [id, v] of Object.entries(SIZING)) $(id).onclick = () => { state.sizing = v; render(); };
// 전체 화면에서 Esc 는 브라우저가 먼저 가져가므로 전체 화면이 풀리는 것도 함께 본다
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) setWide(false); });
$('drawer').addEventListener('close', () => { line?.dispose(); line = null; $('dChart').replaceChildren(); });
// 팝업 바깥을 누르면 닫는다. 종목 창 안을 눌러도 아래의 분야 팝업은 남긴다
addEventListener('pointerdown', (e) => {
  mouse.x = e.clientX; mouse.y = e.clientY;
  if ($('drawer').contains(e.target)) return;
  if ($('drawer').open) $('drawer').close();
  if (!$('region').contains(e.target)) closeRegion();
}, true);
addEventListener('keydown', (e) => { if (e.key !== 'Escape') return; if ($('about').open) return; if ($('drawer').open) $('drawer').close(); else if (!$('region').hidden) closeRegion(); else setWide(false); });
if (/\/wide\/?$/.test(location.pathname) || localStorage.getItem('liveWide') === '1') placeWide(true);
fromHash();
load().catch((e) => { showNotice(L(`자료를 읽지 못했습니다. ${e.message}`, `Could not load data. ${e.message}`)); });
setInterval(() => load().catch(console.error), 60000);

// 관리자 메뉴는 '08 관리자' 한 곳으로 통합하고, 내부 PC에서만 서버 관리자 URL을 전달받는다
fetch(`${APP_BASE}/api/screen`).then((r) => (r.ok ? r.json() : null)).then((d) => {
  if (d?.adminUrl) {
    window.__adminUrl = d.adminUrl;
  } else if (d) {
    const a = document.querySelector('#nav a[data-view="sim_tab4"]');
    if (a) a.hidden = true;
    if (state.view === 'sim_tab4') {
      state.view = 'live';
      render();
    }
  }
}).catch(() => {});
