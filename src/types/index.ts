/**
 * @fileoverview Shared TypeScript domain models for users, tenants, resources, bookings, and activity logs.
 */

/** Permission level granted to a user globally or within a specific tenant. */
export type UserRole = 'admin' | 'lead' | 'member';

/** Lifecycle states for a resource reservation request. */
export type BookingStatus = 'pending' | 'approved' | 'rejected' | 'cancelled';

/** Supported campus resource categories. */
export type ResourceType = 'kit' | 'room' | 'event_space';

/**
 * Authenticated user profile returned by `/auth/*` and `/me`.
 */
export interface User {
  /** Unique user identifier. */
  id: string;
  /** Account email address. */
  email: string;
  /** Display name shown in greetings and booking metadata. */
  name: string;
  /** Global account role. */
  role: UserRole;
}

/**
 * Campus or student organization workspace that scopes resources, bookings, and activity.
 */
export interface Tenant {
  /** Unique tenant identifier. */
  id: string;
  /** Human-readable campus or club name. */
  name: string;
  /** URL-friendly tenant handle. */
  slug: string;
  /** ISO-8601 creation timestamp. */
  created_at: string;
}

/**
 * Association linking a user to a {@link Tenant} with a scoped {@link UserRole}.
 */
export interface Membership {
  /** Unique membership identifier. */
  id: string;
  /** Associated user ID. */
  user_id: string;
  /** Associated tenant ID. */
  tenant_id: string;
  /** Role held by the user within this specific tenant. */
  role: UserRole;
  /** Embedded tenant summary returned by `/memberships`. */
  tenant: Tenant;
}

/**
 * Bookable physical room, equipment kit, or event venue inside a tenant.
 */
export interface Resource {
  /** Unique resource identifier. */
  id: string;
  /** Owning tenant ID. */
  tenant_id: string;
  /** Display title of the resource. */
  name: string;
  /** Category determining icon and badge styling. */
  type: ResourceType;
  /** Optional equipment list, seating notes, or usage description. */
  description: string | null;
  /** Optional preview image URL. */
  image_url: string | null;
  /** Maximum seat or unit capacity, when applicable. */
  capacity: number | null;
  /** Whether the resource is currently open for reservations. */
  is_active: boolean;
  /** ISO-8601 creation timestamp. */
  created_at: string;
}

/**
 * Reservation record for a {@link Resource} across an ISO-8601 time window.
 */
export interface Booking {
  /** Unique booking identifier. */
  id: string;
  /** Reserved resource ID. */
  resource_id: string;
  /** Requester user ID. */
  user_id: string;
  /** Owning tenant ID. */
  tenant_id: string;
  /** ISO-8601 reservation start timestamp. */
  start_time: string;
  /** ISO-8601 reservation end timestamp. */
  end_time: string;
  /** Current workflow state (`pending`, `approved`, `rejected`, or `cancelled`). */
  status: BookingStatus;
  /** ISO-8601 submission timestamp. */
  created_at: string;
  /** User ID of the lead/admin who approved or rejected the request, if reviewed. */
  approved_by: string | null;
  /** ISO-8601 review timestamp, if reviewed. */
  approved_at: string | null;
  /** Optional nested resource object when returned inline. */
  resource?: Resource;
  /** Optional nested requester object when returned inline. */
  user?: User;
  /** Joined from resources table by the API list endpoints. */
  resource_name?: string;
  /** Joined from users table by the API list endpoints. */
  user_name?: string;
}

/**
 * Audit trail entry recording a booking lifecycle event inside a tenant.
 */
export interface ActivityLog {
  /** Unique activity entry identifier. */
  id: string;
  /** Owning tenant ID. */
  tenant_id: string;
  /** Actor user ID. */
  user_id: string;
  /** Event action key (e.g. `'booking_created'`, `'booking_approved'`). */
  action: string;
  /** Entity type targeted by the action (typically `'booking'`). */
  target_type: string;
  /** Identifier of the targeted entity. */
  target_id: string;
  /** Optional structured event payload. */
  metadata: Record<string, unknown> | null;
  /** ISO-8601 event timestamp. */
  created_at: string;
  /** Optional nested actor user object. */
  user?: User;
  /** Joined from users table by the API list endpoints. */
  user_name?: string;
}

/**
 * Standard `Error` augmented with an optional HTTP status code from the API transport.
 */
export interface ApiError extends Error {
  /** HTTP status code (or `0` for network reachability errors, `408` for timeouts). */
  status?: number;
}
