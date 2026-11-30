// // Mirrors supabase/migrations (Phase 1) in the shape `supabase gen types typescript` produces.
// // Regenerate with the Supabase CLI once a local or linked project exists:
// //   npx supabase gen types typescript --local > src/types/database.ts

// export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

// export type Database = {
//   public: {
//     Tables: {
//       zones: {
//         Row: { id: number; name: string; created_at: string }
//         Insert: { id?: never; name: string; created_at?: string }
//         Update: { id?: never; name?: string; created_at?: string }
//         Relationships: []
//       }
//       profiles: {
//         Row: {
//           id: string
//           full_name: string
//           role: Database['public']['Enums']['app_role']
//           zone_id: number | null
//           created_at: string
//         }
//         Insert: {
//           id: string
//           full_name: string
//           role: Database['public']['Enums']['app_role']
//           zone_id?: number | null
//           created_at?: string
//         }
//         Update: {
//           id?: string
//           full_name?: string
//           role?: Database['public']['Enums']['app_role']
//           zone_id?: number | null
//           created_at?: string
//         }
//         Relationships: [
//           {
//             foreignKeyName: 'profiles_zone_id_fkey'
//             columns: ['zone_id']
//             isOneToOne: false
//             referencedRelation: 'zones'
//             referencedColumns: ['id']
//           },
//         ]
//       }
//       registrations: {
//         Row: {
//           id: string
//           first_name: string
//           surname: string
//           kingschat_username: string
//           designation: string
//           title: string
//           age_range: string
//           zone_id: number
//           source: Database['public']['Enums']['registration_source']
//           payment_status: Database['public']['Enums']['payment_status']
//           email: string | null
//           phone: string | null
//           country: string | null
//           church_branch: string | null
//           workshop_interests: string[] | null
//           guardian_email: string | null
//           guardian_phone: string | null
//           consent_acknowledged: boolean | null
//           created_by: string | null
//           created_at: string
//           updated_at: string
//         }
//         Insert: {
//           id?: string
//           first_name: string
//           surname: string
//           kingschat_username: string
//           designation: string
//           title: string
//           age_range: string
//           zone_id: number
//           source: Database['public']['Enums']['registration_source']
//           payment_status?: Database['public']['Enums']['payment_status']
//           email?: string | null
//           phone?: string | null
//           country?: string | null
//           church_branch?: string | null
//           workshop_interests?: string[] | null
//           guardian_email?: string | null
//           guardian_phone?: string | null
//           consent_acknowledged?: boolean | null
//           created_by?: string | null
//           created_at?: string
//           updated_at?: string
//         }
//         Update: {
//           first_name?: string
//           surname?: string
//           kingschat_username?: string
//           designation?: string
//           title?: string
//           age_range?: string
//           payment_status?: Database['public']['Enums']['payment_status']
//           email?: string | null
//           phone?: string | null
//           country?: string | null
//           church_branch?: string | null
//           workshop_interests?: string[] | null
//           guardian_email?: string | null
//           guardian_phone?: string | null
//           consent_acknowledged?: boolean | null
//         }
//         Relationships: [
//           {
//             foreignKeyName: 'registrations_zone_id_fkey'
//             columns: ['zone_id']
//             isOneToOne: false
//             referencedRelation: 'zones'
//             referencedColumns: ['id']
//           },
//         ]
//       }
//       audit_logs: {
//         Row: {
//           id: number
//           actor_id: string | null
//           action: string
//           entity_type: string
//           entity_id: string | null
//           zone_id: number | null
//           metadata: Json
//           created_at: string
//         }
//         // Append-only and written by database triggers only: clients never insert or update.
//         Insert: never
//         Update: never
//         Relationships: [
//           {
//             foreignKeyName: 'audit_logs_zone_id_fkey'
//             columns: ['zone_id']
//             isOneToOne: false
//             referencedRelation: 'zones'
//             referencedColumns: ['id']
//           },
//         ]
//       }
//     }
//     Views: { [_ in never]: never }
//     Functions: {
//       auth_role: { Args: Record<PropertyKey, never>; Returns: Database['public']['Enums']['app_role'] }
//       auth_zone_id: { Args: Record<PropertyKey, never>; Returns: number }
//       is_hq: { Args: Record<PropertyKey, never>; Returns: boolean }
//     }
//     Enums: {
//       app_role: 'hq_admin' | 'zone_staff'
//       registration_source: 'online' | 'bulk_upload'
//       payment_status: 'unpaid' | 'paid'
//     }
//     CompositeTypes: { [_ in never]: never }
//   }
// }


