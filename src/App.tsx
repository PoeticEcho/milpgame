import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChartNoAxesCombined,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Crosshair,
  Drone,
  FlaskConical,
  House,
  Lightbulb,
  Map,
  Minus,
  Plus,
  RotateCcw,
  Shuffle,
  SlidersHorizontal,
  Target,
  TriangleAlert,
  Undo2,
  Volume2,
  VolumeX,
  X,
  type LucideIcon,
} from 'lucide-react';
import { base, example, generate, measure, optimal, sample, type Point, type Routes } from './model';
import { Slider } from './Slider';
import Cargo from './Cargo';

const names = ['알파', '브라보'];
const tone = ['alpha', 'bravo'];
const pages = ['경로 실험', 'MILP 맛보기', '원리 노트'];
const icons = [Map, FlaskConical, BookOpen];
const fmt = (value: number) => value.toLocaleString('ko-KR');
const blank = (): Routes => [[], []];
const digits = (n: number) => n.toFixed(1);

function Tool({
  title,
  icon: Icon,
  click,
  disabled = false,
}: {
  title: string;
  icon: LucideIcon;
  click: () => void;
  disabled?: boolean;
}) {
  return (
    <button className="tool" title={title} aria-label={title} onClick={click} disabled={disabled}>
      <Icon size={18} />
    </button>
  );
}

function Flight({
  path,
  nodes,
  index,
  ghost = false,
}: {
  path: number[];
  nodes: Point[];
  index: number;
  ghost?: boolean;
}) {
  if (!path.length) return null;
  const points = [base, ...path.map((id) => nodes[id - 1]), base];
  return (
    <div className={'flight ' + tone[index] + (ghost ? ' ghost' : '')} aria-hidden="true">
      <svg viewBox="0 0 500 400" preserveAspectRatio="none">
        <polyline points={points.map((p) => p.x + ',' + p.y).join(' ')} vectorEffect="non-scaling-stroke" />
      </svg>
      {!ghost &&
        points.slice(1).map((p, i) => {
          const a = points[i];
          if (path.length === 1 && i === 1) return null;
          const ratio = i === 0 ? 0.54 : 0.5;
          return (
            <span
              className={i === 0 ? 'craft' : 'direction'}
              key={i}
              style={{
                left: (a.x + (p.x - a.x) * ratio) / 5 + '%',
                top: (a.y + (p.y - a.y) * ratio) / 4 + '%',
              }}
            >
              {i === 0 ? (
                <Drone />
              ) : (
                <ChevronRight style={{ transform: 'rotate(' + Math.atan2(p.y - a.y, p.x - a.x) + 'rad)' }} />
              )}
            </span>
          );
        })}
    </div>
  );
}

