import { Wifi } from 'lucide-react';
import { formatCardNumber, maskCardNumber } from '../utils/atmEngine';

interface DebitCardVisualProps {
  cardNumber: string;
  holderName: string;
  expiry?: string;
  accountType?: string;
  revealFull?: boolean;
}

export default function DebitCardVisual({
  cardNumber,
  holderName,
  expiry = '08/29',
  accountType = 'Debit',
  revealFull = false,
}: DebitCardVisualProps) {
  const digits = cardNumber.replace(/\D/g, '');
  const displayCard = revealFull
    ? digits.length > 0
      ? formatCardNumber(digits.padEnd(16, '•'))
      : '•••• •••• •••• ••••'
    : digits.length >= 4
      ? maskCardNumber(digits)
      : '•••• •••• •••• ••••';

  return (
    <div
      className="relative w-full max-w-sm aspect-[1.586/1] rounded-2xl p-6 text-slate-50 shadow-xl overflow-hidden select-none"
      style={{
        background:
          'linear-gradient(135deg, #0f172a 0%, #1e293b 52%, #1d3557 100%)',
      }}
    >
      {/* Subtle geometric card sheen */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-16 -right-12 h-48 w-48 rounded-full opacity-15"
        style={{
          background:
            'radial-gradient(circle, rgba(255,255,255,0.85) 0%, rgba(255,255,255,0) 70%)',
        }}
      />

      <div className="relative flex h-full flex-col justify-between">
        {/* Top Row */}
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm font-semibold tracking-tight text-white">
              Horizon Bank
            </p>
            <p className="text-xs text-slate-300 mt-0.5">
              {accountType} Card · Simulated
            </p>
          </div>
          <Wifi className="h-5 w-5 rotate-90 text-slate-300" aria-hidden="true" />
        </div>

        {/* EMV Chip */}
        <div className="flex items-center gap-3 my-2">
          <svg
            width="38"
            height="28"
            viewBox="0 0 38 28"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect
              x="0.75"
              y="0.75"
              width="36.5"
              height="26.5"
              rx="4.25"
              fill="#e2c98d"
              stroke="#b89852"
              strokeWidth="1.2"
            />
            <line x1="12" y1="1" x2="12" y2="27" stroke="#9e7f3f" strokeWidth="1" />
            <line x1="26" y1="1" x2="26" y2="27" stroke="#9e7f3f" strokeWidth="1" />
            <line x1="1" y1="10" x2="12" y2="10" stroke="#9e7f3f" strokeWidth="1" />
            <line x1="1" y1="18" x2="12" y2="18" stroke="#9e7f3f" strokeWidth="1" />
            <line x1="26" y1="10" x2="37" y2="10" stroke="#9e7f3f" strokeWidth="1" />
            <line x1="26" y1="18" x2="37" y2="18" stroke="#9e7f3f" strokeWidth="1" />
            <rect
              x="12"
              y="9"
              width="14"
              height="10"
              rx="2"
              stroke="#9e7f3f"
              strokeWidth="1"
              fill="none"
            />
          </svg>
        </div>

        {/* Card Number */}
        <div>
          <p className="font-mono text-lg sm:text-xl tracking-widest text-white tabular-nums">
            {displayCard}
          </p>
        </div>

        {/* Holder & Expiry */}
        <div className="flex items-end justify-between gap-4 pt-1">
          <div className="min-w-0">
            <p className="text-[11px] text-slate-300">Card Holder</p>
            <p className="text-sm font-medium text-white truncate">
              {holderName || 'Demo Account Holder'}
            </p>
          </div>
          <div className="text-right shrink-0">
            <p className="text-[11px] text-slate-300">Valid Thru</p>
            <p className="font-mono text-sm font-medium text-white tabular-nums">
              {expiry}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
