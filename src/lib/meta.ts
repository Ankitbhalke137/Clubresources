import {
  BadgeCheck,
  Ban,
  Boxes,
  CalendarClock,
  CircleCheckBig,
  CircleX,
  DoorOpen,
  PartyPopper,
  Ticket,
  TriangleAlert,
  type LucideIcon,
} from 'lucide-react-native';
import { format, formatDistanceToNowStrict, isValid, parseISO } from 'date-fns';
import type { AppColors } from '@/constants/theme';

export interface Meta {
  label: string;
  icon: LucideIcon;
  /** Strong color for icons / text. */
  color: string;
  /** Tinted background that pairs with `color`. */
  soft: string;
}

export function resourceMeta(type: string, c: AppColors): Meta {
  switch (type) {
    case 'room':
      return { label: 'Room', icon: DoorOpen, color: c.brand, soft: c.brandSoft };
    case 'kit':
      return { label: 'Kit', icon: Boxes, color: c.success, soft: c.successSoft };
    case 'event_space':
      return { label: 'Event space', icon: PartyPopper, color: c.accentPurple, soft: c.accentPurpleSoft };
    default:
      return {
        label: type.replace('_', ' '),
        icon: Ticket,
        color: c.textSecondary,
        soft: c.surfaceAlt,
      };
  }
}

export function bookingStatusMeta(status: string, c: AppColors): Meta & { variant: 'success' | 'warning' | 'danger' | 'default' } {
  switch (status) {
    case 'approved':
      return { label: 'Approved', icon: CircleCheckBig, color: c.successText, soft: c.successSoft, variant: 'success' };
    case 'pending':
      return { label: 'Pending', icon: CalendarClock, color: c.warningText, soft: c.warningSoft, variant: 'warning' };
    case 'rejected':
      return { label: 'Rejected', icon: CircleX, color: c.dangerText, soft: c.dangerSoft, variant: 'danger' };
    case 'cancelled':
      return { label: 'Cancelled', icon: Ban, color: c.textSecondary, soft: c.surfaceAlt, variant: 'default' };
    default:
      return { label: status, icon: Ticket, color: c.textSecondary, soft: c.surfaceAlt, variant: 'default' };
  }
}

export function activityMeta(action: string, c: AppColors): Meta {
  switch (action) {
    case 'booking_created':
      return { label: 'Booking requested', icon: CalendarClock, color: c.brand, soft: c.brandSoft };
    case 'booking_approved':
      return { label: 'Booking approved', icon: BadgeCheck, color: c.success, soft: c.successSoft };
    case 'booking_rejected':
      return { label: 'Booking rejected', icon: CircleX, color: c.danger, soft: c.dangerSoft };
    case 'booking_cancelled':
      return { label: 'Booking cancelled', icon: Ban, color: c.textSecondary, soft: c.surfaceAlt };
    default:
      return { label: action.replace(/_/g, ' '), icon: TriangleAlert, color: c.textSecondary, soft: c.surfaceAlt };
  }
}

function safeParse(value: string): Date | null {
  const date = parseISO(value);
  return isValid(date) ? date : null;
}

/** "Wed, Mar 4 · 2:00 PM – 4:00 PM" (falls back to the raw value). */
export function formatTimeRange(startISO: string, endISO: string): string {
  const start = safeParse(startISO);
  const end = safeParse(endISO);
  if (!start || !end) return startISO;
  const sameDay = format(start, 'yyyy-MM-dd') === format(end, 'yyyy-MM-dd');
  if (sameDay) {
    return `${format(start, 'EEE, MMM d')} · ${format(start, 'h:mm a')} – ${format(end, 'h:mm a')}`;
  }
  return `${format(start, 'MMM d, h:mm a')} – ${format(end, 'MMM d, h:mm a')}`;
}

/** Short "Mar 4" style label. */
export function formatShortDate(value: string): string {
  const date = safeParse(value);
  return date ? format(date, 'MMM d') : value;
}

/** Splits a date into a compact calendar tile: { month: 'MAR', day: '4' }. */
export function formatDateTile(value: string): { month: string; day: string } {
  const date = safeParse(value);
  if (!date) return { month: '—', day: '—' };
  return { month: format(date, 'MMM').toUpperCase(), day: format(date, 'd') };
}

/** "2 hours ago" style relative label for activity feeds. */
export function formatRelative(value: string): string {
  const date = safeParse(value);
  if (!date) return formatShortDate(value);
  try {
    return formatDistanceToNowStrict(date, { addSuffix: true });
  } catch {
    return formatShortDate(value);
  }
}
