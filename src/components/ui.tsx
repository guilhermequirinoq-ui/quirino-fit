import { X } from 'lucide-react';
import { useEffect, useRef, type ButtonHTMLAttributes, type ReactNode } from 'react';

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(' ');
}

export function Card({ children, className, onClick }: { children: ReactNode; className?: string; onClick?: () => void }) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      onClick={onClick}
      className={cx(
        'block w-full rounded-[14px] border border-line bg-card text-left shadow-[0_6px_18px_-12px_rgba(0,0,0,.6)]',
        onClick && 'transition active:scale-[.99] active:bg-card2',
        className
      )}
    >
      {children}
    </Tag>
  );
}

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
export function Button({
  variant = 'primary', size = 'md', className, children, icon, ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: 'sm' | 'md' | 'lg'; icon?: ReactNode }) {
  return (
    <button
      {...rest}
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-xl font-semibold leading-tight [&_svg]:shrink-0 tracking-wide transition select-none disabled:opacity-40 disabled:pointer-events-none active:scale-[.98]',
        size === 'sm' && 'h-9 px-3 text-[13px]',
        size === 'md' && 'h-11 px-4 text-sm',
        size === 'lg' && 'h-14 px-5 text-[15px]',
        variant === 'primary' && 'bg-green text-bg hover:brightness-105',
        variant === 'secondary' && 'border border-line bg-bg2 text-white hover:bg-card2',
        variant === 'ghost' && 'text-muted hover:text-white',
        variant === 'danger' && 'border border-[#5a4a3a] bg-[#2a2520] text-warn',
        className
      )}
    >
      {icon}
      {children}
    </button>
  );
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-2.5 mt-6 flex items-center justify-between">
      <h2 className="text-[13px] font-semibold uppercase tracking-[.12em] text-muted">{children}</h2>
      {action}
    </div>
  );
}

export function Stat({ label, value, unit, big, className }: { label: string; value: ReactNode; unit?: string; big?: boolean; className?: string }) {
  return (
    <div className={className}>
      <div className="text-[11px] font-medium uppercase tracking-[.1em] text-muted">{label}</div>
      <div className={cx('tnum mt-0.5 font-semibold leading-none text-white', big ? 'text-[44px] tracking-tight' : 'text-[22px]')}>
        {value}
        {unit && <span className={cx('ml-1 font-medium text-muted', big ? 'text-base' : 'text-xs')}>{unit}</span>}
      </div>
    </div>
  );
}

export function Empty({ icon, title, text, action }: { icon: ReactNode; title: string; text: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-[14px] border border-dashed border-line px-6 py-8 text-center">
      <div className="mb-3 grid h-11 w-11 place-items-center rounded-full bg-bg2 text-green">{icon}</div>
      <div className="font-semibold">{title}</div>
      <p className="mt-1 max-w-[280px] text-sm leading-relaxed text-muted">{text}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Chip({ active, children, onClick, className }: { active?: boolean; children: ReactNode; onClick?: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cx(
        'h-8 shrink-0 rounded-full border px-3 text-[13px] font-medium transition',
        active ? 'border-green bg-green/15 text-green' : 'border-line bg-bg2 text-muted hover:text-white',
        className
      )}
    >
      {children}
    </button>
  );
}

export function Segmented<T extends string | number>({ value, options, onChange }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="flex rounded-xl border border-line bg-bg2 p-1">
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          onClick={() => onChange(o.value)}
          aria-pressed={o.value === value}
          className={cx(
            'h-8 flex-1 rounded-lg text-[13px] font-medium transition',
            o.value === value ? 'bg-card2 text-white shadow-sm' : 'text-muted'
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closeRef.current();
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    // Botão "voltar" do Android fecha a janela em vez de sair da tela.
    const token = Math.random();
    history.pushState({ ...(history.state ?? {}), qfSheet: token }, '');
    let closedByBack = false;
    const onPop = () => {
      if (history.state?.qfSheet === token) return; // outra janela por cima foi fechada
      closedByBack = true;
      closeRef.current();
    };
    window.addEventListener('popstate', onPop);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('popstate', onPop);
      document.body.style.overflow = '';
      if (!closedByBack && history.state?.qfSheet === token) history.back();
    };
  }, [open]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[1000] flex items-end justify-center bg-black/60 sm:items-center" onClick={onClose} role="dialog" aria-modal="true" aria-label={title}>
      <div
        className="sheet-in safe-bottom max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-[20px] border border-line bg-bg2 sm:rounded-[20px]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-bg2 px-5 py-3.5">
          <h3 className="text-base font-semibold">{title}</h3>
          <button onClick={onClose} className="grid h-9 w-9 place-items-center rounded-full text-muted hover:bg-card" aria-label="Fechar">
            <X size={20} />
          </button>
        </div>
        <div className="px-5 pb-6 pt-4">{children}</div>
      </div>
    </div>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="mb-4 block">
      <span className="mb-1.5 block text-[13px] font-medium text-muted">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted/80">{hint}</span>}
    </label>
  );
}