type Result = ReturnType<typeof optimal>;
function Lab({ openHelp }: { openHelp: () => void }) {
  const [nodes, setNodes] = useState(sample);
  const [fuel, setFuel] = useState(650);
  const [paths, setPaths] = useState<Routes>(example);
  const [active, setActive] = useState(0);
  const [solution, setSolution] = useState<Result | null>(null);
  const [mode, setMode] = useState(1);
  const [message, notify] = useState('');
  const [history, setHistory] = useState<Routes[]>([]);
  const [elapsed, setElapsed] = useState(0);
  const start = useRef<number | null>(null);
  const timer = useRef<number>(undefined);
  const config = useRef<HTMLDialogElement>(null);
  const mine = paths.map((path) => measure(nodes, path));
  const total = mine[0].val + mine[1].val;
  const invalid = mine.some((m) => m.dist > fuel);
  const shown = solution && mode !== 0 ? solution.paths : paths;
  const count = shown.flat().length;
  const max = nodes.reduce((s, n) => s + n.val, 0);
  function warn(text: string) {
    notify(text);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => notify(''), 3200);
  }
  useEffect(() => () => clearTimeout(timer.current), []);
  function change(next: Routes) {
    if (start.current === null) start.current = performance.now();
    setHistory((h) => [...h.slice(-49), paths]);
    setPaths(next);
    notify('');
  }
  function choose(id: number) {
    if (solution) return;
    if (paths[1 - active].includes(id))
      return warn(names[1 - active] + '가 방문해요. 먼저 그 드론에서 지점을 빼 주세요.');
    const next: Routes = [...paths];
    const path = paths[active];
    if (path.includes(id)) next[active] = path.filter((i) => i !== id);
    else {
      next[active] = [...path, id];
      const excess = measure(nodes, next[active]).dist - fuel;
      if (excess > 0)
        return warn('기지 복귀까지 ' + digits(excess) + ' 초과해요. 지점을 빼거나 한도를 늘려 보세요.');
    }
    change(next);
  }
  function fresh(next: Point[]) {
    setNodes(next);
    setPaths(blank());
    setSolution(null);
    setHistory([]);
    setActive(0);
    notify('');
    start.current = null;
  }
  function resize(n: number) {
    setNodes(generate(n, nodes));
    setPaths([paths[0].filter((i) => i <= n), paths[1].filter((i) => i <= n)]);
    setHistory([]);
    notify('');
    setSolution(null);
  }
  function compare() {
    setElapsed(start.current === null ? 0 : (performance.now() - start.current) / 1000);
    setSolution(optimal(nodes, fuel));
    setMode(1);
    notify('');
  }
  const controls = (
    <div className="conditions">
      <h3>
        <SlidersHorizontal />
        실험 조건
      </h3>
      <div className="counter">
        <span>지점 수</span>
        <div>
          <Tool
            icon={Minus}
            click={() => resize(nodes.length - 1)}
            title="지점 줄이기"
            disabled={nodes.length <= 5}
          />
          <b>{nodes.length}</b>
          <Tool
            icon={Plus}
            click={() => resize(nodes.length + 1)}
            title="지점 늘리기"
            disabled={nodes.length >= 11}
          />
        </div>
      </div>
      <Slider
        label="드론별 왕복 한도"
        min={300}
        max={1500}
        value={fuel}
        step={50}
        update={(v) => {
          setFuel(v);
          notify('');
        }}
      />
    </div>
  );

  return (
    <div className="layout">
      <section className="map visual" aria-label="비행 지도">
        <div className="mapHead">
          <span className="mapTitle">
            <Crosshair />
            비행 지도{' '}
            <span>
              {count} / {nodes.length} 방문
            </span>
          </span>
          <button onClick={() => fresh(generate(nodes.length))}>
            <Shuffle />새 지도
          </button>
        </div>
        <div className="field">
          {solution &&
            mode === 2 &&
            paths.map((path, i) => <Flight path={path} nodes={nodes} index={i} key={'my' + i} ghost />)}
          {shown.map((path, i) => (
            <Flight path={path} nodes={nodes} index={i} key={i} />
          ))}
          <div className="home">
            <House />
            <strong>BASE</strong>
          </div>
          {nodes.map(({ x, y, val }, i) => {
            const j = shown.findIndex((route) => route.includes(i + 1));
            const step = j < 0 ? 0 : shown[j].indexOf(i + 1) + 1;
            const label =
              i + 1 + '번 지점, ' + val + '점' + (j >= 0 ? ' · ' + names[j] + ' ' + step + '번째' : '');
            return (
              <button
                key={i}
                title={label}
                aria-label={label}
                aria-pressed={j >= 0}
                disabled={!!solution}
                onClick={() => choose(i + 1)}
                style={{ left: x / 5 + '%', top: y / 4 + '%' }}
                className={'pin ' + (tone[j] || 'free')}
              >
                {val}
                {j >= 0 && <sup>{step}</sup>}
              </button>
            );
          })}
        </div>
        <div className="legend">
          {solution ? (
            <div className="seg">
              {['내 경로', '최적 경로', '겹쳐 보기'].map((v, i) => (
                <button key={v} aria-pressed={mode === i} onClick={() => setMode(i)}>
                  {v}
                </button>
              ))}
            </div>
          ) : (
            <>
              <span>
                <i className="alpha" />
                알파
              </span>
              <span>
                <i className="bravo" />
                브라보
              </span>
              <span>
                <i />
                미방문
              </span>
              <span className="legendNote">원 안의 숫자 = 점수</span>
            </>
          )}
        </div>
        <div role="status" className={'toast' + (message ? ' visible' : '')}>
          {message && (
            <>
              <TriangleAlert />
              {message}
            </>
          )}
        </div>
      </section>
      <aside className="panel">
        <div className="row panelTitle">
          <h2>{solution ? '경로 비교' : '경로 설계'}</h2>
          {solution ? (
            <button onClick={() => setSolution(null)} className="link">
              <ArrowLeft />
              편집
            </button>
          ) : (
            <div className="actions">
              <button className="config" onClick={() => config.current.showModal()}>
                <SlidersHorizontal />
                조건
              </button>
              <Tool
                icon={Undo2}
                title="실행 취소"
                disabled={!history.length}
                click={() => {
                  setPaths(history[history.length - 1]);
                  setHistory(history.slice(0, -1));
                  notify('');
                }}
              />
              <Tool
                icon={RotateCcw}
                title="경로 비우기"
                disabled={!paths.flat().length}
                click={() => {
                  change(blank());
                  setActive(0);
                  start.current = null;
                }}
              />
            </div>
          )}
        </div>
        {!solution ? (
          <p className="desc">두 드론이 기지로 돌아올 수 있게 경로를 짜고 점수를 모으세요.</p>
        ) : null}
        <div className={'score ' + (solution ? 'twos' : '')}>
          {solution ? (
            <>
              <span>
                내 점수 <b>{invalid ? '한도 초과' : total}</b>
              </span>
              <span>
                최적 점수 <b>{solution.score}</b>
              </span>
            </>
          ) : (
            <>
              <span>
                <Target />
                획득 점수
              </span>
              <div>
                <b>{invalid ? '—' : total}</b> / {max}점
              </div>
            </>
          )}
        </div>
        <div className="fleet">
          {shown.map((p, i) => {
            const m = measure(nodes, p);
            return (
              <button
                className={'card ' + tone[i] + (m.dist > fuel ? ' over' : '')}
                key={i}
                disabled={!!solution}
                aria-pressed={!solution && i === active}
                onClick={() => {
                  setActive(i);
                  notify('');
                }}
              >
                <div className="row">
                  <strong>
                    <Drone />
                    {names[i]}
                  </strong>
                  <span className="points">{m.val}점</span>
                  {!solution && i === active && <Check className="check" />}
                </div>
                <div className="row used">
                  <span>왕복 거리</span>
                  <span>
                    <b>{digits(m.dist)}</b> / {fuel}
                  </span>
                </div>
                <div className="track">
                  <div style={{ width: Math.min(100, (m.dist / fuel) * 100) + '%' }} />
                </div>
              </button>
            );
          })}
        </div>
        {solution ? (
          <div className="analysis">
            <h3>
              <ChartNoAxesCombined />
              {invalid
                ? '현재 경로는 한도 초과'
                : solution.score === total
                  ? '최고 점수를 찾았어요!'
                  : solution.score - total + '점을 더 모을 수 있어요'}
            </h3>
            <p>
              {mode === 2
                ? '흰 점선은 내 경로, 색 실선은 최적 경로예요.'
                : '왕복 한도 안에서 점수가 같으면 두 경로의 총거리가 짧은 쪽을 골라요.'}
            </p>
            <small>
              첫 편집 후 {digits(elapsed)}초 · 동적 계획법 {solution.ms.toFixed(2)} ms
            </small>
          </div>
        ) : (
          controls
        )}
        <div className="foot">
          <button className={'hint ' + (invalid && !solution ? 'warning' : '')} onClick={openHelp}>
            {invalid && !solution ? (
              <>
                <TriangleAlert />
                한도를 늘리거나 지점을 빼세요.
              </>
            ) : (
              <>
                <Lightbulb />
                {solution
                  ? mode === 2
                    ? '흰 점선은 내 경로예요.'
                    : '동적 계획법으로 계산한 결과예요.'
                  : '드론을 고른 뒤 지점을 눌러 보세요.'}
              </>
            )}
          </button>
          <button className="primary" onClick={solution ? () => setSolution(null) : compare}>
            {solution ? '내 경로 다듬기' : '최적 경로와 비교'}
            <ArrowRight />
          </button>
        </div>
      </aside>
      <dialog ref={config}>
        {controls}
        <button className="primary" onClick={() => config.current.close()}>
          적용
        </button>
      </dialog>
    </div>
  );
}

