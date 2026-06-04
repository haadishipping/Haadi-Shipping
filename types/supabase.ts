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

      // Haadi Shipping AI agent tables (marketing email/SMS updates)
      shippers: {
        Row: {
          id: string
          email: string
          phone: string | null
          full_name: string
          preferred_language: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          email: string
          phone?: string | null
          full_name: string
          preferred_language?: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          email?: string
          phone?: string | null
          full_name?: string
          preferred_language?: string
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      shipments: {
        Row: {
          id: string
          reference_number: string
          customer_id: string | null
          shipper_id: string | null
          status: string
          carrier: string | null
          carrier_tracking_number: string | null
          origin_city: string | null
          destination_city: string
          vessel: string | null
          container_number: string | null
          latest_eta: string | null
          current_location: string | null
          last_checked_at: string | null
          metadata: Json
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          reference_number: string
          customer_id?: string | null
          shipper_id?: string | null
          status?: string
          carrier?: string | null
          carrier_tracking_number?: string | null
          origin_city?: string | null
          destination_city: string
          vessel?: string | null
          container_number?: string | null
          latest_eta?: string | null
          current_location?: string | null
          last_checked_at?: string | null
          metadata?: Json
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          reference_number?: string
          customer_id?: string | null
          shipper_id?: string | null
          status?: string
          carrier?: string | null
          carrier_tracking_number?: string | null
          origin_city?: string | null
          destination_city?: string
          vessel?: string | null
          container_number?: string | null
          latest_eta?: string | null
          current_location?: string | null
          last_checked_at?: string | null
          metadata?: Json
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      shipment_subscriptions: {
        Row: {
          id: string
          shipment_id: string
          shipper_id: string
          subscribed_at: string
          subscription_type: string
          is_active: boolean
          paid_until: string | null
          stripe_payment_intent_id: string | null
          stripe_checkout_session_id: string | null
          notes: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          shipment_id: string
          shipper_id: string
          subscribed_at?: string
          subscription_type?: string
          is_active?: boolean
          paid_until?: string | null
          stripe_payment_intent_id?: string | null
          stripe_checkout_session_id?: string | null
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          shipment_id?: string
          shipper_id?: string
          subscribed_at?: string
          subscription_type?: string
          is_active?: boolean
          paid_until?: string | null
          stripe_payment_intent_id?: string | null
          stripe_checkout_session_id?: string | null
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      shipment_updates: {
        Row: {
          id: string
          shipment_id: string
          status: string | null
          status_detail: string | null
          location: string | null
          eta: string | null
          raw: Json | null
          fetched_at: string
        }
        Insert: {
          id?: string
          shipment_id: string
          status?: string | null
          status_detail?: string | null
          location?: string | null
          eta?: string | null
          raw?: Json | null
          fetched_at?: string
        }
        Update: {
          id?: string
          shipment_id?: string
          status?: string | null
          status_detail?: string | null
          location?: string | null
          eta?: string | null
          raw?: Json | null
          fetched_at?: string
        }
        Relationships: []
      }
      communications: {
        Row: {
          id: string
          shipment_subscription_id: string
          channel: 'email' | 'sms'
          subject: string | null
          body: string
          status: string
          provider_message_id: string | null
          error: string | null
          sent_at: string | null
          created_at: string
        }
        Insert: {
          id?: string
          shipment_subscription_id: string
          channel: 'email' | 'sms'
          subject?: string | null
          body: string
          status?: string
          provider_message_id?: string | null
          error?: string | null
          sent_at?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          shipment_subscription_id?: string
          channel?: 'email' | 'sms'
          subject?: string | null
          body?: string
          status?: string
          provider_message_id?: string | null
          error?: string | null
          sent_at?: string | null
          created_at?: string
        }
        Relationships: []
      }
      payments: {
        Row: {
          id: string
          shipment_subscription_id: string | null
          shipper_id: string | null
          stripe_payment_intent: string | null
          amount_cents: number
          currency: string
          status: string
          description: string | null
          period_start: string | null
          period_end: string | null
          created_at: string
        }
        Insert: {
          id?: string
          shipment_subscription_id?: string | null
          shipper_id?: string | null
          stripe_payment_intent?: string | null
          amount_cents: number
          currency?: string
          status?: string
          description?: string | null
          period_start?: string | null
          period_end?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          shipment_subscription_id?: string | null
          shipper_id?: string | null
          stripe_payment_intent?: string | null
          amount_cents?: number
          currency?: string
          status?: string
          description?: string | null
          period_start?: string | null
          period_end?: string | null
          created_at?: string
        }
        Relationships: []
      }
    }
    Views: { [_ in never]: never }
    Functions: {}
    Enums: {
      staff_role: 'staff' | 'admin'
    }
    CompositeTypes: { [_ in never]: never }
  }
}

// Convenient row types
export type Customer = Database['public']['Tables']['customers']['Row']
export type Staff = Database['public']['Tables']['staff']['Row']

export type Shipper = Database['public']['Tables']['shippers']['Row']
export type Shipment = Database['public']['Tables']['shipments']['Row']
export type ShipmentSubscription = Database['public']['Tables']['shipment_subscriptions']['Row']
export type ShipmentUpdate = Database['public']['Tables']['shipment_updates']['Row']
export type Communication = Database['public']['Tables']['communications']['Row']
export type Payment = Database['public']['Tables']['payments']['Row']

export type UserRole = 'customer' | 'staff' | 'admin' | null