export const inputCls =
  'h-11 w-full rounded-xl border border-line bg-bg px-3 text-[15px] text-white outline-none placeholder:text-muted/50 focus:border-green2';

export function Toggle({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <button type="button" onClick={() => onChange(!checked)} className="flex w-full items-center justify-between gap-4 py-3 text-left" role="switch" aria-checked={checked}>
      <span>
        <span className="block text-[15px]">{label}</span>
        {hint && <span className="mt-0.5 block text-xs text-muted">{hint}</span>}
      </span>
      <span className={cx('relative h-6 w-11 shrink-0 rounded-full transition', checked ? 'bg-green' : 'bg-line')}>
        <span className={cx('absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all', checked ? 'left-[22px]' : 'left-0.5')} />
      </span>
    </button>
  );
}

export function Notice({ tone = 'info', children, icon }: { tone?: 'info' | 'warn'; children: ReactNode; icon?: ReactNode }) {
  return (
    <div
      className={cx(
        'flex gap-2.5 rounded-xl border px-3.5 py-3 text-[13px] leading-relaxed',
        tone === 'warn' ? 'border-[#5a4d36] bg-[#2a2720] text-[#e6d3a8]' : 'border-line bg-bg2 text-muted'
      )}
    >
      {icon && <span className="mt-0.5 shrink-0">{icon}</span>}
      <div>{children}</div>
    </div>
  );
}

export function PageHeader({ title, subtitle, back, right }: { title: string; subtitle?: string; back?: () => void; right?: ReactNode }) {
  return (
    <div className="mb-4 flex items-center gap-3 pt-2">
      {back && (
        <button onClick={back} className="-ml-2 grid h-10 w-10 place-items-center rounded-full text-white hover:bg-card" aria-label="Voltar">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6" /></svg>
        </button>
      )}
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-[22px] font-bold tracking-tight">{title}</h1>
        {subtitle && <p className="text-[13px] text-muted">{subtitle}</p>}
      </div>
      {right}
    </div>
  );
}

/** Confirmação simples em sheet. */
export function Confirm({ open, title, text, confirmLabel, onConfirm, onClose, danger }: {
  open: boolean; title: string; text: ReactNode; confirmLabel: string; onConfirm: () => void; onClose: () => void; danger?: boolean;
}) {
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      <div className="text-sm leading-relaxed text-muted">{text}</div>
      <div className="mt-5 flex gap-2">
        <Button variant="secondary" className="flex-1" onClick={onClose}>Cancelar</Button>
        <Button variant={danger ? 'danger' : 'primary'} className="flex-1" onClick={() => { onConfirm(); onClose(); }}>{confirmLabel}</Button>
      </div>
    </Sheet>
  );
}
