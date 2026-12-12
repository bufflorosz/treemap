'use strict';
// 화면 구성은 아파트(apt-small)와 같고, '지역' 자리에 L('분야', 'Sector')가 온다: 분야 → 나라(통합) 또는 업종 → 종목

const FILL = ['#1f5fae', '#4a7bb5', '#7b93ad', '#8f8c82', '#b08379', '#bd5b4b', '#bf3424'];
const NO_DATA = '#b9b2a1';
const MIX_HEAD = 15;
const MIX_LINE = '#14171c';
// 이름 앞 별: 시가총액 [상한(억 원), 별 색, 이름]
const PRICE_TIERS = [
  [5000, '#8f8f8f', L('5천억 이하', '≤ ₩500B')], [20000, '#27c75a', L('2조 이하', '≤ ₩2T')], [100000, '#ffee00', L('10조 이하', '≤ ₩10T')],
  [500000, '#c9d6e8', L('50조 이하', '≤ ₩50T')], [Infinity, '#ffab00', L('50조 초과', '> ₩50T')],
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
  burst: [L('거래대금이 크게 늘어난 종목', 'Turnover surging'), (r) => r.volume, null, 150, false, L('거래대금 증감', 'Turnover change')],
  up: [L('하루에 많이 오른 종목', 'Big daily gainers'), (r) => r.d1, null, 9, false, L('1일', '1D')],
  down: [L('하루에 많이 내린 종목', 'Big daily losers'), (r) => r.d1, null, 9, true, L('1일', '1D')],
  week: [L('1주에 많이 오른 종목', 'Big weekly gainers'), (r) => r.w1, null, 18, false, L('1주', '1W')],
  high: [L('52주 최고가에 가까운 종목', 'Near 52-week high'), (r) => r.offHigh, [-40, -28, -18, -12, -7, -3], 0, false, L('52주 최고가 대비', 'From 52-week high')],
  low: [L('52주 최저가에 가까운 종목', 'Near 52-week low'), (r) => r.offLow, [3, 7, 12, 18, 28, 40], 0, true, L('52주 최저가 대비', 'From 52-week low')],
};
const SECTOR_COLORS = ['#c2493a', '#2f6fb5', '#2e8b6a', '#d9822b', '#7a52a8', '#1f8a99', '#a8577e', '#6b7a2f', '#4a7bd0', '#b06a3b', '#8c8c2a', '#3f9e5a', '#c0567a', '#5d6bb0', '#a8443f', '#e0a100'];
const VIEWS = {
  live: ['00', L('LIVE · 실시간', 'LIVE'), L('지금 현재 상황은?', 'What is happening now?'), L('어제보다 오늘 많이 오른 100종목입니다. 거래대금 10억 원 이상, 주식과 ETF를 함께 봅니다.', 'The 100 biggest risers since yesterday. Turnover of ₩1B or more, stocks and ETFs together.'), L('실시간', 'Live'), L('오늘 상승 100', 'Top 100 today')],
  ranking: ['01', L('RANKING · 인기순위', 'RANKING'), L('지금 어디가 움직이고 있을까요?', 'What is moving right now?'), L('거래대금, 등락률, 52주 최고가, 배당에서 눈에 띄는 종목과 분야를 모았습니다. 종목을 누르면 차트가, 분야를 누르면 그 분야 지도가 뜹니다.', 'Stocks and sectors that stand out by turnover, price change, 52-week highs and dividends. Click a stock for its chart, or a sector for its map.'), L('인기순위', 'Rankings'), L('거래 · 가격 · 규모', 'Turnover · price · size')],
  sectors: ['02', L('SECTOR · 분야별 순위', 'SECTORS'), L('어느 분야가 강할까요?', 'Which sectors are strong?'), L('분야마다 오른 종목, 내린 종목, 거래대금 큰 종목입니다.', 'Gainers, losers and top turnover in each sector.'), L('분야별 순위', 'Sector rankings'), L('분야마다 순위', 'Rankings by sector')],
  map: ['03', L('MAP · 전체지도', 'MAP'), L('전체 시장은 올랐을까요?', 'Did the market go up?'), L('면적은 시가총액, 색은 등락률입니다. 묶음 이름을 누르면 팝업이, 종목을 누르면 차트가 뜹니다.', 'Area is market cap, color is price change. Click a group name for a popup, or a stock for its chart.'), L('전체지도', 'Market map'), L('3개국 한 장에', '3 markets on one page')],
  mix: ['04', L('MIX · 복합지도', 'MIX'), L('1개월과 3개월을 함께 보면 어디가 많이 올랐을까요?', 'What rose most over 1M and 3M together?'), L('값은 (1개월 등락률 + 3개월 등락률) ÷ 2 입니다. 분야, 묶음, 종목 모두 많이 오른 곳이 왼쪽·위에 있습니다.', 'Value = (1M change + 3M change) ÷ 2. The biggest risers are at the top left.'), L('복합지도', 'Mix map'), L('두 기간 평균', 'Average of two periods')],
  offers: ['05', L('POSITION · 가격위치 지도', 'POSITION'), L('최고가에서 얼마나 내려와 있을까요?', 'How far below the high?'), L('색과 숫자는 52주 최고가 대비입니다.', 'Color and numbers are relative to the 52-week high.'), L('가격위치 지도', 'Price position map'), L('52주 최고가 대비', 'From 52-week high')],
  signal: ['06', L('SIGNAL · 이상신호 지도', 'SIGNAL'), L('평소와 다른 움직임은 어디일까요?', 'Where is something unusual?'), L('신호가 강한 곳이 왼쪽·위에 있습니다.', 'Strongest signals are at the top left.'), L('이상신호 지도', 'Signal map'), L('평소와 다른 종목', 'Unusual stocks')],
  compare: ['07', L('COMPARE · 4사분면 비교', 'COMPARE'), L('가격과 거래는 어떻게 엇갈릴까요?', 'How do price and turnover diverge?'), L('오른쪽일수록 올랐고, 위일수록 거래대금이 늘었습니다.', 'Further right means price rose; higher means turnover grew.'), L('4사분면 비교', 'Quadrant chart'), L('가격 × 거래', 'Price × turnover')],
  hot: ['08', L('HOT · 인기지도', 'HOT'), L('거래가 몰린 종목은 지금 얼마일까요?', 'Where is trading crowding in?'), L('최근 5일 거래대금이 그 앞 20일의 2배 이상인 종목입니다. 칸에는 현재가, 1일 등락률, 거래 증감이 나옵니다.', 'Stocks whose 5-day turnover is at least twice the prior 20 days. Tiles show price, change and turnover change.'), L('인기지도', 'Hot map'), L('거래 폭발', 'Turnover bursts')],
  movers: ['09', L('MOVERS · 대형주 모아보기', 'MOVERS'), L('대형주는 어느 업종이 크게 움직였을까요?', 'Which large-cap industries moved most?'), L('큰 종목만 모아 위·아래로 크게 움직인 업종을 보여줍니다.', 'Large caps only: the industries that moved most, up and down.'), L('대형주 모아보기', 'Large-cap movers'), L('크게 움직인 업종', 'Biggest industry moves')],
  matrix: ['10', L('MATRIX · 격자', 'MATRIX'), L('분야와 규모별로 어디가 움직였을까요?', 'What moved, by sector and size?'), L('모든 칸은 같은 크기입니다. 종목을 누르면 차트를 봅니다.', 'All tiles are the same size. Click a stock for its chart.'), L('격자', 'Matrix'), L('분야 × 규모', 'Sector × size')],
  list: ['11', L('STOCK · 주식 목록', 'STOCKS'), L('종목을 찾아보세요', 'Find a stock'), L('머리글을 눌러 정렬합니다.', 'Click a column header to sort.'), L('주식 목록', 'Stock list'), L('검색 · 정렬 · 차트', 'Search · sort · chart')],
  etf: ['12', L('ETF · ETF 목록', 'ETF'), L('ETF를 찾아보세요', 'Find an ETF'), L('머리글을 눌러 정렬합니다.', 'Click a column header to sort.'), L('ETF 목록', 'ETF list'), L('검색 · 정렬 · 차트', 'Search · sort · chart')],
};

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
const starHtml = (r) => { const i = tierOf(r); return i < 0 ? '' : `<i class="star t${i}" title="${PRICE_TIERS[i][2]}">★</i>`; };

