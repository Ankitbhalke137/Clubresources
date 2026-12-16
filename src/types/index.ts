export type UserRole = 'admin' | 'lead' | 'member';
export type BookingStatus = 'pending' | 'approved' | 'rejected' | 'cancelled';
export type ResourceType = 'kit' | 'room' | 'event_space';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
}

export interface Tenant {
  id: string;
  name: string;
  slug: string;
  created_at: string;
}

export interface Membership {
  id: string;
  user_id: string;
  tenant_id: string;
  role: UserRole;
  tenant: Tenant;
}

export interface Resource {
  id: string;
  tenant_id: string;
  name: string;
  type: ResourceType;
  description: string | null;
  image_url: string | null;
  capacity: number | null;
  is_active: boolean;
  created_at: string;
}

export interface Booking {
  id: string;
  resource_id: string;
  user_id: string;
  tenant_id: string;
  start_time: string;
  end_time: string;
  status: BookingStatus;
  created_at: string;
  approved_by: string | null;
  approved_at: string | null;
  resource?: Resource;
  user?: User;
  /** Joined from resources table by the API list endpoints. */
  resource_name?: string;
  /** Joined from users table by the API list endpoints. */
  user_name?: string;
}

export interface ActivityLog {
  id: string;
  tenant_id: string;
  user_id: string;
  action: string;
  target_type: string;
  target_id: string;
  metadata: Record<string, unknown> | null;
  created_at: string;
  user?: User;
  /** Joined from users table by the API list endpoints. */
  user_name?: string;
}

export interface ApiError extends Error {
  status?: number;
}
