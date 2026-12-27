import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  Droplets,
  FlaskConical,
  HeartPulse,
  Lightbulb,
  Plus as PlusIcon,
  TriangleAlert,
} from 'lucide-react';
import { cargo } from './model';
import { Slider } from './Slider';

const pct = (n: number) => (100 * n) / 6 + '%';
function Chart({ limit, x, y, relax, ok }) {
  const top = (v: number) => Math.min(6, Math.max(0, limit - 4 * v));
  const end = Math.min(1, limit / 4);
  const kink = Math.max(0, (limit - 6) / 4);
  const points = [
    [0, 0],
    [0, top(0)],
    [kink, top(kink)],
    [end, top(end)],
    [end, 0],
  ];
  return (
    <div
      className="plot"
      role="img"
      aria-label={'구급상자 ' + x + '개, 물 ' + y + '리터. ' + (ok ? '허용 범위' : '한도 초과')}
    >
      <strong className="axis">물 y (L)</strong>
      {[0, 1, 2, 3, 4, 5, 6].map((v) => (
        <div key={v} className="gridline" style={{ bottom: pct(v) }}>
          <span>{v}</span>
        </div>
      ))}
      {relax && (
        <svg viewBox="0 0 1 6" preserveAspectRatio="none">
          <polygon
            points={points.map(([a, b]) => a + ',' + (6 - b)).join(' ')}
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      )}
      {[0, 1].map((v) => (
        <div
          className="bar"
          key={v}
          style={{
            left: v * 100 + '%',
            height: pct(top(v)),
            visibility: 4 * v > limit ? 'hidden' : 'visible',
          }}
        />
      ))}
      <span className="x0">안 싣기 · 0</span>
      <span className="x1">1개 싣기 · 1</span>
      <div className={'dot ' + (!ok ? 'bad' : '')} style={{ bottom: pct(y), left: x * 100 + '%' }}>
        <b style={{ [x > 0.5 ? 'right' : 'left']: '21px' }}>
          {x}개 · {y}L
        </b>
      </div>
    </div>
  );
}
export default function Cargo() {
  const [limit, setLimit] = useState(7.5);
  const [box, setBox] = useState(1);
  const [water, setWater] = useState(2);
  const [solved, solve] = useState(false);
  const [lp, relax] = useState(false);
  const [mip, bound] = useMemo(() => (solved ? [cargo(limit), cargo(limit, true)] : []), [limit, solved]);
  const mine = 30 * box + Math.round(10 * water);
  const { x, y, score } = solved ? (lp ? bound : mip) : { x: box, y: water, score: mine };
  const ok = x * 4 + y <= limit;
  const gap = solved ? bound.score - mip.score : 0;
  function reset() {
    solve(false);
    relax(false);
  }
  return (
    <div className="layout cargo">
      <section className="visual graph">
        <div className="mapHead">
          <span className="mapTitle">
            <FlaskConical />
            구호품 배송
          </span>
          <span className="math">4x + y ≤ {limit} kg</span>
        </div>
        <div className="chart">
          <Chart {...{ limit, x, y, ok }} relax={lp} />
        </div>
        <div className="caption" aria-live="polite">
          {solved ? (
            <>
              <b>{lp ? 'LP · 상자 분할 허용' : 'MILP · 상자는 통째로'}</b>
              <p>
                {lp
                  ? gap > 0
                    ? '상자 ' + x + '개로 계산하면 ' + gap + '점 높아요. 실제로는 상자를 쪼갤 수 없어요.'
                    : '이번에는 상자를 쪼개도 최고 점수가 같아요.'
                  : limit >= 4 * box + water
                    ? '내 점수 ' + mine + '점 · 최고 ' + mip.score + '점. LP를 눌러 상자를 쪼개 보세요.'
                    : '내 짐은 한도를 넘었어요. 허용 범위의 최고 점수는 ' + mip.score + '점이에요.'}
              </p>
            </>
          ) : (
            <>
              <b>MILP · 혼합 정수 선형 계획법</b>
              <p>상자 x는 0개나 1개, 물 y는 소수도 가능해요. 민트색 선 위에서 최고 점수를 찾아보세요.</p>
            </>
          )}
        </div>
      </section>
      <aside className="panel">
        <div className="row panelTitle">
          <h2>{solved ? '최적 조합' : '드론에 짐 싣기'}</h2>
          <span className="math">30x + 10y</span>
        </div>
        <p className="desc">무게 한도를 지키면서 구호품 점수를 최대로 높여 보세요.</p>
        <div className="row cargoScore">
          <span className={!ok ? 'warning' : ''}>
            {+(x * 4 + y).toFixed(2)} / {limit} kg
          </span>
          <b>{ok ? score + '점' : '한도 초과'}</b>
        </div>
        {solved ? (
          <div className="choices">
            {[mip, bound].map((s, i) => (
              <button key={i} aria-pressed={lp === !!i} onClick={() => relax(!!i)}>
                <div className="row">
                  <strong>{i ? 'LP' : 'MILP'}</strong>
                  <b>{s.score}점</b>
                </div>
                <span>
                  상자 {s.x}개 + 물 {s.y}L
                </span>
              </button>
            ))}
          </div>
        ) : (
          <div className="choices">
            <button aria-pressed={!!box} onClick={() => setBox(1 - box)}>
              <div className="row">
                <strong>
                  <HeartPulse />
                  구급상자 x
                </strong>
                <b>
                  {box}개 {box ? <Check /> : <PlusIcon />}
                </b>
              </div>
              <span>한 개 4kg · 30점</span>
            </button>
            <div className="water">
              <Slider label="물 y" min={0} max={6} step={0.1} value={water} unit=" L" update={setWater} />
              <span>
                <Droplets />
                1L당 1kg · 10점
              </span>
            </div>
          </div>
        )}
        <div className="capacity">
          <Slider label="무게 한도" min={2} max={10} step={0.5} value={limit} unit=" kg" update={setLimit} />
        </div>
        <div className="foot">
          <div className="hint">
            {!ok ? (
              <>
                <TriangleAlert />
                {+(x * 4 + y - limit).toFixed(2)}kg 줄여야 해요.
              </>
            ) : (
              <>
                <Lightbulb />
                {solved ? '두 결과를 눌러 그래프를 비교하세요.' : '상자를 누르거나 물의 양을 바꿔 보세요.'}
              </>
            )}
          </div>
          <button className="primary" onClick={() => (solved ? reset() : solve(true))}>
            {solved ? '다시 실어 보기' : 'MILP로 풀기'}
            <ArrowRight />
          </button>
        </div>
      </aside>
    </div>
  );
}
