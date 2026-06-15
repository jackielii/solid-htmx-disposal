import { createSignal, onCleanup, onMount } from 'solid-js';

// A component with a real side effect that MUST be torn down: a running timer.
// If the reactive scope is disposed, onCleanup fires and the interval is cleared.
// If the scope is NOT disposed, the interval keeps running forever after the
// element is gone from the DOM — a leak.
export function Ticker(props) {
  const [count, setCount] = createSignal(0);

  onMount(() => {
    let n = 0;
    const id = setInterval(() => {
      n += 1;
      setCount(n);
      console.log(`[tick]    ${props.label} → ${n}`);
    }, 1000);

    onCleanup(() => {
      clearInterval(id);
      console.log(`[CLEANUP] ${props.label} — scope disposed, interval cleared`);
    });
  });

  return (
    <div>
      <strong>{props.label}</strong> — ticks: {count()}
    </div>
  );
}
