import type { CSSProperties } from "react";

const DOODLES = {
  question: (
    <>
      <path d="M17 17a7 7 0 1 1 10 6.3c-2 1-3 2.3-3 4.7v2" />
      <circle cx="24" cy="37" r="1.6" />
    </>
  ),
  star: <path d="M24 6l5.3 11 12 1.6-8.8 8.3 2.2 12L24 33l-10.7 5.9 2.2-12-8.8-8.3 12-1.6z" />,
  trophy: (
    <>
      <path d="M15 8h18v9a9 9 0 0 1-18 0z" />
      <path d="M15 11H8a6 6 0 0 0 7 7M33 11h7a6 6 0 0 1-7 7M24 26v7M16 40h16M19 33h10v7H19z" />
    </>
  ),
  mic: (
    <>
      <rect x="18" y="5" width="12" height="20" rx="6" />
      <path d="M12 21a12 12 0 0 0 24 0M24 33v9M17 42h14" />
    </>
  ),
};

export type DoodleName = keyof typeof DOODLES;

type QuizDoodleProps = {
  name: DoodleName;
  className?: string;
  style?: CSSProperties;
  strokeWidth?: number;
  fill?: string;
};

export function QuizDoodle({ name, className, style, strokeWidth = 2.5, fill = "none" }: Readonly<QuizDoodleProps>) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 48 48"
      fill={fill}
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      style={style}
    >
      {DOODLES[name]}
    </svg>
  );
}
