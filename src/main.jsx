import { render } from 'solid-js/web';
import { customElement } from 'solid-element';
import { Ticker } from './Ticker.jsx';

const stage = document.getElementById('stage');

// ---------------------------------------------------------------------------
// CASE A — Solid component compiled to a custom element via solid-element.
// solid-element wires the reactive root to the element lifecycle:
//   connectedCallback    → render + create root
//   disconnectedCallback → dispose the root (runs onCleanup)
// The browser fires disconnectedCallback whenever the element leaves the DOM,
// including HTMX innerHTML/outerHTML swaps. Disposal is automatic.
// ---------------------------------------------------------------------------
customElement('solid-ticker', { label: '' }, (props) => Ticker(props));

const ce = document.createElement('solid-ticker');
ce.setAttribute('label', 'A: custom element (solid-element)');
ce.className = 'ce';
stage.appendChild(ce);

// ---------------------------------------------------------------------------
// CASE B — plain Solid render() into a div, no lifecycle wiring.
// render() returns a dispose() function. Nobody calls it. When HTMX removes
// the host from the DOM, Solid is never told — the root stays alive and the
// interval keeps ticking. This is the leak.
// ---------------------------------------------------------------------------
const manualHost = document.createElement('div');
manualHost.className = 'manual';
stage.appendChild(manualHost);
render(() => <Ticker label="B: manual render(), no wiring" />, manualHost);

// ---------------------------------------------------------------------------
// CASE C — plain Solid render(), but we MANUALLY wire HTMX's cleanup event to
// call dispose(). This is the "manual teardown hooks against htmx events" that
// the custom element approach lets you avoid. It works — but you had to write it.
// ---------------------------------------------------------------------------
const wiredHost = document.createElement('div');
wiredHost.className = 'wired';
stage.appendChild(wiredHost);
const disposeWired = render(() => <Ticker label="C: manual render() + htmx cleanup hook" />, wiredHost);
wiredHost.addEventListener('htmx:beforeCleanupElement', () => disposeWired());
