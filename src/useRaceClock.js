import { useEffect, useRef, useState } from 'react';

export function useRaceClock() {
  const clock = useRef({ startedAt: null, accumulated: 0 });
  const [elapsedMs, setElapsedMs] = useState(0);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return undefined;
    const timer = window.setInterval(() => {
      const { startedAt, accumulated } = clock.current;
      if (startedAt !== null) setElapsedMs(Math.round(accumulated + performance.now() - startedAt));
    }, 100);
    return () => window.clearInterval(timer);
  }, [running]);

  function start() {
    clock.current = { startedAt: performance.now(), accumulated: 0 };
    setElapsedMs(0);
    setRunning(true);
  }

  function pause() {
    const current = clock.current;
    if (current.startedAt !== null) {
      current.accumulated += performance.now() - current.startedAt;
      current.startedAt = null;
    }
    const elapsed = Math.round(current.accumulated);
    setElapsedMs(elapsed);
    setRunning(false);
    return elapsed;
  }

  function resume() {
    if (clock.current.startedAt === null) clock.current.startedAt = performance.now();
    setRunning(true);
  }

  function reset() {
    clock.current = { startedAt: null, accumulated: 0 };
    setElapsedMs(0);
    setRunning(false);
  }

  return { elapsedMs, start, pause, resume, reset };
}
