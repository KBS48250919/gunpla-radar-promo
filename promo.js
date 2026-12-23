const products = {
  HG: { image: 'hg.webp', name: 'HG 아류제우스', scale: 'HG', description: '길게 뻗은 외장과 무장이 만드는 넓은 실루엣을 확인해 보세요.', head: 34, hip: 63, left: 34, right: 65, base: 100, split: 53 },
  RG: { image: 'rg.webp', name: 'RG 윙 건담 제로', scale: '1/144 스케일', description: '날개가 펼쳐진 실루엣과 조밀한 패널이 작은 스케일 안에 담겨 있습니다.', head: 29, hip: 62, left: 33, right: 65, base: 100, split: 51 },
  MG: { image: 'mg.webp', name: 'MG 건담 Ver. 2.0', scale: '1/100 스케일', description: '몸통부터 팔다리, 방패까지 색이 모이면 익숙한 RX-78-2의 모습이 드러납니다.', head: 26, hip: 54, left: 35, right: 68, base: 100, split: 51 },
  PG: { image: 'pg.webp', name: 'PG UNLEASHED 1/60 뉴 건담', scale: '1/60 스케일', description: '전시 스탠드 위에 선 뉴 건담. 큰 핀 판넬과 프레임의 층이 한눈에 들어옵니다.', head: 36, hip: 60, left: 35, right: 67, base: 87, split: 49 },
};

const picker = document.querySelector('.grade-picker');
const model = document.querySelector('#assembly-model');
const modelImage = document.querySelector('#assembly-image');
const parts = document.querySelector('#assembly-parts');
const board = document.querySelector('.assembly-board');
const timeline = document.querySelector('.assembly-timeline');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const stageLabels = ['부품 배치', '프레임 맞추기', '외장 결합', '조립 완료'];
let timers = [];
let gradeRequest = 0;

function clearSequence() {
  timers.forEach(clearTimeout);
  timers = [];
}

function setStage(stage) {
  board.dataset.stage = stage;
  document.querySelector('#assembly-state').textContent = stageLabels[stage];
  parts.querySelectorAll('img').forEach((part) => {
    part.classList.toggle('is-joined', stage >= Number(part.dataset.step));
  });
  timeline.querySelectorAll('button').forEach((button) => {
    button.setAttribute('aria-pressed', String(Number(button.dataset.step) === stage));
  });
}

function playAssembly() {
  clearSequence();
  if (reduceMotion.matches) {
    setStage(3);
    return;
  }
  setStage(0);
  timers = [
    setTimeout(() => setStage(1), 280),
    setTimeout(() => setStage(2), 950),
    setTimeout(() => setStage(3), 1800),
  ];
}

async function selectGrade(grade, autoplay) {
  clearSequence();
  const request = ++gradeRequest;
  const spec = products[grade];
  picker.querySelectorAll('button').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.grade === grade));
  });
  const image = new Image();
  image.src = './' + spec.image;
  try {
    await image.decode();
  } catch {
    return;
  }
  if (request !== gradeRequest) return;
  document.querySelector('#assembly-grade').textContent = grade;
  document.querySelector('#grade-scale').textContent = spec.scale;
  document.querySelector('#grade-name').textContent = spec.name;
  document.querySelector('#grade-description').textContent = spec.description;
  model.style.setProperty('--model-ratio', image.naturalWidth + ' / ' + image.naturalHeight);
  modelImage.src = image.src;
  modelImage.alt = spec.name + ' 조립 미리보기';
  const layout = [
    { box: [0, 100, spec.head, 0], step: 2, x: 12, y: -27, turn: -12 },
    { box: [spec.head, spec.left, spec.hip, 0], step: 2, x: -32, y: -6, turn: -14 },
    { box: [spec.head, spec.right, spec.hip, spec.left], step: 1, x: -3, y: -17, turn: 8 },
    { box: [spec.head, 100, spec.hip, spec.right], step: 2, x: 31, y: -3, turn: 18 },
    { box: [spec.hip, spec.split, spec.base, 0], step: 1, x: -18, y: 20, turn: -9 },
    { box: [spec.hip, 100, spec.base, spec.split], step: 1, x: 19, y: 22, turn: 9 },
  ];
  if (spec.base < 100) layout.push({ box: [spec.base, 100, 100, 0], step: 1, x: 0, y: 22, turn: 0 });
  parts.replaceChildren(...layout.map(({ box, step, x, y, turn }, index) => {
    const part = new Image();
    const [top, right, bottom, left] = box;
    part.src = image.src;
    part.alt = '';
    part.dataset.step = step;
    part.style.clipPath = 'inset(' + top + '% ' + (100 - right) + '% ' + (100 - bottom) + '% ' + left + '%)';
    part.style.setProperty('--part-x', x + '%');
    part.style.setProperty('--part-y', y + '%');
    part.style.setProperty('--part-turn', turn + 'deg');
    part.style.setProperty('--part-delay', (index % 3) * 38 + 'ms');
    return part;
  }));
  if (autoplay) playAssembly();
  else setStage(3);
}

picker.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-grade]');
  if (button) void selectGrade(button.dataset.grade, true);
});

timeline.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-step]');
  if (!button) return;
  clearSequence();
  setStage(Number(button.dataset.step));
});

document.querySelector('#replay-assembly').addEventListener('click', playAssembly);

const replay = document.querySelector('#replay');
const stock = document.querySelector('#stock-status');
const notification = document.querySelector('#notification');
let restockTimer;

function playRestock() {
  clearTimeout(restockTimer);
  stock.textContent = '품절';
  stock.classList.add('waiting');
  notification.classList.add('is-pending');
  notification.setAttribute('aria-hidden', 'true');
  restockTimer = setTimeout(() => {
    stock.textContent = '재입고';
    stock.classList.remove('waiting');
    notification.classList.remove('is-pending');
    notification.removeAttribute('aria-hidden');
  }, reduceMotion.matches ? 100 : 780);
}

replay.addEventListener('click', playRestock);

const watchPreview = document.querySelector('#watch-preview');
watchPreview.addEventListener('click', () => {
  const saved = watchPreview.getAttribute('aria-pressed') !== 'true';
  watchPreview.setAttribute('aria-pressed', String(saved));
  watchPreview.textContent = saved ? '관심 목록에 추가됨 ✓' : '관심 추가 ＋';
});

if ('IntersectionObserver' in window && !reduceMotion.matches) {
  document.documentElement.classList.add('motion-ready');
  const reveal = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-visible');
      if (entry.target.matches('.workbench')) playAssembly();
      if (entry.target.matches('.signal-stage')) playRestock();
      reveal.unobserve(entry.target);
    }
  }, { threshold: 0.14 });
  document.querySelectorAll('[data-reveal], .signal-stage, .ranking-showcase').forEach((element) => reveal.observe(element));
  void selectGrade('PG', false);
} else {
  void selectGrade('PG', false);
}

let frame = 0;
function updateScroll() {
  if (frame) return;
  frame = requestAnimationFrame(() => {
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    document.documentElement.style.setProperty('--progress', scrollable > 0 ? window.scrollY / scrollable : 0);
    if (!reduceMotion.matches) {
      document.documentElement.style.setProperty('--model-shift', Math.min(window.scrollY * 0.15, 75) + 'px');
    }
    frame = 0;
  });
}

window.addEventListener('scroll', updateScroll, { passive: true });
window.addEventListener('resize', updateScroll);
updateScroll();