function Header({ page, setPage, help }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [sound, setSound] = useState(false);
  function music() {
    if (sound) audio.current.pause();
    else audio.current.play().catch(() => setSound(false));
  }
  return (
    <header>
      <h1>
        <span>
          <Drone />
        </span>
        MILP <em>Drone Lab</em>
      </h1>
      <nav aria-label="실험 선택">
        {pages.map((title, i) => {
          const Icon = icons[i];
          return (
            <button key={title} onClick={() => setPage(i)} aria-current={i === page ? 'page' : undefined}>
              <Icon />
              {title}
            </button>
          );
        })}
      </nav>
      <div className="actions">
        <audio
          ref={audio}
          loop
          preload="none"
          src="/find_the_apex.mp3"
          onPlay={() => setSound(true)}
          onPause={() => setSound(false)}
        />
        <Tool title={sound ? '음악 끄기' : '음악 켜기'} icon={sound ? Volume2 : VolumeX} click={music} />
        <Tool icon={CircleHelp} title="사용 방법" click={help} />
      </div>
    </header>
  );
}

const topics = [
  [
    '혼합 정수 선형 계획법',
    'MILP는 무엇을 정할지, 지켜야 할 규칙은 무엇인지, 어떤 결과가 가장 좋은지를 수식으로 적는 방법이에요.',
    '구급상자 수 x는 0 또는 1이고 물의 양 y는 3.5처럼 소수도 돼요. 이 두 종류의 변수를 섞어서 ‘혼합 정수’라고 불러요.',
    '4x + y ≤ 7.5',
    '무게 제한이 7.5kg이라면 상자 한 개를 실었을 때 물은 최대 3.5L예요.',
  ],
  [
    '왜 ‘선형’일까요?',
    '변수에 고정된 수를 곱하고 더해요. 변수끼리 곱하거나 제곱하는 항은 들어가지 않아요.',
    '점수를 최대화하는 식을 목적함수, 무게나 물의 양을 제한하는 식을 제약식이라고 해요.',
    '최대화   30x + 10y',
    '물 1L마다 10점씩 늘고 구급상자 한 개는 30점이에요.',
  ],
  [
    '경로도 식으로 쓸 수 있나요?',
    '가능해요. 드론마다 기지에서 출발해 돌아오는 후보 경로를 만들고 각 경로의 선택 여부를 0 또는 1로 놓아요.',
    '드론마다 하나씩만 고르고 같은 지점은 두 번 맡지 않아요. 비행하지 않는 선택도 허용해요.',
    '거리 A ≤ 한도,  거리 B ≤ 한도',
    '경로별 거리와 점수는 미리 계산할 수 있어요. 선택한 경로의 점수 합을 가장 크게 만들어요.',
  ],
  [
    '왜 점점 어려워질까요?',
    '방문할 곳을 고르는 배낭 문제와 순서를 정하는 외판원 문제의 특징이 함께 있어요.',
    '각 지점을 알파, 브라보, 미방문으로 나누는 방법만 해도 아래와 같아요. 방문 순서까지 고려하면 더 늘어나요.',
    '',
    '경로 실험은 각 방문 조합과 마지막 위치별로 최단 거리를 한 번만 구해요. 이렇게 작은 문제의 답을 재사용하는 방법이 동적 계획법이에요.',
  ],
  [
    'MILP는 어떻게 풀까요?',
    '상자를 쪼갤 수 있다고 가정하면 선형 계획법(LP)으로 풀 수 있어요. 이때 최고 점수는 정수 조건을 지킬 때보다 낮아지지 않아요.',
    '답이 상자 0.375개라면, 상자를 안 싣는 경우와 한 개 싣는 경우로 나눠 볼 수 있어요.',
    'x = 0  또는  x = 1',
    '최고 기록을 넘지 못하는 가지는 더 살펴볼 필요가 없어요. 이 방법을 분기 한정법이라고 해요.',
  ],
];
function Notes({ go }) {
  const [index, set] = useState(0);
  const [n, number] = useState(8);
  const [title, p, q, formula, detail] = topics[index];
  return (
    <section className="notes visual">
      <article key={index}>
        <div className="row">
          <h3>
            <BookOpen />
            원리 노트
          </h3>
          <small>
            {index + 1} / {topics.length}
          </small>
        </div>
        <h2>{title}</h2>
        <p>{p}</p>
        <p>{q}</p>
        <div className="formula">
          {formula || (
            <>
              <b>
                3<sup>{n}</sup> = {fmt(3 ** n)}가지
              </b>
              <Slider label="지점 수" min={5} max={20} step={1} value={n} update={number} />
            </>
          )}
        </div>
        <p>{detail}</p>
        <div className="row">
          <Tool title="이전" disabled={!index} icon={ChevronLeft} click={() => set(index - 1)} />
          <button className="link" onClick={() => go(1)}>
            MILP 맛보기
          </button>
          <button className="link" onClick={() => (index === topics.length - 1 ? go(0) : set(index + 1))}>
            {index === topics.length - 1 ? '경로 실험' : '다음'}
            <ChevronRight />
          </button>
        </div>
      </article>
    </section>
  );
}