const state = { view: 'ranking', country: '', kind: '', period: 'w1', periods: {}, rank: { kind: '0', min: 1000 }, moverMin: 100000, signalMin: 10000, industry: '', mixMin: 10000, sector: '', min: 0, signal: 'burst', span: 365, sort: 'value', query: '', open: {}, tab: { up: 'd1', down: 'd1' }, allTiles: false, allStocks: false };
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
function usOpen() {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map((x) => [x.type, x.value]));
  const m = Number(p.hour) * 60 + Number(p.minute);
  return p.weekday !== 'Sat' && p.weekday !== 'Sun' && m >= 570 && m < 975;
}
if (usOpen()) state.country = 'US';
// 실시간 화면은 나라를 따로 기억한다. 미국장 시간에는 미국, 그 밖에는 한국부터
state.liveCountry = usOpen() ? 'US' : 'KR';
state.mode = 'both';
state.byCode = false;
state.sizing = 'rank';
// 전체화면의 도구줄에서 고르는 값. 보통 화면은 언제나 전체·상승
state.liveKind = '';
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
const liveKind = () => (wideOn() ? state.liveKind : '');
const liveSort = () => (wideOn() ? state.liveSort : 'up');
const LIVE_PICK = {
  up: [(r) => r.d1 > 0 && r.value >= MIN_VALUE, (a, b) => b.d1 - a.d1],
  down: [(r) => r.d1 < 0 && r.value >= MIN_VALUE, (a, b) => a.d1 - b.d1],
  value: [(r) => r.d1 != null && r.value > 0, (a, b) => b.value - a.value],
};
const liveAll = () => rows.filter((r) => r.country === state.country && r.d1 != null && (liveKind() === '' || String(r.etf) === liveKind()));
const liveTop = () => liveAll().filter(LIVE_PICK[liveSort()][0]).sort(LIVE_PICK[liveSort()][1])
  .slice(0, 100).filter((r) => !state.sector || r.sector === state.sector);
