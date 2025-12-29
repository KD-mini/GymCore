export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      gyms: {
        Row: {
          id: string;
          name: string;
          owner_clerk_id: string;
          address: string | null;
          phone: string | null;
          email: string | null;
          logo_url: string | null;
          subscription_plan: 'free' | 'starter' | 'professional' | 'enterprise';
          settings: Json;
          qr_secret_key: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          owner_clerk_id: string;
          address?: string | null;
          phone?: string | null;
          email?: string | null;
          logo_url?: string | null;
          subscription_plan?: 'free' | 'starter' | 'professional' | 'enterprise';
          settings?: Json;
          qr_secret_key?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          owner_clerk_id?: string;
          address?: string | null;
          phone?: string | null;
          email?: string | null;
          logo_url?: string | null;
          subscription_plan?: 'free' | 'starter' | 'professional' | 'enterprise';
          settings?: Json;
          qr_secret_key?: string;
          created_at?: string;
          updated_at?: string;
        };
      };
      members: {
        Row: {
          id: string;
          gym_id: string;
          clerk_user_id: string;
          full_name: string;
          email: string | null;
          phone: string | null;
          avatar_url: string | null;
          status: 'active' | 'inactive' | 'due' | 'suspended';
          emergency_contact: Json;
          join_date: string;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          gym_id: string;
          clerk_user_id: string;
          full_name: string;
          email?: string | null;
          phone?: string | null;
          avatar_url?: string | null;
          status?: 'active' | 'inactive' | 'due' | 'suspended';
          emergency_contact?: Json;
          join_date?: string;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          gym_id?: string;
          clerk_user_id?: string;
          full_name?: string;
          email?: string | null;
          phone?: string | null;
          avatar_url?: string | null;
          status?: 'active' | 'inactive' | 'due' | 'suspended';
          emergency_contact?: Json;
          join_date?: string;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      subscriptions: {
        Row: {
          id: string;
          member_id: string;
          gym_id: string;
          plan_name: string;
          description: string | null;
          price: number;
          currency: string;
          billing_cycle: 'weekly' | 'monthly' | 'quarterly' | 'yearly';
          start_date: string;
          due_date: string;
          status: 'active' | 'expired' | 'cancelled' | 'pending';
          auto_renew: boolean;
          payment_method: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          member_id: string;
          gym_id: string;
          plan_name: string;
          description?: string | null;
          price: number;
          currency?: string;
          billing_cycle?: 'weekly' | 'monthly' | 'quarterly' | 'yearly';
          start_date?: string;
          due_date: string;
          status?: 'active' | 'expired' | 'cancelled' | 'pending';
          auto_renew?: boolean;
          payment_method?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          member_id?: string;
          gym_id?: string;
          plan_name?: string;
          description?: string | null;
          price?: number;
          currency?: string;
          billing_cycle?: 'weekly' | 'monthly' | 'quarterly' | 'yearly';
          start_date?: string;
          due_date?: string;
          status?: 'active' | 'expired' | 'cancelled' | 'pending';
          auto_renew?: boolean;
          payment_method?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      attendance_logs: {
        Row: {
          id: string;
          member_id: string;
          gym_id: string;
          check_in_time: string;
          check_out_time: string | null;
          method: 'QR' | 'manual' | 'card' | 'biometric';
          device_info: Json;
          notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          member_id: string;
          gym_id: string;
          check_in_time?: string;
          check_out_time?: string | null;
          method?: 'QR' | 'manual' | 'card' | 'biometric';
          device_info?: Json;
          notes?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          member_id?: string;
          gym_id?: string;
          check_in_time?: string;
          check_out_time?: string | null;
          method?: 'QR' | 'manual' | 'card' | 'biometric';
          device_info?: Json;
          notes?: string | null;
          created_at?: string;
        };
      };
      payments: {
        Row: {
          id: string;
          member_id: string;
          gym_id: string;
          subscription_id: string | null;
          amount: number;
          currency: string;
          payment_method: string | null;
          transaction_id: string | null;
          status: 'pending' | 'completed' | 'failed' | 'refunded';
          payment_date: string;
          notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          member_id: string;
          gym_id: string;
          subscription_id?: string | null;
          amount: number;
          currency?: string;
          payment_method?: string | null;
          transaction_id?: string | null;
          status?: 'pending' | 'completed' | 'failed' | 'refunded';
          payment_date?: string;
          notes?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          member_id?: string;
          gym_id?: string;
          subscription_id?: string | null;
          amount?: number;
          currency?: string;
          payment_method?: string | null;
          transaction_id?: string | null;
          status?: 'pending' | 'completed' | 'failed' | 'refunded';
          payment_date?: string;
          notes?: string | null;
          created_at?: string;
        };
      };
      daily_qr_tokens: {
        Row: {
          id: string;
          gym_id: string;
          token: string;
          valid_date: string;
          expires_at: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          gym_id: string;
          token: string;
          valid_date?: string;
          expires_at: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          gym_id?: string;
          token?: string;
          valid_date?: string;
          expires_at?: string;
          created_at?: string;
        };
      };
    };
    Views: {
      subscription_health: {
        Row: {
          id: string;
          member_id: string;
          gym_id: string;
          plan_name: string;
          price: number;
          due_date: string;
          status: string;
          days_remaining: number;
          health_status: 'healthy' | 'warning' | 'critical' | 'expired';
        };
      };
    };
    Functions: {
      generate_daily_qr_token: {
        Args: { p_gym_id: string };
        Returns: string;
      };
      validate_qr_token: {
        Args: { p_gym_id: string; p_token: string };
        Returns: boolean;
      };
      get_live_member_count: {
        Args: { p_gym_id: string };
        Returns: number;
      };
      check_in_member: {
        Args: { p_gym_id: string; p_member_id: string; p_method?: string };
        Returns: string;
      };
      check_out_member: {
        Args: { p_member_id: string; p_gym_id: string };
        Returns: boolean;
      };
    };
  };
}

// Utility types
export type Tables<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Row'];
export type Insertable<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Insert'];
export type Updatable<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Update'];

// Convenience exports
export type Gym = Tables<'gyms'>;
export type Member = Tables<'members'>;
export type Subscription = Tables<'subscriptions'>;
export type AttendanceLog = Tables<'attendance_logs'>;
export type Payment = Tables<'payments'>;
export type DailyQRToken = Tables<'daily_qr_tokens'>;
