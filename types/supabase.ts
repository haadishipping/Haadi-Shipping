// Minimal Database types for Haadi Shipping (Supabase)
// Use this until full generated types:
// Run: npx supabase gen types typescript --linked --schema public > types/supabase.ts (after linking project in local supabase CLI)
// or copy from Supabase dashboard -> Project Settings -> API -> Generate types

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      customers: {
        Row: {
          id: string
          auth_id: string | null
          name: string
          phone: string | null
          address: string | null
          country: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          auth_id?: string | null
          name: string
          phone?: string | null
          address?: string | null
          country?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          auth_id?: string | null
          name?: string
          phone?: string | null
          address?: string | null
          country?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      staff: {
        Row: {
          id: string
          auth_id: string | null
          email: string
          name: string
          role: 'staff' | 'admin'
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          auth_id?: string | null
          email: string
          name: string
          role?: 'staff' | 'admin'
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          auth_id?: string | null
          email?: string
          name?: string
          role?: 'staff' | 'admin'
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_my_customer_id: {
        Args: Record<PropertyKey, never>
        Returns: string | null
      }
      is_staff: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      is_admin: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
    }
    Enums: {
      staff_role: 'staff' | 'admin'
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

// Convenient row types
export type Customer = Database['public']['Tables']['customers']['Row']
export type Staff = Database['public']['Tables']['staff']['Row']

// User role type for convenience
export type UserRole = 'customer' | 'staff' | 'admin' | null