const minNow = () => (state.view === 'mix' ? state.mixMin : state.view === 'signal' ? state.signalMin : state.min);
const period = () => PERIOD.find((p) => p[0] === state.period);
const pool = ({ kind = state.kind, sector = true } = {}) => rows.filter((r) => (!state.country || r.country === state.country)
  && (kind === '' || String(r.etf) === kind) && (!sector || inSector(r)) && (!minNow() || r.cap >= minNow()));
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
const paint = (bucket) => ({ fill: (v) => (v == null ? NO_DATA : FILL[bucket(v)]), cls: (v) => (v == null ? 'cn' : `c${bucket(v)}`) });
/** 지금 지도의 [값, 색, 값 이름] — 팝업이 함께 쓴다 */
let look = { value: (r) => r.d1, ...paint(rangeBucket(3)), name: L('1일', '1D') };

function legend(edges) {
  $('legend').innerHTML = edges.map((t, i) => `<span class="c${i}">${esc(t)}</span>`).join('') + L('<span class="cn none">자료 없음</span>', '<span class="cn none">No data</span>');
  $('priceLegend').innerHTML = L('<span>이름 앞 별 = 시가총액</span>', '<span>★ before a name = market cap</span>') + PRICE_TIERS.map((t, i) => `<span><i class="star t${i}">★</i>${t[2]}</span>`).join('');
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
const leaf = (r, size, sub) => ({ r, label: label(r), sub: sub ? sub(r) : pct(look.value(r)), size: size(r), fill: look.fill(look.value(r)), tier: tierOf(r) });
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
  $('view').className = axis ? 'mix' : 'map';
  if (axis) $('view').insertAdjacentHTML('beforeend', `<div class="mixaxis"><span>← ${axis[0]}</span><span>${axis[1]} →</span></div>`);
  // 모두 그리면 이름이 안 보인다. 처음에는 시가총액 큰 종목만 크게 그리고, 평균은 전 종목으로 낸다
  // /wide 는 화면이 넓을수록 더 그린다(1600×900 에 300, 많아야 1,000)
  const budget = state.sector ? 220 : W6 ? Math.min(1000, Math.max(300, Math.round((innerWidth * innerHeight) / 4800 / 50) * 50)) : 300;
  const countries = [...groupBy(list, (r) => r.country).values()];
  const shown = new Set(countries.flatMap((part) => [...part].sort((a, b) => weightOf(b) - weightOf(a)).slice(0, Math.ceil(budget / countries.length))));
  const all = state.allStocks || list.length <= budget;
  chart = mount($('view'), treeOf(list, all ? options : { ...options, shown, flat: !state.sector, size: (r) => Math.sqrt(Math.max(weightOf(r), 1)) }));
  if (list.length > budget) {
    $('view').insertAdjacentHTML('afterbegin', `<p class="quiet small">${all ? L(`전 종목 ${nf.format(list.length)}개를 그립니다.`, `Showing all ${nf.format(list.length)}.`) : L(`시가총액 큰 ${nf.format(shown.size)}종목만 그립니다(면적은 시가총액의 제곱근). 분야 값과 평균은 전 종목입니다.`, `Largest ${nf.format(shown.size)} by market cap (area = square root of cap). Group values and averages use all stocks.`)} <button type="button" class="btn" id="allStocks">${all ? L('큰 종목만 보기', 'Largest only') : L(`전 종목 ${nf.format(list.length)}개 보기`, `Show all ${nf.format(list.length)}`)}</button></p>`);
    $('allStocks').onclick = () => { state.allStocks = !state.allStocks; render(); };
  }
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
const heroTop = (r, right) => `<div class="htop"><span><b>${starHtml(r)}${esc(r.name)}</b><small>${esc(NAME[r.country])} · ${esc(r.ticker)} · ${esc(r.industry || r.sector)}</small>${tags(r)}`
  + `${state.view === 'mix' && look.parts ? `<small class="ptag">${esc(look.parts(r))}</small>` : ''}</span>${right}</div>`;
const heroBody = (r, height) => `${sparkSvg(sparks.get(r.id), 308, height)}<small>${rangeText(sparks.get(r.id))}</small>`
  + `<small class="plabel">${L('상승률', 'Change')}</small><div class="rates">${PERIOD.map(([k, t]) => rateCell(t, r[k])).join('')}</div>`
  + `<div class="rates three">${cell(L('52주 최고 대비', 'From 52w high'), pct(r.offHigh))}${cell(L('52주 최저 대비', 'From 52w low'), pct(r.offLow))}${cell(L('거래대금 증감', 'Turnover change'), pct(r.volume))}</div>`;

function popHtml(group, r, others) {
  const known = group.list.filter((x) => look.value(x) != null).length;
  const cap = group.list.reduce((s, x) => s + (x.cap || 0), 0);
  let html = `<header><span>${esc(groupTitle(group))}</span>${em(weighted(group.list, look.value))}</header>`
    + `<p class="pmeta">${esc(look.name)} · ${L('시총', 'Cap')} ${money(cap)} · ${L('값 있는 종목', 'with data')} ${known}/${group.list.length}</p>`;
  if (r) html += `<div class="hero">${heroTop(r, em(look.value(r)))}${heroBody(r, 44)}</div>`;
  if (others.length) {
    html += `<table><caption>${r ? L('같은 묶음의 다른 종목', 'Others in this group') : L('시가총액이 큰 종목', 'Largest by market cap')} · ${L('추이선 / 현재가', 'trend / price')}</caption><tbody>`
      + others.map((x) => `<tr><td><b>${starHtml(x)}${esc(x.name)}</b><small>${money(x.cap)}</small></td><td>${sparkSvg(sparks.get(x.id), 62, 20)}</td><td>${x.price.toLocaleString('ko-KR')}</td><td>${em(look.value(x))}</td></tr>`).join('')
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
      const got = await (await fetch(`/api/spark/${wanted.join(',')}`)).json();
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
  $('dTitle').innerHTML = `${starHtml(r)}${esc(r.name)}`;
  $('dAddr').textContent = `${r.ticker} · ${r.board || (r.etf ? 'ETF' : L('주식', 'Stocks'))}${r.industry ? ` · ${r.industry}` : ''}`;
  for (const id of ['dInfo', 'dHold', 'dKind', 'dChange', 'dSpan', 'dNote', 'dTrades', 'dFee']) $(id).innerHTML = '';
  line?.dispose(); line = null;
  $('dChart').textContent = L('읽는 중…', 'Loading…');
  if (!$('drawer').open) $('drawer').show();
  placeAt($('drawer'), mouse.x - $('drawer').offsetWidth / 2, mouse.y - 120);
  $('drawer').scrollTop = 0;
  try {
    const [bars, d] = await Promise.all([`/api/bars/${r.id}`, `/api/detail/${r.id}`].map(async (u) => (await fetch(u)).json()));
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
    : `<ol>${shown.map((r, i) => `<li><button type="button" ${r.group ? `data-sector="${esc(r.group)}"` : `data-id="${r.id}"`}><i>${i + 1}</i><span class="rk-name"><b>${esc(r.name)}</b><small>${esc(r.sub)}</small></span><em class="${r.tone}">${esc(r.value)}</em></button></li>`).join('')}</ol>`;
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
const RK_KINDS = [['0', L('주식', 'Stocks')], ['1', 'ETF']];
const RK_SPANS = [['d1', L('1일', '1D')], ['w1', L('1주', '1W')], ['m1', L('1개월', '1M')], ['m3', L('3개월', '3M')], ['m6', L('6개월', '6M')], ['y1', L('1년', '1Y')], ['y2', L('2년', '2Y')], ['sector', L('분야 1일', 'Sector 1D')]];
const rkPool = () => rows.filter((r) => (!state.country || r.country === state.country) && String(r.etf) === state.rank.kind && r.cap >= state.rank.min && inSector(r));
const rkRow = (r, value, tone = '') => ({ id: r.id, name: r.name, sub: `${price(r)} · ${NAME[r.country]} ${r.sector} · ${money(r.cap)}`, value, tone });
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
  drawCards(cards, () => (W6 ? '' : rkTopHtml()) + tilesHtml(list));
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
  $('view').innerHTML = `<p class="quiet small">${L(`가로 = ${text} 상승률, 세로 = 최근 5일 거래대금이 그 앞 20일보다 늘어난 비율. 거래대금이 큰 ${list.length}개를 그립니다. 거래대금이 ${MIN_VALUE}억 원 미만인 종목은 흐리게 그립니다. 0은 하락·감소 쪽으로 셉니다. 축을 벗어난 종목은 가장자리에 그렸으며 말풍선에는 실제 값이 나옵니다.`, `Horizontal = ${text} change. Vertical = how much the last 5 days' turnover rose over the 20 days before. Shows the ${list.length} stocks with the largest turnover; those under ${money(MIN_VALUE)} are faded. Zero counts as down. Points beyond the axes sit on the edge; the tooltip shows the real values.`)}</p><p class="cmpkeys"></p>`
    + `<div class="cmpwrap"><div class="cmpchart"></div>${QUADRANTS.map(([name, , , at]) => `<span class="qlabel ${at}">${name}</span>`).join('')}</div>`;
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
        return `<small>${esc(NAME[r.country])} ${esc(r.sector)}</small><br><b>${starHtml(r)}${esc(r.name)}</b><table>`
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
const listRows = () => (state.view === 'live' ? liveTop() : pool({ kind: state.view === 'etf' ? '1' : '0' }));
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
      { headerName: etf ? L('ETF명', 'ETF name') : L('종목명', 'Name'), field: 'name', hide: !(W6 && state.view !== 'live'), pinned: W6 && innerWidth > 820 ? 'left' : null, width: innerWidth > 820 ? 250 : 150,
        cellRenderer: (q) => `${starHtml(q.data)}${esc(q.value)}` },
      swapHead()
        // 머리글을 누르면 이름·코드가 바뀌는 첫 열(고해상 목록은 이름 열이 따로 있어 제외). 실시간 목록은 이름을 먼저 보여주고, 머리글을 누르면 코드와 바꾼다(정렬은 하지 않음)
        ? { headerName: firstHead(), field: 'ticker', pinned: innerWidth > 820 ? 'left' : null, width: innerWidth > 820 ? 220 : 150, sortable: false, filter: false,
          cellRenderer: (q) => `${starHtml(q.data)}${esc(state.byCode ? q.value : q.data.name)}` }
        : { headerName: L('코드', 'Ticker'), field: 'ticker', pinned: innerWidth > 820 ? 'left' : null, width: 120,
          cellRenderer: (q) => `${starHtml(q.data)}${esc(q.value)}` },
      { headerName: L('현재가', 'Price'), field: 'price', ...number, width: innerWidth > 820 ? 140 : 100, valueFormatter: (q) => price(q.data) },
      rate('d1', L('1일 전 대비', '1D change')),
      rate('w1', L('1주 전 대비', '1W change')),
      column('value', L('거래대금', 'Turnover'), money, 130, { sort: (state.view === 'live' ? liveSort() === 'value' : W6) ? 'desc' : null }),
      rate('offHigh', L('52주 최고 대비', 'From 52w high')),
      column('cap', etf ? L('순자산', 'Net assets') : L('시가총액', 'Market cap'), money, 130),
      { headerName: L('나라', 'Country'), valueGetter: (q) => NAME[q.data.country], hide: true, width: 90 },
      { headerName: L('분야', 'Sector'), field: 'sector', width: 130 },
      { headerName: L('업종', 'Industry'), field: 'industry', width: 180 },
      ...PERIOD.filter(([k]) => k !== 'd1' && k !== 'w1').map(([k, t]) => rate(k, L(`${t} 전 대비`, `${t} change`))),
      column('volume', L('거래 증감', 'Turnover chg'), pct, 120),
      column('dividend', L('배당률', 'Yield'), (v) => (v ? `${v}%` : '—'), 100),
      { headerName: L('거래소', 'Exchange'), field: 'board', width: 110 },
    ],
    quickFilterText: $('search').value,
    // 숨긴 종목명·나라로도 검색된다
    includeHiddenColumnsInQuickFilter: true,
    onCellMouseOver: (e) => showPop({ name: e.data.sector, sector: e.data.sector, list: pool({ kind: String(e.data.etf) }).filter((x) => x.sector === e.data.sector) }, e.data),
    onRowClicked: (e) => openDetail(e.data),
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
  return found.slice(0, 8).map((r) => `<button type="button" data-id="${r.id}"><b>${starHtml(r)}${esc(r.name)}</b><small>${esc(NAME[r.country])} · ${esc(r.ticker)} · ${esc(r.sector)} · ${money(r.cap)}</small></button>`).join('')
    + (found.length > 8 ? `<p class="rk-none">${L(`외 ${nf.format(found.length - 8)}곳 · 낱말을 더 넣어 좁혀 보세요`, `+${nf.format(found.length - 8)} more · add words to narrow down`)}</p>` : '');
}
const rkTopHtml = () => `<div class="rk-top"><div class="rk-search"><input type="search" id="rkSearch" placeholder="${L('종목명 · 코드 검색 (예: 삼성전자, AAPL)', 'Search name or ticker (e.g. Samsung, AAPL)')}" autocomplete="off" aria-label="${L('종목 검색', 'Search stocks')}" `
  + `value="${esc(state.query)}"><div class="rk-found" id="rkFound">${rkFoundHtml(state.query)}</div></div><nav aria-label="${L('다른 화면', 'Other views')}">`
  + RK_LINKS.map(([v, t]) => `<a class="btn" href="#${v}">${t} →</a>`).join('') + '</nav></div>';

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
// 화면마다 쓰는 도구
const TOOLS = {
  live: ['countrySeg', 'modeSeg', 'wideBtn', 'rankBtn', 'capBtn', 'evenBtn', 'legend', 'priceLegend'],
  ranking: ['sectorSeg', 'countrySeg', 'kindSeg', 'sizeSeg'],
  sectors: ['sectorSeg', 'countrySeg', 'kindSeg', 'periodSeg', 'sizeSeg'],
  map: ['sectorSeg', 'countrySeg', 'kindSeg', 'periodSeg', 'sizeSeg', 'industrySelect', 'legend', 'priceLegend'],
  mix: ['sectorSeg', 'countrySeg', 'kindSeg', 'periodSeg', 'sizeSeg', 'industrySelect', 'legend', 'priceLegend'],
  offers: ['sectorSeg', 'countrySeg', 'kindSeg', 'sizeSeg', 'industrySelect', 'legend', 'priceLegend'],
  signal: ['sectorSeg', 'countrySeg', 'signalSelect', 'kindSeg', 'sizeSeg', 'industrySelect', 'legend', 'priceLegend'],
  compare: ['sectorSeg', 'countrySeg', 'kindSeg', 'periodSeg', 'sizeSeg', 'industrySelect'],
  hot: ['modeSeg', 'countrySeg', 'kindSeg', 'periodSeg', 'sizeSeg', 'industrySelect', 'legend', 'priceLegend'],
  movers: ['modeSeg', 'sectorSeg', 'countrySeg', 'periodSeg', 'sizeSeg', 'industrySelect', 'legend', 'priceLegend'],
  matrix: ['sectorSeg', 'countrySeg', 'periodSeg', 'sizeSeg', 'industrySelect', 'legend', 'priceLegend'],
  list: ['sectorSeg', 'countrySeg', 'periodSeg', 'sizeSeg', 'industrySelect', 'search', 'legend', 'priceLegend'],
  etf: ['sectorSeg', 'countrySeg', 'periodSeg', 'sizeSeg', 'industrySelect', 'search', 'legend', 'priceLegend'],
};

function render() {
  // 기간은 화면마다 따로 기억하고 1주로 시작
  state.period = (W6 && !fullTools() && !mapPeriod()) || state.view === 'live' ? 'd1' : W6 ? state.periods[state.view] ?? 'd1' : state.periods[state.view] ?? 'w1';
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
  for (const id of ['sectorSeg', 'countrySeg', 'signalSelect', 'kindSeg', 'periodSeg', 'sizeSeg', 'industrySelect', 'search', 'legend', 'priceLegend', 'modeSeg', 'wideBtn', 'rankBtn', 'capBtn', 'evenBtn']) $(id).hidden = !TOOLS[state.view].includes(id) || (W6 && !fullTools() && !W6_TOOLS.includes(id) && !(id === 'periodSeg' && mapPeriod()) && !(id === 'modeSeg' && ['hot', 'movers'].includes(state.view)));
  if (!W6 && state.view === 'live' && state.mode !== 'map') $('search').hidden = false;
  $('stats').classList.remove('quad');
  $('stats').hidden = state.view === 'hot'; // 아파트 인기지역처럼 요약 칸 없이
  $('stats').innerHTML = '';
  segment($('modeSeg'), [['both', L('반반', 'Both')], ['map', L('지도', 'Map')], ['list', L('리스트', 'List')]], state[state.view === 'live' ? 'mode' : 'mode2'], (v) => { state[state.view === 'live' ? 'mode' : 'mode2'] = v; render(); });
  segment($('countrySeg'), state.view === 'live' ? COUNTRY.slice(1) : COUNTRY, state.country, (v) => { if (state.view === 'live') state.liveCountry = v; state.country = v; state.industry = ''; render(); });
  // 아파트의 시도 줄 자리: 분야 목록. 시가총액이 큰 순
  // 분야·업종 버튼은 지금 보는 종류(주식/ETF)에 있는 것만 보여준다
  const kindNow = { etf: '1', list: '0', movers: '0', matrix: '0', ranking: state.rank.kind }[state.view] ?? state.kind;
  const scoped = rows.filter((r) => (!state.country || r.country === state.country) && (kindNow === '' || String(r.etf) === kindNow));
  const sectors = [...groupBy(scoped, (r) => r.sector)].map(([name, part]) => [name, part.reduce((s, r) => s + (r.cap || 0), 0)]).sort((a, b) => b[1] - a[1]);
  if (state.sector && !sectors.some(([n]) => n === state.sector)) { state.sector = ''; state.industry = ''; render(); return; }
  segment($('sectorSeg'), [['', L('전체', 'All')], ...sectors.map(([n]) => [n, n])], state.sector, (v) => { state.sector = v; state.industry = ''; render(); });
  segment($('kindSeg'), KIND, state.kind, (v) => { state.kind = v; state.industry = ''; render(); });
  segment($('periodSeg'), PERIOD.map(([k, t]) => [k, L(`${t} 전 대비`, t)]), state.period, (v) => { state.periods[state.view] = v; render(); });
  segment($('sizeSeg'), SIZES, minNow(), (v) => { if (state.view === 'mix') state.mixMin = Number(v); else if (state.view === 'signal') state.signalMin = Number(v); else state.min = Number(v); render(); });
  // 인기순위는 아파트처럼 종류·규모를 따로 기억한다
  if (state.view === 'ranking') {
    segment($('kindSeg'), RK_KINDS, state.rank.kind, (v) => { state.rank.kind = v; render(); });
    segment($('sizeSeg'), RK_SIZES, state.rank.min, (v) => { state.rank.min = Number(v); render(); });
  }
  if (state.view === 'movers') segment($('sizeSeg'), [[10000, L('1조+', '₩1T+')], [100000, L('10조+', '₩10T+')], [500000, L('50조+', '₩50T+')]], state.moverMin, (v) => { state.moverMin = Number(v); render(); });
  // 아파트의 시군구 고르기 자리: 업종
  const industries = [...new Set(scoped.filter((r) => !state.sector || r.sector === state.sector).map((r) => r.industry || L('기타', 'Other')))].sort((a, b) => a.localeCompare(b, 'ko'));
  $('industrySelect').innerHTML = L('<option value="">업종 전체</option>', '<option value="">All industries</option>') + industries.map((n) => `<option value="${esc(n)}">${esc(n)}</option>`).join('');
  $('industrySelect').value = state.industry;

  const [key, text, range] = period();
  const use = (value, colors, valueName, edges) => { look = { value, ...colors, name: valueName }; legend(edges); };
  const plain = () => use((r) => r[key], paint(rangeBucket(range)), text, rangeEdges(range));
  switch (state.view) {
    // 오른 종목만 모으므로 색 구간을 넓게(±12%) 잡는다
    case 'live': { const r12 = liveSort() === 'value' ? 3 : 12; use((r) => r.d1, paint(rangeBucket(r12)), text, rangeEdges(r12)); } drawLive(); break;
    case 'ranking': plain(); drawRanking(); break;
    case 'sectors': plain(); drawSectors(); break;
    case 'map': { plain(); const list = pool(); summary(list, look.value, text); drawTree(list); break; }
    case 'mix': {
      // 고른 기간과 그 앞 기간의 평균 (1일을 고르면 1일·1주)
      const at = Math.max(1, PERIOD.findIndex((p) => p[0] === state.period));
      const [short, long] = [PERIOD[at - 1], PERIOD[at]];
      const half = (short[2] + long[2]) / 2;
      const valueName = L(`${short[1]}·${long[1]} 평균`, `${short[1]}·${long[1]} average`);
      use((r) => (r[short[0]] == null || r[long[0]] == null ? null : (r[short[0]] + r[long[0]]) / 2), paint(rangeBucket(half)), valueName, rangeEdges(half));
      look.parts = (r) => `${short[1]} ${pct(r[short[0]])} · ${long[1]} ${pct(r[long[0]])}`;
      $('title').textContent = L(`${short[1]}과 ${long[1]}을 함께 보면 어디가 많이 올랐을까요?`.replace('1주과', '1주와').replace('1주을', '1주를'), `What rose most over ${short[1]} and ${long[1]} together?`);
      $('subtitle').textContent = L(`값은 (${short[1]} 등락률 + ${long[1]} 등락률) ÷ 2 입니다. 분야, 업종, 종목 모두 많이 오른 곳이 왼쪽·위에 있습니다.`, `Value = (${short[1]} change + ${long[1]} change) ÷ 2. Sectors, industries and stocks that rose most are at the top left.`);
      const list = pool().filter((r) => look.value(r) != null);
      summary(list, look.value, look.name);
      drawTree(list, { order: (v) => v ?? -1e9 }, [L('많이 오른 곳', 'Rose most'), L('적게 오른(내린) 곳', 'Rose least (or fell)')]);
      break;
    }
    case 'offers': {
      use((r) => r.offHigh, paint(stepBucket(HIGH_STEPS)), L('52주 최고가 대비', 'From 52-week high'), stepEdges(HIGH_STEPS));
      const list = pool().filter((r) => r.offHigh != null);
      summary(list, look.value, look.name);
      addNote(L('52주 최고가 대비 = 현재가 ÷ 최근 52주의 가장 높은 수정 종가 − 1. 0%에 가까울수록 최고가 근처입니다. 많이 내렸다고 싼 종목이라는 뜻은 아닙니다. 값은 시가총액 가중평균이고 값이 없는 종목은 빠집니다.', 'From 52-week high = price ÷ highest adjusted close in 52 weeks − 1. Near 0% means near the high. A big drop does not mean cheap. Group values are cap-weighted; stocks without data are left out.'));
      drawTree(list);
      break;
    }
    case 'signal': {
      $('signalSelect').innerHTML = Object.entries(SIGNALS).map(([k, [t]]) => `<option value="${k}">${esc(t)}</option>`).join('');
      $('signalSelect').value = state.signal;
      const [, value, steps, reach, low, valueName] = SIGNALS[state.signal];
      if (steps) use(value, paint(stepBucket(steps)), valueName, stepEdges(steps));
      else use(value, paint(rangeBucket(reach)), valueName, rangeEdges(reach));
      const list = pool().filter((r) => r.value >= MIN_VALUE && value(r) != null);
      const strength = (v) => (v == null ? -1e9 : low ? -v : v);
      look.strength = strength;
      // 빨강 두 단계(내림 신호는 파랑 두 단계)에 드는 종목
      const strong = list.filter((r) => { const c = look.cls(value(r)); return low ? c === 'c0' || c === 'c1' : c === 'c5' || c === 'c6'; }).length;
      stats([
        [`${scopeName()} ${L('전체 값', 'overall')} · ${valueName}`, bold(weighted(list, value))],
        [L('값이 있는 종목', 'With data'), `<b>${nf.format(list.length)} / ${nf.format(pool().length)}</b>`],
        [L('신호가 강한 종목 (진한 두 단계)', 'Strong signals (two darkest)'), `<b class="${low ? 'down' : 'up'}">${nf.format(strong)}${L('곳', '')}</b>`],
        [L('기준일', 'As of'), `<b>${esc(asof)}</b>`],
      ]);
      // 아파트처럼 묶음 면적은 제곱근으로 고르게 하고, 종목 면적은 그대로 둔다
      const how = {
        burst: L('값 = 최근 5일 평균 거래대금 ÷ 그 앞 20일 평균 − 1.', 'Value = 5-day average turnover ÷ prior 20-day average − 1.'),
        up: L('값 = 전일 종가 대비 등락률.', 'Value = change from the previous close.'),
        down: L('값 = 전일 종가 대비 등락률. 많이 내릴수록 왼쪽·위입니다.', 'Value = change from the previous close. Bigger drops are at the top left.'),
        week: L('값 = 1주 전 수정 종가 대비 등락률.', 'Value = change from the adjusted close a week ago.'),
        high: L('값 = 현재가 ÷ 최근 52주 최고 수정 종가 − 1. 0%에 가까울수록 빨강입니다.', 'Value = price ÷ 52-week high − 1. Closer to 0% is redder.'),
        low: L('값 = 현재가 ÷ 최근 52주 최저 수정 종가 − 1. 작을수록 왼쪽·위입니다.', 'Value = price ÷ 52-week low − 1. Smaller values are at the top left.'),
      }[state.signal];
      addNote(L(`${how} 거래대금 ${MIN_VALUE}억 원 이상 종목만 씁니다. 면적은 분야·업종 간 비교에 제곱근을 한 번 더 적용해 작은 곳도 보이도록 완화했습니다.`, `${how} Only stocks with turnover of ${money(MIN_VALUE)} or more. Sector and industry areas take one more square root so small groups stay visible.`));
      drawTree(list, { order: strength, even: true }, [L('신호가 강한 곳', 'Strong signal'), L('신호가 약한 곳', 'Weak signal')]);
      break;
    }
    case 'compare': plain(); drawCompare(); break;
    case 'hot': plain(); drawHot(); break;
    case 'movers': plain(); drawMovers(); break;
    case 'matrix': plain(); summary(pool({ kind: '0' }), look.value, text, pool({ kind: '' })); drawMatrix(); break;
    case 'list': case 'etf': plain(); summary(listRows(), look.value, text, pool({ kind: '' })); drawList(); break;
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
  if (names?.v !== data.names) names = await (await fetch(`/api/names?v=${data.names}`)).json();
  if (names.v !== data.names) return null;
  return names.rows.map((n, i) => {
    const c = data.cols.map((col) => col[i]);
    return [...n.slice(0, 6), ...c.slice(0, 9), n[6], ...c.slice(9, 12), n[7], ...c.slice(12), n[8]];
  });
}

async function load() {
  const text = await (await fetch('/api/list')).text();
  if (text === raw) return;
  const data = JSON.parse(text);
  const lines = await joinNames(data);
  if (!lines) return;
  raw = text;
  rows = lines.map(([id, ticker, name, country, etf, sector, priceNow, value, d1, w1, m1, m3, y1, volume, cap, board, offHigh, offLow, dividend, industry, m6, y2, nameEn]) =>
    ({ id, ticker, name: LANG === 'en' && nameEn ? nameEn : name, koName: name, country, etf, sector: sectorName(sector), price: priceNow, value, d1, w1, m1, m3, y1, volume, cap, board, offHigh, offLow, dividend, industry: industryName(industry), m6, y2 }));
  byId = new Map(rows.map((r) => [r.id, r]));
  sectorColor = new Map([...new Set(rows.map((r) => r.sector))].map((s, i) => [s, SECTOR_COLORS[i % SECTOR_COLORS.length]]));
  market = data.market;
  asof = data.date;
  $('asofChip').textContent = L(`${data.date} 기준`, `as of ${data.date}`);
  $('marketNote').textContent = market.map(([n, p, c]) => `${marketName(n)} ${p?.toLocaleString('ko-KR') ?? '—'} (${pct(c)})`).join(' · ');
  $('marketNote').title = $('marketNote').textContent;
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
  if ($('drawer').open || !$('region').hidden || document.activeElement?.id === 'rkSearch') return;
  const y = scrollY;
  hidePop();
  render();
  scrollTo(0, y);
}

let since = '', at = '';
/** 방금 받은 시세만 얹는다. 정적 페이지에는 없다 */
async function live(draw) {
  // 다시 그릴 때(draw)는 지난번 뒤에 들어온 시세만 받는다
  const res = await fetch(draw && since ? `/api/live?since=${encodeURIComponent(since)}` : '/api/live').catch(() => null);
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
  if (draw && changed) redraw();
}
setInterval(() => live(true).catch(console.error), 10000);

function fromHash() {
  const view = location.hash.slice(1);
  state.view = VIEWS[view] ? view : 'live';
}
$('nav').innerHTML = Object.entries(VIEWS).map(([v, [, , , , name, small]]) => `<a href="#${v}" data-view="${v}"><b>${name}</b><small>${small}</small></a>`).join('');
$('aboutBtn').onclick = openAbout;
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
$('search').oninput = () => grid?.setGridOption('quickFilterText', $('search').value);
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

// 이 PC·공유기 안에서 볼 때만 서버가 관리자 주소를 준다. 정적 페이지에는 없다
fetch('/api/screen').then((r) => (r.ok ? r.json() : null)).then((d) => {
  if (!d?.adminUrl) return;
  const a = document.createElement('a');
  a.href = d.adminUrl;
  a.innerHTML = `<b>${L('관리자', 'Admin')}</b><small>${L('모니터링 · 수집', 'Monitoring · collection')}</small>`;
  $('nav').append(a);
}).catch(() => {});
