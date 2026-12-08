import React, { useEffect, useId, useRef, useState } from 'react';
import { type InvestorLensId, type InvestorTrajectoryResult } from '../lib/economics';
import { formatCompactCurrency, formatCurrency, formatMultiple } from '../lib/format';

export interface InvestorBriefingModalProps {
  isOpen: boolean;
  onClose: () => void;
  trajectory: InvestorTrajectoryResult;
  activeLens: InvestorLensId;
}

export function InvestorBriefingModal({
  isOpen,
  onClose,
  trajectory,
  activeLens,
}: InvestorBriefingModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const emailInputRef = useRef<HTMLInputElement | null>(null);
  const titleId = useId();
  const nameId = useId();
  const emailId = useId();
  const emailErrorId = useId();
  const firmId = useId();
  const noteId = useId();

  const [investorName, setInvestorName] = useState('');
  const [investorEmail, setInvestorEmail] = useState('');
  const [firmName, setFirmName] = useState('');
  const [notes, setNotes] = useState('');
  const [touchedEmail, setTouchedEmail] = useState(false);
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [dialogStatus, setDialogStatus] = useState<{
    tone: 'success' | 'error';
    message: string;
  } | null>(null);

  const isEmailValidFormat = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(investorEmail.trim());
  const emailInvalid =
    (submitAttempted && !isEmailValidFormat) ||
    (touchedEmail && investorEmail.trim().length > 0 && !isEmailValidFormat);

  // Clear stale confirmation banner whenever modeled parameters or active lens change
  useEffect(() => {
    setDialogStatus(null);
  }, [
    activeLens,
    trajectory.input.checkSize,
    trajectory.input.postMoneyCap,
    trajectory.year2Arr,
    trajectory.moic,
  ]);

  // Open/close native <dialog> via showModal() per Modern Web Guidance
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) {
      setDialogStatus(null);
      setSubmitAttempted(false);
      if (typeof dialog.showModal === 'function') {
        dialog.showModal();
      } else {
        dialog.setAttribute('open', '');
      }
      // Focus primary first input on fine-pointer desktop without popping mobile virtual keyboard
      const prefersFinePointer =
        typeof window !== 'undefined' && typeof window.matchMedia === 'function'
          ? window.matchMedia('(pointer: fine)').matches
          : true;
      if (prefersFinePointer) {
        nameInputRef.current?.focus();
      }
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  // Light-dismiss fallback for browsers without native dialog `closedby="any"` support
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleNativeClose = () => {
      dialog.returnValue = '';
      setDialogStatus(null);
      setSubmitAttempted(false);
      onClose();
    };
    dialog.addEventListener('close', handleNativeClose);

    let cleanupOutside: (() => void) | undefined;
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      let pressedOutside = false;
      const isOutside = (e: PointerEvent) => {
        const r = dialog.getBoundingClientRect();
        return (
          e.clientX < r.left ||
          e.clientX > r.right ||
          e.clientY < r.top ||
          e.clientY > r.bottom
        );
      };
      const onPointerDown = (e: PointerEvent) => {
        pressedOutside = isOutside(e);
      };
      const onPointerUp = (e: PointerEvent) => {
        if (pressedOutside && isOutside(e)) {
          dialog.close();
        }
      };
      dialog.addEventListener('pointerdown', onPointerDown);
      dialog.addEventListener('pointerup', onPointerUp);
      cleanupOutside = () => {
        dialog.removeEventListener('pointerdown', onPointerDown);
        dialog.removeEventListener('pointerup', onPointerUp);
      };
    }

    return () => {
      dialog.removeEventListener('close', handleNativeClose);
      cleanupOutside?.();
    };
  }, [onClose]);

  const lensLabel =
    activeLens === 'pe'
      ? 'Private Equity Operating Partner / Growth'
      : activeLens === 'sovereign'
        ? 'Sovereign Fund / Strategic Cloud Ecosystem'
        : 'Pre-Seed / Seed Venture Capital';

  const buildBriefingText = () => {
    const lines = [
      `Hi Tolani,`,
      ``,
      `We reviewed the EvalGate AI interactive Pre-Seed briefing and would like to schedule a 15-minute intro & live shadow-gateway demo.`,
      ``,
      `Investor / Firm: ${investorName || 'Prospective Investor'}${firmName ? ` (${firmName})` : ''}`,
      `Work Email: ${investorEmail.trim() || 'Not specified'}`,
      `Mandate Lens: ${lensLabel}`,
      `Modeled Pre-Seed Check: ${formatCurrency(trajectory.input.checkSize)} at ${formatCompactCurrency(trajectory.input.postMoneyCap)} post-money cap`,
      `Modeled 24-Mo Trajectory: ${formatCompactCurrency(trajectory.year2Arr)} Yr-2 ARR -> ${formatCompactCurrency(trajectory.investorYear2Value)} stake (${formatMultiple(trajectory.moic)} MOIC)`,
    ];
    if (notes.trim()) {
      lines.push(``, `Notes: ${notes.trim()}`);
    }
    return lines.join('\n');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouchedEmail(true);
    setSubmitAttempted(true);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(investorEmail.trim())) {
      setDialogStatus(null);
      emailInputRef.current?.focus();
      return;
    }

    const body = buildBriefingText();
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(body);
      }
    } catch {
      // Clipboard optional fallback
    }
    setDialogStatus({
      tone: 'success',
      message: 'Briefing memo copied to clipboard and opened in your email client for tolaniakinola@gmail.com.',
    });

    const subject = encodeURIComponent(
      `EvalGate AI Pre-Seed Intro — ${firmName || investorName || formatCompactCurrency(trajectory.input.checkSize)}`
    );
    const mailtoHref = `mailto:tolaniakinola@gmail.com?subject=${subject}&body=${encodeURIComponent(
      body
    )}`;
    window.location.href = mailtoHref;
  };

  const handleCopyOnly = async () => {
    const body = buildBriefingText();
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(body);
      }
      setDialogStatus({
        tone: 'success',
        message: 'Formatted Pre-Seed briefing memo copied to clipboard for tolaniakinola@gmail.com.',
      });
    } catch {
      setDialogStatus({
        tone: 'error',
        message: 'Clipboard unavailable in this browser context; email tolaniakinola@gmail.com directly.',
      });
    }
  };

  // Native <dialog>: no role="dialog" or aria-modal needed per Modern Web Guidance.
  // All status & validation announcements remain inside <dialog> top-layer (never behind inert ::backdrop).
  return (
    <dialog
      ref={dialogRef}
      className="eg-dialog"
      aria-labelledby={titleId}
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="eg-dialog-body">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: '1rem',
          }}
        >
          <div>
            <div
              className="mono"
              style={{ fontSize: '0.76rem', color: 'var(--eg-emerald)', fontWeight: 700 }}
            >
              $500K Pre-Seed Data Room &amp; Live Demo
            </div>
            <h1
              id={titleId}
              style={{
                fontSize: '1.35rem',
                fontWeight: 800,
                margin: '0.2rem 0 0.35rem 0',
                lineHeight: 1.25,
              }}
            >
              Schedule a 15-Minute Intro with Tolani Akinola
            </h1>
          </div>

          <button
            type="button"
            className="eg-btn eg-btn-secondary eg-btn-sm"
            aria-label="Close intro dialog"
            onClick={() => dialogRef.current?.close()}
          >
            Close
          </button>
        </div>

        <div
          style={{
            padding: '0.75rem 0.9rem',
            borderRadius: 'var(--eg-radius-sm)',
            backgroundColor: 'var(--eg-emerald-soft)',
            border: '1px solid var(--eg-emerald-border)',
            fontSize: '0.82rem',
            color: 'var(--eg-ink)',
          }}
        >
          <strong>Attached Model Snapshot:</strong>{' '}
          <span className="mono">
            {formatCurrency(trajectory.input.checkSize)} check &rarr;{' '}
            {formatCompactCurrency(trajectory.investorYear2Value)} 24-mo stake (
            {formatMultiple(trajectory.moic)} MOIC)
          </span>
        </div>

        <form onSubmit={handleSubmit} className="eg-form-grid" noValidate>
          <div className="eg-equal-col" style={{ gap: '0.75rem' }}>
            <div className="eg-field">
              <label htmlFor={nameId}>Your Name</label>
              <input
                ref={nameInputRef}
                id={nameId}
                name="investorName"
                type="text"
                autoComplete="name"
                className="eg-input"
                placeholder="Jordan Partner…"
                value={investorName}
                onChange={(e) => {
                  setInvestorName(e.currentTarget.value);
                  setDialogStatus(null);
                }}
              />
            </div>

            <div className="eg-field">
              <label htmlFor={firmId}>Fund or Organization</label>
              <input
                id={firmId}
                name="firmName"
                type="text"
                autoComplete="organization"
                className="eg-input"
                placeholder="Apex Ventures / PE…"
                value={firmName}
                onChange={(e) => {
                  setFirmName(e.currentTarget.value);
                  setDialogStatus(null);
                }}
              />
            </div>
          </div>

          <div className="eg-field">
            <label htmlFor={emailId}>
              Work Email{' '}
              <span style={{ color: 'var(--eg-vermilion)' }} aria-hidden="true">
                *
              </span>{' '}
              <span style={{ fontWeight: 500, color: 'var(--eg-muted)', fontSize: '0.78rem' }}>
                (Required)
              </span>
            </label>
            <input
              ref={emailInputRef}
              id={emailId}
              name="investorEmail"
              type="email"
              required
              inputMode="email"
              autoComplete="email"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              className="eg-input"
              placeholder="partner@fund.vc…"
              value={investorEmail}
              aria-invalid={emailInvalid ? 'true' : undefined}
              aria-describedby={emailInvalid ? emailErrorId : undefined}
              onBlur={() => setTouchedEmail(true)}
              onChange={(e) => {
                setInvestorEmail(e.currentTarget.value);
                setDialogStatus(null);
              }}
            />
            {emailInvalid ? (
              <div id={emailErrorId} role="status" className="eg-field-error">
                Enter a valid email address such as partner@fund.vc to continue.
              </div>
            ) : null}
          </div>

          <div className="eg-field">
            <label htmlFor={noteId}>Focus Area or Questions (Optional)</label>
            <textarea
              id={noteId}
              name="notes"
              rows={2}
              autoComplete="off"
              className="eg-textarea"
              placeholder="Data room request, PE portfolio pilot, or SAFE terms…"
              value={notes}
              onChange={(e) => {
                setNotes(e.currentTarget.value);
                setDialogStatus(null);
              }}
            />
          </div>

          {dialogStatus ? (
            <div
              role="status"
              style={{
                padding: '0.65rem 0.85rem',
                borderRadius: 'var(--eg-radius-sm)',
                backgroundColor:
                  dialogStatus.tone === 'error'
                    ? 'var(--eg-vermilion-soft)'
                    : 'var(--eg-emerald-soft)',
                border: `1px solid ${
                  dialogStatus.tone === 'error'
                    ? 'var(--eg-vermilion-border)'
                    : 'var(--eg-emerald-border)'
                }`,
                color:
                  dialogStatus.tone === 'error' ? 'var(--eg-vermilion)' : 'var(--eg-ink)',
                fontSize: '0.82rem',
                fontWeight: 600,
              }}
            >
              {dialogStatus.message}
            </div>
          ) : null}

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'flex-end',
              gap: '0.6rem',
              marginBlockStart: '0.35rem',
            }}
          >
            <button
              type="button"
              className="eg-btn eg-btn-secondary"
              onClick={handleCopyOnly}
            >
              Copy Intro Memo
            </button>
            <button type="submit" className="eg-btn eg-btn-primary">
              Open Email to Tolani Akinola
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
}
