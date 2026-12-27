export function Slider({
  label,
  value,
  min,
  max,
  step,
  update,
  unit = '',
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  update: (n: number) => void;
  unit?: string;
}) {
  return (
    <label className="slider">
      <span>
        {label}
        <strong>
          {value}
          {unit}
        </strong>
      </span>
      <input
        type="range"
        aria-label={label}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => update(Number(e.target.value))}
        style={{ backgroundSize: (100 * (value - min)) / (max - min) + '% 100%' }}
      />
    </label>
  );
}