// Mirrors supabase/migrations (Phase 1) in the shape `supabase gen types typescript` produces.
// Regenerate with the Supabase CLI once a local or linked project exists:
//   npx supabase gen types typescript --local > src/types/database.ts

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  public: {
    Tables: {
      zones: {
        Row: { id: number; name: string; created_at: string }
        Insert: { id?: never; name: string; created_at?: string }
        Update: { id?: never; name?: string; created_at?: string }
        Relationships: []
      }
      profiles: {
        Row: {
          id: string
          full_name: string
          role: Database['public']['Enums']['app_role']
          zone_id: number | null
          created_at: string
        }
        Insert: {
          id: string
          full_name: string
          role: Database['public']['Enums']['app_role']
          zone_id?: number | null
          created_at?: string
        }
        Update: {
          id?: string
          full_name?: string
          role?: Database['public']['Enums']['app_role']
          zone_id?: number | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'profiles_zone_id_fkey'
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
          kingschat_username: string
          designation: string
          title: string
          age_range: string
          zone_id: number
          source: Database['public']['Enums']['registration_source']
          payment_status: Database['public']['Enums']['payment_status']
          email: string | null
          phone: string | null
          country: string | null
          church_branch: string | null
          workshop_interests: string[] | null
          guardian_email: string | null
          guardian_phone: string | null
          consent_acknowledged: boolean | null
          created_by: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          first_name: string
          surname: string
          kingschat_username: string
          designation: string
          title: string
          age_range: string
          zone_id: number
          source: Database['public']['Enums']['registration_source']
          payment_status?: Database['public']['Enums']['payment_status']
          email?: string | null
          phone?: string | null
          country?: string | null
          church_branch?: string | null
          workshop_interests?: string[] | null
          guardian_email?: string | null
          guardian_phone?: string | null
          consent_acknowledged?: boolean | null
          created_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          first_name?: string
          surname?: string
          kingschat_username?: string
          designation?: string
          title?: string
          age_range?: string
          payment_status?: Database['public']['Enums']['payment_status']
          email?: string | null
          phone?: string | null
          country?: string | null
          church_branch?: string | null
          workshop_interests?: string[] | null
          guardian_email?: string | null
          guardian_phone?: string | null
          consent_acknowledged?: boolean | null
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
          id: number
          actor_id: string | null
          action: string
          entity_type: string
          entity_id: string | null
          zone_id: number | null
          metadata: Json
          created_at: string
        }
        // Append-only and written by database triggers only: clients never insert or update.
        Insert: never
        Update: never
        Relationships: [
          {
            foreignKeyName: 'audit_logs_zone_id_fkey'
            columns: ['zone_id']
            isOneToOne: false
            referencedRelation: 'zones'
            referencedColumns: ['id']
          },
        ]
      }
    }
    Views: { [_ in never]: never }
    Functions: {
      auth_role: { Args: Record<PropertyKey, never>; Returns: Database['public']['Enums']['app_role'] }
      auth_zone_id: { Args: Record<PropertyKey, never>; Returns: number }
      is_hq: { Args: Record<PropertyKey, never>; Returns: boolean }
      // Callable by the service role only (Edge Function); listed so the types match the schema.
      provision_staff_profile: {
        Args: { p_user_id: string; p_full_name: string; p_role: Database['public']['Enums']['app_role']; p_zone_id: number | null; p_actor_id: string }
        Returns: undefined
      }
    }
    Enums: {
      app_role: 'hq_admin' | 'zone_staff'
      registration_source: 'online' | 'bulk_upload'
      payment_status: 'unpaid' | 'paid'
    }
    CompositeTypes: { [_ in never]: never }
  }
}
