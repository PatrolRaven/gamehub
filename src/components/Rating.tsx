export default function Rating({ value }: { value: number }) {
  const color =
    value >= 4.7
      ? "text-emerald-300 bg-emerald-500/15"
      : value >= 4.4
        ? "text-lime-300 bg-lime-500/15"
        : "text-amber-300 bg-amber-500/15";
  return (
    <span
      className={`shrink-0 whitespace-nowrap rounded-md px-2 py-0.5 text-sm font-semibold ${color}`}
      title={`Рейтинг ${value.toFixed(1)} из 5`}
    >
      ★ {value.toFixed(1)}
    </span>
  );
}
