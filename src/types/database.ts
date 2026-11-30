// Mirrors supabase/migrations (consolidated schema + registration contact
// extension) in the shape `supabase gen types typescript` produces.
// Regenerate with the Supabase CLI once a local or linked project exists:
//   npx supabase gen types typescript --local > src/types/database.ts

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  public: {
    Tables: {
      zones: {
        Row: {
          id: string
          name: string
          slug: string
          is_active: boolean
          zone_id_code: string | null
          is_activated: boolean
          activated_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          slug: string
          is_active?: boolean
          zone_id_code?: string | null
          is_activated?: boolean
          activated_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          slug?: string
          is_active?: boolean
          zone_id_code?: string | null
          is_activated?: boolean
          activated_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      user_profiles: {
        Row: {
          id: string
          role: Database['public']['Enums']['app_role']
          zone_id: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          role: Database['public']['Enums']['app_role']
          zone_id?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          role?: Database['public']['Enums']['app_role']
          zone_id?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'user_profiles_zone_id_fkey'
            columns: ['zone_id']
            isOneToOne: false
            referencedRelation: 'zones'
            referencedColumns: ['id']
          },
        ]
      }
      registrations: {
        Row: {
          id: string
          first_name: string
          surname: string
          kingschat_username: string | null
          designation: string | null
          title: string | null
          age_group: string | null
          zone_id: string
          registration_status: Database['public']['Enums']['registration_status']
          payment_status: Database['public']['Enums']['payment_status']
          registration_source: Database['public']['Enums']['registration_source']
          email: string | null
          phone: string | null
          country: string | null
          guardian_email: string | null
          guardian_phone: string | null
          consent_acknowledged: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          first_name: string
          surname: string
          kingschat_username?: string | null
          designation?: string | null
          title?: string | null
          age_group?: string | null
          zone_id: string
          registration_status?: Database['public']['Enums']['registration_status']
          payment_status?: Database['public']['Enums']['payment_status']
          registration_source: Database['public']['Enums']['registration_source']
          email?: string | null
          phone?: string | null
          country?: string | null
          guardian_email?: string | null
          guardian_phone?: string | null
          consent_acknowledged?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          first_name?: string
          surname?: string
          kingschat_username?: string | null
          designation?: string | null
          title?: string | null
          age_group?: string | null
          zone_id?: string
          registration_status?: Database['public']['Enums']['registration_status']
          payment_status?: Database['public']['Enums']['payment_status']
          registration_source?: Database['public']['Enums']['registration_source']
          email?: string | null
          phone?: string | null
          country?: string | null
          guardian_email?: string | null
          guardian_phone?: string | null
          consent_acknowledged?: boolean
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'registrations_zone_id_fkey'
            columns: ['zone_id']
            isOneToOne: false
            referencedRelation: 'zones'
            referencedColumns: ['id']
          },
        ]
      }
      audit_logs: {
        Row: {
          id: string
          actor_id: string | null
          action: string
          entity_type: string
          entity_id: string
          metadata: Json
          created_at: string
        }
        Insert: never
        Update: never
        Relationships: []
      }
      export_batches: {
        Row: {
          id: string
          export_type: 'kingspass' | 'registrations'
          zone_id: string | null
          actor_id: string | null
          status: 'pending' | 'completed' | 'failed'
          total_rows: number
          exported_rows: number
          file_name: string | null
          created_at: string
          completed_at: string | null
        }
        Insert: {
          id?: string
          export_type: 'kingspass' | 'registrations'
          zone_id?: string | null
          actor_id?: string | null
          status?: 'pending' | 'completed' | 'failed'
          total_rows?: number
          exported_rows?: number
          file_name?: string | null
          created_at?: string
          completed_at?: string | null
        }
        Update: {
          id?: string
          export_type?: 'kingspass' | 'registrations'
          zone_id?: string | null
          actor_id?: string | null
          status?: 'pending' | 'completed' | 'failed'
          total_rows?: number
          exported_rows?: number
          file_name?: string | null
          created_at?: string
          completed_at?: string | null
        }
        Relationships: []
      }
      export_rows: {
        Row: {
          id: string
          batch_id: string
          row_number: number
          first_name: string | null
          surname: string | null
          kingschat_username: string | null
          designation: string | null
          title: string | null
          age_group: string | null
          zone_id: string | null
          payment_status: string | null
          registration_source: string | null
          exported_at: string
        }
        Insert: {
          id?: string
          batch_id: string
          row_number: number
          first_name?: string | null
          surname?: string | null
          kingschat_username?: string | null
          designation?: string | null
          title?: string | null
          age_group?: string | null
          zone_id?: string | null
          payment_status?: string | null
          registration_source?: string | null
          exported_at?: string
        }
        Update: Record<string, never>
        Relationships: []
      }
    }
    Views: { [_ in never]: never }
    Functions: {
      current_app_role: { Args: Record<PropertyKey, never>; Returns: string }
      current_app_zone_id: { Args: Record<PropertyKey, never>; Returns: string }
      is_hq_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_zone_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
    }
    Enums: {
      app_role: 'hq_admin' | 'zone_admin'
      registration_status: 'registered' | 'cancelled' | 'pending'
      payment_status: 'unpaid' | 'paid' | 'refunded'
      registration_source: 'public' | 'zone_bulk_upload'
    }
    CompositeTypes: { [_ in never]: never }
  }
}