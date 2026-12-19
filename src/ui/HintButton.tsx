// The hint button: one tap shows a nudge toward the next useful thing; each
// further tap says more, down to exactly what to do. The hint always fits
// where she is right now, because it is worked out from here.

import { useEffect, useState } from 'preact/hooks';

export type Hint = { key: string; steps: string[] };

/** `find` works the hint out; `changed` is whatever it is worked out from. */
export function HintButton({ find, changed }: { find: () => Hint | null; changed: unknown }) {
  const [hint, setHint] = useState<Hint | null>(null);
  const [step, setStep] = useState(0);
  const [open, setOpen] = useState(false);
  // Once she does something, the hint she was reading may be out of date: put it away.
  useEffect(() => setOpen(false), [changed]);
  const ask = () => {
    const h = find();
    if (!h) return;
    // The same advice as last time goes one step further; new advice starts from the nudge.
    setStep(hint && h.key === hint.key ? Math.min(step + (open ? 1 : 0), h.steps.length - 1) : 0);
    setHint(h);
    setOpen(true);
  };
  const more = hint && step < hint.steps.length - 1;
  return (
    <>
      <button class="frame-button" onClick={ask} aria-expanded={open}>
        Hint
      </button>
      {open && hint && (
        <div class="hint-card" role="status">
          <p>{hint.steps[step]}</p>
          <div class="hint-actions">
            {more && (
              <button class="frame-button" onClick={() => setStep(step + 1)}>
                {step === hint.steps.length - 2 ? 'Tell me exactly' : 'More help'}
              </button>
            )}
            <button class="frame-button" onClick={() => setOpen(false)}>
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}
