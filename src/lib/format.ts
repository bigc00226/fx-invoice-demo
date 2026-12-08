/** 小数第2位で丸める（浮動小数点の誤差を避ける） */
export function r2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

const nf0 = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const nf2 = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function fmt0(n: number): string {
  return nf0.format(n);
}

export function fmt2(n: number): string {
  return nf2.format(n);
}

export function fmtSigned2(n: number): string {
  if (n === 0) return "0.00";
  return (n > 0 ? "+" : "−") + nf2.format(Math.abs(n));
}

export function fmtSigned0(n: number): string {
  if (n === 0) return "0";
  return (n > 0 ? "+" : "−") + nf0.format(Math.abs(n));
}

/** レートは書類の桁数どおり（最低2桁、最大4桁） */
export function fmtRate(n: number): string {
  return n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 4 });
}

export function fmtPct(n: number): string {
  return `${Math.round(n * 100)}%`;
}

function pad(n: number) {
  return String(n).padStart(2, "0");
}

/** ISO 文字列を日本時間で表示する（サーバーとブラウザのタイムゾーン差に左右されない） */
export function fmtJst(iso: string, withSeconds = false): string {
  const d = new Date(new Date(iso).getTime() + 9 * 3600 * 1000);
  const base = `${d.getUTCFullYear()}/${pad(d.getUTCMonth() + 1)}/${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
  return withSeconds ? `${base}:${pad(d.getUTCSeconds())}` : base;
}

export function fmtDateJa(isoDate: string): string {
  const [y, m, d] = isoDate.split("-");
  return `${y}/${m}/${d}`;
}
