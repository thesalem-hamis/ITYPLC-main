// // Mirrors supabase/migrations (consolidated schema + registration contact
// // extension + books/publications export tables) in the shape
// // `supabase gen types typescript` produces.
// // Regenerate with the Supabase CLI once a local or linked project exists:
// //   npx supabase gen types typescript --local > src/types/database.ts

// export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

// export type Database = {
//   public: {
//     Tables: {
//       zones: {
//         Row: {
//           id: string
//           name: string
//           slug: string
//           is_active: boolean
//           zone_id_code: string | null
//           is_activated: boolean
//           activation_token: string | null
//           activated_at: string | null
//           admin_email: string | null
//           created_at: string
//           updated_at: string
//         }
//         Insert: {
//           id?: string
//           name: string
//           slug: string
//           is_active?: boolean
//           zone_id_code?: string | null
//           is_activated?: boolean
//           activation_token?: string | null
//           activated_at?: string | null
//           admin_email?: string | null
//           created_at?: string
//           updated_at?: string
//         }
//         Update: {
//           id?: string
//           name?: string
//           slug?: string
//           is_active?: boolean
//           zone_id_code?: string | null
//           is_activated?: boolean
//           activation_token?: string | null
//           activated_at?: string | null
//           admin_email?: string | null
//           created_at?: string
//           updated_at?: string
//         }
//         Relationships: []
//       }
//       user_profiles: {
//         Row: {
//           id: string
//           role: Database['public']['Enums']['app_role']
//           zone_id: string | null
//           display_name: string | null
//           is_active: boolean
//           activated_at: string | null
//           invited_at: string | null
//           created_at: string
//           updated_at: string
//         }
//         Insert: {
//           id: string
//           role: Database['public']['Enums']['app_role']
//           zone_id?: string | null
//           display_name?: string | null
//           is_active?: boolean
//           activated_at?: string | null
//           invited_at?: string | null
//           created_at?: string
//           updated_at?: string
//         }
//         Update: {
//           id?: string
//           role?: Database['public']['Enums']['app_role']
//           zone_id?: string | null
//           display_name?: string | null
//           is_active?: boolean
//           activated_at?: string | null
//           invited_at?: string | null
//           created_at?: string
//           updated_at?: string
//         }
//         Relationships: [
//           {
//             foreignKeyName: 'user_profiles_zone_id_fkey'
//             columns: ['zone_id']
//             isOneToOne: false
//             referencedRelation: 'zones'
//             referencedColumns: ['id']
//           },
//         ]
//       }
//       zone_activation_codes: {
//         Row: {
//           id: string
//           zone_id: string
//           auth_user_id: string | null
//           email: string
//           display_name: string | null
//           kind: string
//           code_hash: string
//           expires_at: string
//           used_at: string | null
//           created_at: string
//         }
//         Insert: {
//           id?: string
//           zone_id: string
//           auth_user_id?: string | null
//           email: string
//           display_name?: string | null
//           kind?: string
//           code_hash: string
//           expires_at: string
//           used_at?: string | null
//           created_at?: string
//         }
//         Update: {
//           id?: string
//           zone_id?: string
//           auth_user_id?: string | null
//           email?: string
//           display_name?: string | null
//           kind?: string
//           code_hash?: string
//           expires_at?: string
//           used_at?: string | null
//           created_at?: string
//         }
//         Relationships: [
//           {
//             foreignKeyName: 'zone_activation_codes_zone_id_fkey'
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
//           kingschat_username: string | null
//           designation: string | null
//           title: string | null
//           age_group: string | null
//           zone_id: string
//           registration_status: Database['public']['Enums']['registration_status']
//           payment_status: Database['public']['Enums']['payment_status']
//           registration_source: Database['public']['Enums']['registration_source']
//           email: string | null
//           phone: string | null
//           country: string | null
//           guardian_email: string | null
//           guardian_phone: string | null
//           consent_acknowledged: boolean
//           created_at: string
//           updated_at: string
//         }
//         Insert: {
//           id?: string
//           first_name: string
//           surname: string
//           kingschat_username?: string | null
//           designation?: string | null
//           title?: string | null
//           age_group?: string | null
//           zone_id: string
//           registration_status?: Database['public']['Enums']['registration_status']
//           payment_status?: Database['public']['Enums']['payment_status']
//           registration_source: Database['public']['Enums']['registration_source']
//           email?: string | null
//           phone?: string | null
//           country?: string | null
//           guardian_email?: string | null
//           guardian_phone?: string | null
//           consent_acknowledged?: boolean
//           created_at?: string
//           updated_at?: string
//         }
//         Update: {
//           id?: string
//           first_name?: string
//           surname?: string
//           kingschat_username?: string | null
//           designation?: string | null
//           title?: string | null
//           age_group?: string | null
//           zone_id?: string
//           registration_status?: Database['public']['Enums']['registration_status']
//           payment_status?: Database['public']['Enums']['payment_status']
//           registration_source?: Database['public']['Enums']['registration_source']
//           email?: string | null
//           phone?: string | null
//           country?: string | null
//           guardian_email?: string | null
//           guardian_phone?: string | null
//           consent_acknowledged?: boolean
//           created_at?: string
//           updated_at?: string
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
//           id: string
//           actor_id: string | null
//           action: string
//           entity_type: string
//           entity_id: string
//           metadata: Json
//           created_at: string
//         }
//         Insert: never
//         Update: never
//         Relationships: []
//       }
//       export_batches: {
//         Row: {
//           id: string
//           export_type: 'kingspass' | 'registrations'
//           zone_id: string | null
//           actor_id: string | null
//           status: 'pending' | 'completed' | 'failed'
//           total_rows: number
//           exported_rows: number
//           file_name: string | null
//           created_at: string
//           completed_at: string | null
//         }
//         Insert: {
//           id?: string
//           export_type: 'kingspass' | 'registrations'
//           zone_id?: string | null
//           actor_id?: string | null
//           status?: 'pending' | 'completed' | 'failed'
//           total_rows?: number
//           exported_rows?: number
//           file_name?: string | null
//           created_at?: string
//           completed_at?: string | null
//         }
//         Update: {
//           id?: string
//           export_type?: 'kingspass' | 'registrations'
//           zone_id?: string | null
//           actor_id?: string | null
//           status?: 'pending' | 'completed' | 'failed'
//           total_rows?: number
//           exported_rows?: number
//           file_name?: string | null
//           created_at?: string
//           completed_at?: string | null
//         }
//         Relationships: []
//       }
//       export_rows: {
//         Row: {
//           id: string
//           batch_id: string
//           row_number: number
//           first_name: string | null
//           surname: string | null
//           kingschat_username: string | null
//           designation: string | null
//           title: string | null
//           age_group: string | null
//           zone_id: string | null
//           payment_status: string | null
//           registration_source: string | null
//           exported_at: string
//         }
//         Insert: {
//           id?: string
//           batch_id: string
//           row_number: number
//           first_name?: string | null
//           surname?: string | null
//           kingschat_username?: string | null
//           designation?: string | null
//           title?: string | null
//           age_group?: string | null
//           zone_id?: string | null
//           payment_status?: string | null
//           registration_source?: string | null
//           exported_at?: string
//         }
//         Update: Record<string, never>
//         Relationships: []
//       }
//     }
//     Views: { [_ in never]: never }
//     Functions: {
//       current_app_role: { Args: Record<PropertyKey, never>; Returns: string }
//       current_app_zone_id: { Args: Record<PropertyKey, never>; Returns: string }
//       is_hq_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
//       is_zone_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
//       import_registrations: {
//         Args: {
//           p_file_name: string
//           p_rows: Json
//           p_rows_in_file: number
//           p_rows_rejected: number
//           p_rows_skipped: number
//         }
//         Returns: { batch_id: string; rows_imported: number }[]
//       }
//       claim_zone: {
//         Args: { p_zone_id: string; p_auth_user_id: string; p_email: string; p_display_name?: string | null }
//         Returns: { success: boolean; zone_id: string | null; error: string | null }[]
//       }
//       claim_zone_activation: {
//         Args: { p_code: string; p_auth_user_id: string; p_display_name?: string | null }
//         Returns: { success: boolean; zone_id: string | null; error: string | null }[]
//       }
//       claim_staff_invitation: {
//         Args: { p_code: string; p_auth_user_id: string; p_display_name?: string | null }
//         Returns: { success: boolean; zone_id: string | null; error: string | null }[]
//       }
//       issue_zone_activation_code: {
//         Args: { p_zone_id: string; p_email: string; p_expires_at: string }
//         Returns: string
//       }
//       invite_zone_staff: {
//         Args: {
//           p_zone_id: string
//           p_email: string
//           p_display_name: string
//           p_expires_at: string
//           p_actor_id: string
//         }
//         Returns: string
//       }
//       set_staff_active: {
//         Args: { p_user_id: string; p_is_active: boolean; p_actor_id: string }
//         Returns: undefined
//       }
//       get_zone_staff: {
//         Args: { p_zone_id: string }
//         Returns: {
//           user_id: string
//           display_name: string | null
//           email: string
//           is_active: boolean
//           activated_at: string | null
//           invited_at: string | null
//           created_at: string
//         }[]
//       }
//       get_zone_activation_history: {
//         Args: { p_zone_id: string }
//         Returns: {
//           code_id: string
//           email: string
//           kind: string
//           display_name: string | null
//           created_at: string
//           expires_at: string
//           used_at: string | null
//           auth_user_id: string | null
//         }[]
//       }
//     }
//     Enums: {
//       app_role: 'hq_admin' | 'zone_admin'
//       registration_status: 'registered' | 'cancelled' | 'pending'
//       payment_status: 'unpaid' | 'paid' | 'refunded'
//       registration_source: 'public' | 'zone_bulk_upload'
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
          import_batch_id: string | null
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
          import_batch_id?: string | null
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
      import_batches: {
        Row: {
          id: string
          zone_id: number
          imported_by: string | null
          source: string
          file_name: string | null
          rows_in_file: number
          rows_imported: number
          rows_rejected: number
          rows_skipped_duplicates: number
          created_at: string
        }
        // Written only by public.import_registrations(); clients have read access only.
        Insert: never
        Update: never
        Relationships: [
          {
            foreignKeyName: 'import_batches_zone_id_fkey'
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
      hq_dashboard_stats: { Args: Record<PropertyKey, never>; Returns: Json }
      import_registrations: {
        Args: { p_file_name: string; p_rows: Json; p_rows_in_file: number; p_rows_rejected: number; p_rows_skipped: number }
        Returns: { batch_id: string; rows_imported: number }[]
      }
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
