import { useEffect, useState } from 'react';

const TICK_MS = 100;
const HURRY_SECONDS = 5;

export function Countdown({ durationMs }: { durationMs: number }) {
  const [secondsLeft, setSecondsLeft] = useState(Math.ceil(durationMs / 1000));

  useEffect(() => {
    const endsAt = Date.now() + durationMs;
    const timer = setInterval(
      () =>
        setSecondsLeft(Math.max(0, Math.ceil((endsAt - Date.now()) / 1000))),
      TICK_MS,
    );
    return () => clearInterval(timer);
  }, [durationMs]);

  return (
    <div
      className="countdown"
      data-hurry={secondsLeft <= HURRY_SECONDS}
      role="timer"
      aria-label={`남은 시간 ${secondsLeft}초`}
    >
      <span className="countdown-track">
        <span
          className="countdown-bar"
          style={{ animationDuration: `${durationMs}ms` }}
        />
      </span>
      <strong>{secondsLeft}</strong>
    </div>
  );
}
