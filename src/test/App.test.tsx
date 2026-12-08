import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';

describe('EvalGate AI Pitch Website Interactive Flows', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/');
  });

  it('renders hero, live gateway proxy simulator, and toggles Direct API vs EvalGate Proxy without false parity claims', async () => {
    const user = userEvent.setup();
    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: writeTextMock },
      configurable: true,
    });

    render(<App />);

    const heroHeading = screen.getByRole('heading', {
      level: 1,
      name: /Cut Enterprise AI Agent Token Bills by 50%\+ Without Losing Accuracy/i,
    });
    expect(heroHeading).toBeInTheDocument();
    expect(heroHeading).toHaveAttribute('tabindex', '-1');

    // Skip link points directly to #hero-heading so sticky topbar never obscures focus
    const skipLink = screen.getByRole('link', { name: /Skip to main investor briefing/i });
    expect(skipLink).toHaveAttribute('href', '#hero-heading');

    // Generic divs do not carry prohibited aria-label attributes
    expect(document.querySelector('.eg-thesis-strip')).not.toHaveAttribute('aria-label');
    expect(document.querySelector('.eg-gate-console')).not.toHaveAttribute('aria-label');

    // Stream pause/resume action button does not carry aria-pressed
    const streamBtn = screen.getByRole('button', { name: /Pause Stream|Resume Stream/i });
    expect(streamBtn).not.toHaveAttribute('aria-pressed');

    // Code snippet displayed in .eg-code-swap matches exact clipboard 1-line swap
    const expectedSwap = 'export OPENAI_BASE_URL="https://gate.evalgate.ai/v1"';
    expect(document.querySelector('.eg-code-swap')?.textContent).toContain(expectedSwap);
    await user.click(screen.getByRole('button', { name: /Copy 1-Line Swap/i }));
    expect(writeTextMock).toHaveBeenCalledWith(expectedSwap);

    expect(screen.getByText(/EvalGate Control Plane Active/i)).toBeInTheDocument();
    expect(screen.getByText('100.0%')).toBeInTheDocument();

    // Select Frontier turn and switch to Direct API (No Gate): must NOT claim 100.0% parity or Frontier Quality Protected
    await user.click(screen.getByRole('button', { name: /Turn 16 · Concurrency Fix Plan/i }));
    expect(
      screen.getByText(/Frontier Quality Protected \(0% Accuracy Risk\)/i)
    ).toBeInTheDocument();

    const directBtn = screen.getByRole('button', { name: /Direct API \(No Gate\)/i });
    await user.click(directBtn);

    expect(screen.getByText(/Direct Provider Billing \(Unprotected Baseline\)/i)).toBeInTheDocument();
    expect(window.location.search).toContain('gate=0');
    expect(screen.getByText('Unverified (0 Evals)')).toBeInTheDocument();
    expect(screen.queryByText('100.0%')).not.toBeInTheDocument();
    expect(
      screen.queryByText(/Frontier Quality Protected \(0% Accuracy Risk\)/i)
    ).not.toBeInTheDocument();
    expect(screen.getByText(/Unverified Direct Call:/i)).toBeInTheDocument();
  });

  it('deep-links ?scenario=conservative and coerces ?pe=4 to Custom Terms', () => {
    window.history.replaceState(null, '', '/?scenario=conservative');
    const { unmount } = render(<App />);

    const consBtn = screen.getByRole('button', { name: /Conservative Floor/i });
    expect(consBtn).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText(/0 via PE/i)).toBeInTheDocument();
    expect(screen.getAllByText(/5\.4x/i).length).toBeGreaterThan(0);
    unmount();

    window.history.replaceState(null, '', '/?pe=4');
    render(<App />);
    expect(screen.getByRole('button', { name: /Conservative Floor/i })).toHaveAttribute(
      'aria-pressed',
      'false'
    );
    expect(screen.getByRole('button', { name: /Base Case \(Deck Plan\)/i })).toHaveAttribute(
      'aria-pressed',
      'false'
    );
    expect(screen.getByRole('button', { name: /PE Portfolio Wedge/i })).toHaveAttribute(
      'aria-pressed',
      'false'
    );
    expect(screen.getByText('Custom Terms')).toBeInTheDocument();
  });

  it('switches empirical pain points, updates commercial intervention details, and syncs URL', async () => {
    const user = userEvent.setup();
    render(<App />);

    const pePainBtn = screen.getByRole('button', {
      name: /PE sponsors demanding fast portfolio EBITDA lift/i,
    });
    await user.click(pePainBtn);

    expect(
      screen.getByText(/Software PE operating partners oversee 30–80 acquired companies/i)
    ).toBeInTheDocument();
    expect(window.location.search).toContain('pain=pain_6_21');
  });

  it('updates customer unit economics ACV and clarifies Link ACV + 16-company PE schedule + ledger caption', async () => {
    const user = userEvent.setup();
    render(<App />);

    // PE slider hint matches 16 paying portfolio companies (5 in Yr 1 + 11 in Yr 2)
    expect(
      screen.getByText(/Each PE deal activates 16 paying portfolio companies over 24 months/i)
    ).toBeInTheDocument();

    // Ledger caption clarifies Operating Cash Reserve (Excl. Series A Proceeds) and rows have no duplicate tabIndex=0
    expect(
      screen.getByText(/Operating Cash Reserve \(Excl\. Series A Proceeds\)/i)
    ).toBeInTheDocument();
    const ledgerRows = Array.from(document.querySelectorAll('.eg-ledger-table tbody tr'));
    expect(ledgerRows.length).toBe(8);
    expect(ledgerRows.every((tr) => !tr.hasAttribute('tabindex'))).toBe(true);

    // Link ACV label shows both live $84,000/logo and blended $72,000/logo
    const linkCheckbox = screen.getByRole('checkbox', {
      name: /Link per-logo ACV to Unit Economics slider/i,
    });
    expect(linkCheckbox.closest('label')?.textContent).toContain('$84,000/logo');
    expect(linkCheckbox.closest('label')?.textContent).toContain('$72,000/logo');

    const spendSlider = screen.getByLabelText(/Monthly Unoptimized LLM API Bill/i);
    expect(spendSlider).toHaveValue('50000');
    expect(screen.getAllByText('$84,000').length).toBeGreaterThan(0);

    fireEvent.change(spendSlider, { target: { value: '150000' } });
    expect(spendSlider).toHaveValue('150000');
    expect(window.location.search).toContain('spend=150000');
    expect(screen.getAllByText('$216,000').length).toBeGreaterThan(0);

    await user.click(linkCheckbox);
    expect(window.location.search).toContain('linkAcv=1');
    expect(screen.getByText(/Linked to Unit ROI slider/i)).toBeInTheDocument();
  });

  it('recomputes 24-month investor stake, dynamically syncs VC tab metrics, and updates URL across scenarios', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Base Case Year-1 ARR ($2.07M -> 4.1x ARR / Capital) reflected in VC tab
    expect(screen.getByText(/4\.1x ARR \/ Capital/i)).toBeInTheDocument();

    const peWedgeBtn = screen.getByRole('button', { name: /PE Portfolio Wedge/i });
    await user.click(peWedgeBtn);

    expect(window.location.search).toContain('scenario=pe_wedge');
    // PE Wedge Year-1 ARR ($2.93M -> 5.9x ARR / Capital) updates dynamically in VC tab
    expect(screen.getByText(/5\.9x ARR \/ Capital/i)).toBeInTheDocument();

    const checkSlider = screen.getByLabelText(/Your Pre-Seed Investment Check/i);
    fireEvent.change(checkSlider, { target: { value: '250000' } });
    expect(window.location.search).toContain('check=250000');
  });

  it('supports accessible keyboard navigation, initial hidden="until-found", and URL sync across Investor Lens tabs', async () => {
    const user = userEvent.setup();
    render(<App />);

    const panels = document.querySelectorAll('[role="tabpanel"]');
    expect(panels).toHaveLength(3);
    expect(panels[0].hasAttribute('hidden')).toBe(false);
    expect(panels[1].getAttribute('hidden')).toBe('until-found');
    expect(panels[2].getAttribute('hidden')).toBe('until-found');

    const vcTab = screen.getByRole('tab', { name: /Pre-Seed & Seed Venture Funds/i });
    const peTab = screen.getByRole('tab', { name: /Private Equity Operating Partners/i });
    const sovTab = screen.getByRole('tab', { name: /Sovereign Funds & Regional GPU Clouds/i });

    expect(vcTab).toHaveAttribute('aria-selected', 'true');
    vcTab.focus();
    await user.keyboard('{ArrowRight}');

    expect(peTab).toHaveAttribute('aria-selected', 'true');
    expect(
      screen.getByText(/1 Operating Partner Intro = 30 to 80 Portfolio Companies Live in Days/i)
    ).toBeInTheDocument();

    const portcoSlider = screen.getByLabelText(/Portfolio Software Companies Activated/i);
    fireEvent.change(portcoSlider, { target: { value: '50' } });
    expect(window.location.search).toContain('portcos=50');

    peTab.focus();
    await user.keyboard('{ArrowRight}');
    expect(sovTab).toHaveAttribute('aria-selected', 'true');
    await user.click(screen.getByRole('button', { name: /European GDPR Sovereign Zone/i }));
    expect(window.location.search).toContain('region=eu');
  });

  it('opens native data room dialog, keeps status inside top-layer dialog, and resets stale status on close', async () => {
    const user = userEvent.setup();
    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: writeTextMock },
      configurable: true,
    });

    render(<App />);

    const openBtn = screen.getByRole('button', { name: /Request Data Room/i });
    await user.click(openBtn);

    const dialog = document.querySelector('dialog.eg-dialog') as HTMLDialogElement;
    expect(dialog).toBeTruthy();
    expect(dialog.hasAttribute('open')).toBe(true);

    const emailInput = within(dialog).getByLabelText(/Work Email/i);
    expect(emailInput).toHaveAttribute('autocorrect', 'off');
    expect(emailInput).toHaveAttribute('autocapitalize', 'none');
    expect(within(dialog).getByText(/\(Required\)/i)).toBeInTheDocument();

    await user.type(emailInput, 'invalid-email');
    fireEvent.blur(emailInput);

    const errBanner = within(dialog).getByText(
      /Enter a valid email address such as partner@fund\.vc/i
    );
    expect(errBanner).toBeInTheDocument();
    expect(errBanner).toHaveAttribute('role', 'status');

    await user.clear(emailInput);
    await user.type(emailInput, 'partner@khoslaventures.com');
    expect(
      within(dialog).queryByText(/Enter a valid email address such as partner@fund\.vc/i)
    ).not.toBeInTheDocument();

    // Copy Intro Memo announces inside <dialog> and does NOT spawn inert background .eg-toast
    await user.click(within(dialog).getByRole('button', { name: /Copy Intro Memo/i }));
    expect(
      within(dialog).getByText(/Formatted Pre-Seed briefing memo copied to clipboard/i)
    ).toBeInTheDocument();
    expect(document.querySelector('.eg-toast')).toBeNull();

    // Closing and reopening clears stale status banner
    await user.click(within(dialog).getByRole('button', { name: /Close intro dialog/i }));
    expect(dialog.hasAttribute('open')).toBe(false);

    await user.click(openBtn);
    expect(
      within(dialog).queryByText(/Formatted Pre-Seed briefing memo copied to clipboard/i)
    ).not.toBeInTheDocument();
  });

  it('blocks empty email submit, links error via aria-describedby, and focuses invalid email input', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /Request Data Room/i }));
    const dialog = document.querySelector('dialog.eg-dialog') as HTMLDialogElement;
    const submitBtn = within(dialog).getByRole('button', {
      name: /Open Email to Tolani Akinola/i,
    });

    await user.click(submitBtn);

    const emailInput = within(dialog).getByLabelText(/Work Email/i);
    const errEl = within(dialog).getByText(
      /Enter a valid email address such as partner@fund\.vc/i
    );
    expect(errEl).toBeInTheDocument();
    expect(emailInput).toHaveAttribute('aria-invalid', 'true');
    expect(emailInput.getAttribute('aria-describedby')).toBe(errEl.getAttribute('id'));
    expect(document.activeElement).toBe(emailInput);
  });

  it('visibly shifts the 8-quarter SVG stake curve when check size changes and supports keyboard trace buttons', async () => {
    const user = userEvent.setup();
    render(<App />);

    const turn2Btn = screen.getByRole('button', { name: /Turn 15 · AST File Locator/i });
    await user.click(turn2Btn);
    expect(screen.getByText(/Inspecting Turn 15 · AST File Locator:/i)).toBeInTheDocument();

    const returnsSection = document.querySelector('#investor-returns') as HTMLElement;
    const polyline = returnsSection.querySelector('svg polyline') as SVGPolylineElement;
    const pointsAt500k = polyline.getAttribute('points');

    const checkSlider = screen.getByLabelText(/Your Pre-Seed Investment Check/i);
    fireEvent.change(checkSlider, { target: { value: '100000' } });
    const pointsAt100k = polyline.getAttribute('points');

    expect(pointsAt500k).toBeTruthy();
    expect(pointsAt100k).toBeTruthy();
    expect(pointsAt100k).not.toBe(pointsAt500k);
  });
});
