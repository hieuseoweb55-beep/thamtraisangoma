export type Mood = 'normal' | 'happy' | 'wink' | 'love' | 'wow' | 'sad' | 'cry' | 'angry' | 'sleepy';

const INK = '#16201d';
const line = { fill: 'none', stroke: INK, strokeWidth: 3.5, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
const eye = (cx: number, big = false) => (
  <g key={cx}>
    <ellipse cx={cx} cy="47" rx={big ? 8 : 7} ry={big ? 9 : 8} fill={INK} />
    <circle cx={cx + 2.5} cy="43.5" r="3" fill="#fff" />
    <circle cx={cx - 2.5} cy="50.5" r="1.5" fill="#fff" />
  </g>
);
const heartEye = (cx: number) => <path key={cx} transform={`translate(${cx} 47)`} d="M0 8C-10 1-10-8-4-8-1-8 0-5 0-5S1-8 4-8C10-8 10 1 0 8z" fill="#e11d48" />;
const mouth = (d: string, fill = 'none') => <path d={d} {...line} strokeWidth={2.2} fill={fill} />;

/** Nét mặt của bé, vẽ trong khung 80x84. */
export default function MascotFace({ mood }: { mood: Mood }) {
  const open = mouth('M33 55q7 14 14 0z', '#9f1239');
  return (
    <g>
      {mood === 'normal' && <><g className="mascot-eyes"><g className="mascot-blink">{eye(28)}{eye(52)}</g></g>{mouth('M35 56q2.5 4 5 0q2.5 4 5 0')}</>}
      {mood === 'happy' && <><path d="M22 48q6-9 12 0M46 48q6-9 12 0" {...line} />{open}</>}
      {mood === 'wink' && <>{eye(28)}<path d="M46 47q6-7 12 0" {...line} />{open}<path d="M40 61q1 6 6 3z" fill="#fb7185" /></>}
      {mood === 'love' && <>{heartEye(28)}{heartEye(52)}{open}</>}
      {mood === 'wow' && <><g className="mascot-eyes">{eye(28, true)}{eye(52, true)}</g><ellipse cx="40" cy="61" rx="4.5" ry="5.5" fill="#9f1239" stroke={INK} strokeWidth="2" /></>}
      {mood === 'sad' && <><g className="mascot-eyes">{eye(28)}{eye(52)}</g><path d="M20 38l11-4M60 38l-11-4" {...line} strokeWidth={2.5} />{mouth('M34 61q6-7 12 0')}</>}
      {mood === 'cry' && (
        <>
          <path d="M23 43l10 5-10 4M57 43l-10 5 10 4" {...line} />
          <path d="M33 63q7-12 14 0z" fill="#9f1239" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
          <g fill="#38bdf8"><path className="mascot-tear" d="M23 52q-6 9 0 11t0-11z" /><path className="mascot-tear mascot-tear2" d="M57 52q-6 9 0 11t0-11z" /></g>
        </>
      )}
      {mood === 'angry' && (
        <>
          <g className="mascot-eyes">{eye(28)}{eye(52)}</g>
          <path d="M19 34l16 7M61 34l-16 7" {...line} />
          {mouth('M34 61q6-5 12 0')}
          <path d="M9 12q5 2 7-4M9 18q6-2 8 5M22 8q-5 3-1 8M22 22q-4-3 1-7" fill="none" stroke="#e11d48" strokeWidth="2.5" strokeLinecap="round" />
        </>
      )}
      {mood === 'sleepy' && (
        <>
          <path d="M22 48q6 5 12 0M46 48q6 5 12 0" {...line} />
          <circle cx="40" cy="60" r="3" fill="#9f1239" />
          <g fill="#0f766e" fontWeight="700"><text className="mascot-zzz" x="4" y="16" fontSize="11">z</text><text className="mascot-zzz mascot-zzz2" x="12" y="8" fontSize="15">Z</text></g>
        </>
      )}
      <ellipse cx="19" cy="57" rx="6" ry="3.5" fill="#fb7185" opacity={mood === 'angry' ? 1 : 0.75} />
      <ellipse cx="61" cy="57" rx="6" ry="3.5" fill="#fb7185" opacity={mood === 'angry' ? 1 : 0.75} />
    </g>
  );
}
