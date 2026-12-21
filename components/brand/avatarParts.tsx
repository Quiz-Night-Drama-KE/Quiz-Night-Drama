/** Two dot eyes and a small smile, shared by most characters. cx is the gap from the centre. */
export function Eyes({ y = 34, gap = 8, size = 3.2 }: Readonly<{ y?: number; gap?: number; size?: number }>) {
  return (
    <>
      <circle cx={32 - gap} cy={y} r={size} fill="currentColor" />
      <circle cx={32 + gap} cy={y} r={size} fill="currentColor" />
    </>
  );
}
export function Smile({ y = 42, width = 6 }: Readonly<{ y?: number; width?: number }>) {
  return <path d={`M${32 - width} ${y} q${width} ${width * 0.8} ${width * 2} 0`} fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" />;
}
