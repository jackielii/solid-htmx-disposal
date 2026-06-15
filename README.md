# Solid + HTMX reactive-scope disposal

A minimal reproduction answering: *does a SolidJS island get its reactive scope
disposed when HTMX swaps it out, and is that specifically because it's compiled as a
custom element?*

**Short answer: yes, and yes.** Disposal is driven by the custom element's
`disconnectedCallback`, which the browser fires automatically whenever the element
leaves the DOM — including an HTMX `innerHTML`/`outerHTML` swap. A plain Solid
component mounted with `render()` is *not* disposed on removal; its `render()` returns a
`dispose()` function that nobody calls, so it leaks unless you manually wire it to an
HTMX cleanup event.

## Run it

```bash
npm install
npm run dev   # http://localhost:5174
```

Open the console, watch the three tickers count, click **Swap the stage**, watch which
ones stop.

## The three cases

Each ticker runs a `setInterval` inside `onMount` and clears it in `onCleanup`. The
interval logs `[tick]` every second; `onCleanup` logs `[CLEANUP]`. So "did the scope get
disposed?" is directly observable: cleanup logged + ticks stopped = disposed.

- **A — custom element** (`solid-element`'s `customElement(...)`). `connectedCallback`
  creates the reactive root, `disconnectedCallback` disposes it.
- **B — plain `render()`, no wiring.** `render()` returns `dispose`, never called.
- **C — plain `render()` + `htmx:beforeCleanupElement` → `dispose()`.** Manual wiring.

## Observed result (real console output after the swap)

```
[CLEANUP] C: manual render() + htmx cleanup hook — scope disposed, interval cleared
[CLEANUP] A: custom element (solid-element) — scope disposed, interval cleared
[tick]    B: manual render(), no wiring → 50
[tick]    B: manual render(), no wiring → 51
[tick]    B: manual render(), no wiring → 52
... B keeps ticking forever, element long gone from the DOM ...
```

- **A** disposed automatically. ✅
- **C** disposed, but only because of the hand-written `htmx:beforeCleanupElement`
  listener. ✅ (with manual work)
- **B** leaked — interval still running after removal. ❌

## Why

HTMX swaps DOM by replacing nodes. It knows nothing about Solid's reactive ownership
graph. The only removal signal that crosses that boundary for free is the Custom Elements
lifecycle: `disconnectedCallback` is a browser guarantee, fired on disconnect regardless
of *how* the node was removed (`removeChild`, `innerHTML = ...`, `outerHTML` swap, etc.).
`solid-element` hooks `disconnectedCallback` to the root's `dispose()`, so wrapping a Solid
island as a custom element means HTMX-driven removal cleans up the scope without any
HTMX-specific code.

A bare `render()` has no such hook. You either call `dispose()` yourself or, in an
HTMX app, listen for `htmx:beforeCleanupElement` and call it there (case C). That works,
but it's the per-island teardown bookkeeping the custom-element approach lets you skip.

> Caveat worth stating in any public answer: this is about the *reactive scope*
> (`createEffect`/`onCleanup`/stores), not DOM nodes — the DOM is gone either way. The
> leak is timers, subscriptions, observers, and signal graphs that outlive the element.
