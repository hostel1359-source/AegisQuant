import { memo } from 'react';

const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

/** Digits roll to their new value like a counter. Screen readers get the plain text. */
export const Rolling = memo(function Rolling({ value, className = '' }: { value: string; className?: string }) {
  const chars = [...value];
  return (
    <span className={`rolling ${className}`}>
      <span className="sr-only">{value}</span>
      <span aria-hidden="true">
        {chars.map((c, i) => {
          // keyed from the right so the decimals keep their place when the integer part grows
          const key = chars.length - i;
          if (c < '0' || c > '9') return <span key={key}>{c}</span>;
          return (
            <span key={key} className="rolling-digit">
              <span className="rolling-strip" style={{ transform: `translateY(${-Number(c) * 10}%)` }}>
                {DIGITS.map((d) => (
                  <i key={d}>{d}</i>
                ))}
              </span>
            </span>
          );
        })}
      </span>
    </span>
  );
});
