import {
  AlertTriangle,
  CheckCircle2,
  CircleDot,
  Clock,
  PlusCircle,
  Truck,
} from 'lucide-react';
import type { PinType, TaskStatus } from '../../types';

export type BadgeTone = 'supply' | 'need' | 'open' | 'claimed' | 'picked_up' | 'delivered';

interface BadgeProps {
  tone: BadgeTone;
  label?: string;
}

const BADGE_CONFIG: Record<
  BadgeTone,
  { text: string; className: string; icon: typeof PlusCircle }
> = {
  supply: {
    text: 'Supply',
    className:
      'bg-[var(--primary-tint)] text-[var(--primary)] border border-[#BBD6D6]',
    icon: PlusCircle,
  },
  need: {
    text: 'Need',
    className:
      'bg-[var(--accent-tint)] text-[var(--accent-ink)] border border-[#E5C690]',
    icon: AlertTriangle,
  },
  open: {
    text: 'Open',
    className:
      'bg-[var(--surface-subtle)] text-[var(--ink-secondary)] border border-[var(--border-strong)]',
    icon: Clock,
  },
  claimed: {
    text: 'Claimed',
    className:
      'bg-[var(--accent-tint)] text-[var(--accent-ink)] border border-[#E5C690]',
    icon: CircleDot,
  },
  picked_up: {
    text: 'Picked up',
    className:
      'bg-[var(--primary-tint)] text-[var(--primary)] border border-[#BBD6D6]',
    icon: Truck,
  },
  delivered: {
    text: 'Delivered',
    className:
      'bg-[var(--success-tint)] text-[var(--success)] border border-[#B4D8C6]',
    icon: CheckCircle2,
  },
};

export function Badge({ tone, label }: BadgeProps) {
  const cfg = BADGE_CONFIG[tone];
  const Icon = cfg.icon;
  return (
    <span
      className={[
        'inline-flex items-center gap-1 px-2 py-0.5 rounded-[4px] text-[11px] font-semibold leading-tight whitespace-nowrap shrink-0',
        cfg.className,
      ].join(' ')}
    >
      <Icon className="w-3 h-3 shrink-0" aria-hidden="true" />
      <span>{label ?? cfg.text}</span>
    </span>
  );
}

export function statusToBadgeTone(status: TaskStatus): BadgeTone {
  switch (status) {
    case 'OPEN':
      return 'open';
    case 'CLAIMED':
      return 'claimed';
    case 'PICKED_UP':
      return 'picked_up';
    case 'DELIVERED':
      return 'delivered';
  }
}

export function pinTypeToBadgeTone(type: PinType): BadgeTone {
  return type === 'SUPPLY' ? 'supply' : 'need';
}