export default function App() {
  const hashPage = () => (location.hash === '#milp' ? 1 : location.hash === '#notes' ? 2 : 0);
  const [page, changePage] = useState(hashPage);
  function setPage(index: number) {
    location.hash = ['routes', 'milp', 'notes'][index];
  }
  useEffect(() => {
    const listener = () => changePage(hashPage());
    window.addEventListener('hashchange', listener);
    return () => window.removeEventListener('hashchange', listener);
  }, []);
  const help = useRef<HTMLDialogElement>(null);
  function guide() {
    help.current.showModal();
  }
  return (
    <>
      <Header page={page} setPage={setPage} help={guide} />
      <main>
        <div hidden={page !== 0}>
          <Lab openHelp={guide} />
        </div>
        <div hidden={page !== 1}>
          <Cargo />
        </div>
        <div hidden={page !== 2}>
          <Notes go={setPage} />
        </div>
      </main>
      <dialog ref={help}>
        <div className="row">
          <h2>{pages[page]}</h2>
          <Tool title="닫기" icon={X} click={() => help.current.close()} />
        </div>
        {page === 0 ? (
          <>
            <p>
              처음엔 예시 경로가 있어요. 알파 또는 브라보를 고르고 지도에서 지점을 눌러 보세요. 원 안은 점수,
              작은 숫자는 방문 순서예요. 다시 누르면 빠져요.
            </p>
            <p>
              점수는 지점마다 한 번만 얻어요. 두 드론은 각각 거리 한도 안에서 기지로 돌아와야 해요. 한 대를
              기지에 남겨도 돼요.
            </p>
            <p>경로 실험은 동적 계획법으로 최적해를 구해요. 실제 MILP 계산은 ‘MILP 맛보기’에서 체험하세요.</p>
          </>
        ) : (
          <p>
            구급상자 한 개는 4kg이고 물 1L는 1kg이에요. 한도를 바꾸며 상자를 쪼갤 수 있을 때와 없을 때의 최고
            점수를 비교해 보세요.
          </p>
        )}
        <button
          className="primary"
          onClick={() => {
            help.current.close();
            setPage(page === 1 ? 2 : 1);
          }}
        >
          {page === 1 ? '원리 노트' : 'MILP 맛보기'}
          <ArrowRight />
        </button>
      </dialog>
    </>
  );
}
