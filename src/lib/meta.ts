/**
 * @fileoverview Visual metadata mappers and date/time formatting helpers for resources,
 * bookings, and activity feed items.
 */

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
import type { BadgeVariant } from '@/components/ui/badge';

/**
 * Resolved visual presentation tokens for a domain entity or status.
 */
export interface Meta {
  /** Human-readable display label. */
  label: string;
  /** Semantic Lucide icon component. */
  icon: LucideIcon;
  /** Strong foreground color for icons and text. */
  color: string;
  /** Soft tinted background pairing with `color`. */
  soft: string;
}

/**
 * Resolves icon, label, and color tokens for a campus resource type.
 *
 * @param type - Resource category (`'room'`, `'kit'`, `'event_space'`, or fallback).
 * @param c - Active theme palette.
 * @returns Visual metadata for cards and rows.
 */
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

/**
 * Resolves icon, colors, and {@link BadgeVariant} for a booking workflow status.
 *
 * @param status - Booking status string (`'approved'`, `'pending'`, `'rejected'`, `'cancelled'`).
 * @param c - Active theme palette.
 * @returns Visual metadata extended with the matching badge `variant`.
 */
export function bookingStatusMeta(
  status: string,
  c: AppColors
): Meta & { variant: BadgeVariant } {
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

/**
 * Resolves icon, label, and colors for an audit activity log action key.
 *
 * @param action - Activity action identifier (e.g. `'booking_created'`).
 * @param c - Active theme palette.
 * @returns Visual metadata for timeline entries.
 */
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

/**
 * Safely parses an ISO-8601 timestamp string, returning `null` if malformed.
 *
 * @param value - ISO timestamp string.
 * @returns Valid `Date` instance, or `null`.
 */
function safeParse(value: string): Date | null {
  const date = parseISO(value);
  return isValid(date) ? date : null;
}

/**
 * Formats a start/end ISO timestamp pair into a concise human-readable range.
 *
 * @example
 * `"Wed, Mar 4 · 2:00 PM – 4:00 PM"` (same day) or `"Mar 4, 2:00 PM – Mar 5, 4:00 PM"`.
 *
 * @param startISO - Reservation start timestamp (ISO-8601).
 * @param endISO - Reservation end timestamp (ISO-8601).
 * @returns Formatted range string, falling back to `startISO` on parse failure.
 */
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

/**
 * Formats an ISO timestamp into a compact `"Mar 4"` calendar label.
 *
 * @param value - ISO-8601 timestamp string.
 * @returns Formatted short date or raw `value` when unparseable.
 */
export function formatShortDate(value: string): string {
  const date = safeParse(value);
  return date ? format(date, 'MMM d') : value;
}

/**
 * Splits an ISO timestamp into compact month/day tokens for dashboard date tiles.
 *
 * @param value - ISO-8601 timestamp string.
 * @returns Object `{ month: 'MAR', day: '4' }`, or dashes when invalid.
 */
export function formatDateTile(value: string): { month: string; day: string } {
  const date = safeParse(value);
  if (!date) return { month: '—', day: '—' };
  return { month: format(date, 'MMM').toUpperCase(), day: format(date, 'd') };
}

/**
 * Formats an ISO timestamp into a relative distance string (e.g. `"2 hours ago"`).
 *
 * @param value - ISO-8601 timestamp string.
 * @returns Relative time label, falling back to {@link formatShortDate}.
 */
export function formatRelative(value: string): string {
  const date = safeParse(value);
  if (!date) return formatShortDate(value);
  try {
    return formatDistanceToNowStrict(date, { addSuffix: true });
  } catch {
    return formatShortDate(value);
  }
}
