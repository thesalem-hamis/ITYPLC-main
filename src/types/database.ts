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
//           payment_submission_id: string | null
//           payment_confirmed_at: string | null
//           registration_source: Database['public']['Enums']['registration_source']
//           email: string | null
//           phone: string | null
//           country: string | null
//           guardian_email: string | null
//           guardian_phone: string | null
//           consent_acknowledged: boolean
//           kingspass_status: string
//           kingspass_exported_at: string | null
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
//           payment_submission_id?: string | null
//           payment_confirmed_at?: string | null
//           registration_source: Database['public']['Enums']['registration_source']
//           email?: string | null
//           phone?: string | null
//           country?: string | null
//           guardian_email?: string | null
//           guardian_phone?: string | null
//           consent_acknowledged?: boolean
//           kingspass_status?: string
//           kingspass_exported_at?: string | null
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
//           payment_submission_id?: string | null
//           payment_confirmed_at?: string | null
//           registration_source?: Database['public']['Enums']['registration_source']
//           email?: string | null
//           phone?: string | null
//           country?: string | null
//           guardian_email?: string | null
//           guardian_phone?: string | null
//           consent_acknowledged?: boolean
//           kingspass_status?: string
//           kingspass_exported_at?: string | null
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
//           {
//             foreignKeyName: 'registrations_payment_submission_id_fkey'
//             columns: ['payment_submission_id']
//             isOneToOne: false
//             referencedRelation: 'payment_submissions'
//             referencedColumns: ['id']
//           },
//         ]
//       }
//       payment_submissions: {
//         Row: {
//           id: string
//           zone_id: string
//           submitted_by: string
//           status: 'pending' | 'confirmed'
//           expected_amount: number
//           amount_received: number
//           reference: string | null
//           evidence_path: string
//           correction_note: string | null
//           correction_requested_at: string | null
//           confirmed_by: string | null
//           confirmed_at: string | null
//           created_at: string
//           updated_at: string
//         }
//         Insert: {
//           id?: string
//           zone_id: string
//           submitted_by: string
//           status?: 'pending' | 'confirmed'
//           expected_amount?: number
//           amount_received: number
//           reference?: string | null
//           evidence_path: string
//           correction_note?: string | null
//           correction_requested_at?: string | null
//           confirmed_by?: string | null
//           confirmed_at?: string | null
//           created_at?: string
//           updated_at?: string
//         }
//         Update: {
//           id?: string
//           zone_id?: string
//           submitted_by?: string
//           status?: 'pending' | 'confirmed'
//           expected_amount?: number
//           amount_received?: number
//           reference?: string | null
//           evidence_path?: string
//           correction_note?: string | null
//           correction_requested_at?: string | null
//           confirmed_by?: string | null
//           confirmed_at?: string | null
//           created_at?: string
//           updated_at?: string
//         }
//         Relationships: [
//           {
//             foreignKeyName: 'payment_submissions_zone_id_fkey'
//             columns: ['zone_id']
//             isOneToOne: false
//             referencedRelation: 'zones'
//             referencedColumns: ['id']
//           },
//         ]
//       }
//       payment_submission_participants: {
//         Row: {
//           id: string
//           submission_id: string
//           registration_id: string
//           fee_amount: number
//           is_active: boolean
//           submitted_email_sent_at: string | null
//           submitted_email_error: string | null
//           confirmed_email_sent_at: string | null
//           confirmed_email_error: string | null
//           created_at: string
//         }
//         Insert: {
//           id?: string
//           submission_id: string
//           registration_id: string
//           fee_amount: number
//           is_active?: boolean
//           submitted_email_sent_at?: string | null
//           submitted_email_error?: string | null
//           confirmed_email_sent_at?: string | null
//           confirmed_email_error?: string | null
//           created_at?: string
//         }
//         Update: {
//           id?: string
//           submission_id?: string
//           registration_id?: string
//           fee_amount?: number
//           is_active?: boolean
//           submitted_email_sent_at?: string | null
//           submitted_email_error?: string | null
//           confirmed_email_sent_at?: string | null
//           confirmed_email_error?: string | null
//           created_at?: string
//         }
//         Relationships: [
//           {
//             foreignKeyName: 'payment_submission_participants_submission_id_fkey'
//             columns: ['submission_id']
//             isOneToOne: false
//             referencedRelation: 'payment_submissions'
//             referencedColumns: ['id']
//           },
//           {
//             foreignKeyName: 'payment_submission_participants_registration_id_fkey'
//             columns: ['registration_id']
//             isOneToOne: false
//             referencedRelation: 'registrations'
//             referencedColumns: ['id']
//           },
//         ]
//       }
//       registration_tickets: {
//         Row: {
//           registration_id: string
//           ticket_token: string
//           issued_at: string
//           email_sent_at: string | null
//           email_error: string | null
//         }
//         Insert: {
//           registration_id: string
//           ticket_token?: string
//           issued_at?: string
//           email_sent_at?: string | null
//           email_error?: string | null
//         }
//         Update: {
//           registration_id?: string
//           ticket_token?: string
//           issued_at?: string
//           email_sent_at?: string | null
//           email_error?: string | null
//         }
//         Relationships: [
//           {
//             foreignKeyName: 'registration_tickets_registration_id_fkey'
//             columns: ['registration_id']
//             isOneToOne: true
//             referencedRelation: 'registrations'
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
//       zone_registration_capacity: {
//         Row: {
//           zone_id: string
//           approved_spaces: number
//           used_spaces: number
//           updated_at: string
//         }
//         Insert: {
//           zone_id: string
//           approved_spaces?: number
//           used_spaces?: number
//           updated_at?: string
//         }
//         Update: {
//           zone_id?: string
//           approved_spaces?: number
//           used_spaces?: number
//           updated_at?: string
//         }
//         Relationships: []
//       }
//       zone_delegate_targets: {
//         Row: {
//           zone_id: string
//           target: number
//           created_at: string
//           updated_at: string
//         }
//         Insert: {
//           zone_id: string
//           target: number
//           created_at?: string
//           updated_at?: string
//         }
//         Update: {
//           target?: number
//           updated_at?: string
//         }
//         Relationships: []
//       }
//       zone_registration_payments: {
//         Row: {
//           id: string
//           zone_id: string
//           submitted_by: string | null
//           status: 'pending' | 'confirmed' | 'rejected'
//           amount_received: number
//           reference: string | null
//           evidence_path: string | null
//           submitted_at: string
//           confirmed_by: string | null
//           confirmed_at: string | null
//           rejection_reason: string | null
//           rejected_by: string | null
//           rejected_at: string | null
//           created_at: string
//           updated_at: string
//         }
//         Insert: {
//           id?: string
//           zone_id: string
//           submitted_by?: string | null
//           status?: 'pending' | 'confirmed' | 'rejected'
//           amount_received: number
//           reference?: string | null
//           evidence_path?: string | null
//           submitted_at?: string
//           confirmed_by?: string | null
//           confirmed_at?: string | null
//           rejection_reason?: string | null
//           rejected_by?: string | null
//           rejected_at?: string | null
//           created_at?: string
//           updated_at?: string
//         }
//         Update: {
//           status?: 'pending' | 'confirmed' | 'rejected'
//           amount_received?: number
//           reference?: string | null
//           evidence_path?: string | null
//           confirmed_by?: string | null
//           confirmed_at?: string | null
//           rejection_reason?: string | null
//           rejected_by?: string | null
//           rejected_at?: string | null
//           updated_at?: string
//         }
//         Relationships: []
//       }
//       registration_allocations: {
//         Row: {
//           id: string
//           zone_id: string
//           payment_id: string | null
//           allocated_spaces: number
//           status: 'approved' | 'revoked'
//           reference: string | null
//           amount_received: number | null
//           approved_by: string | null
//           allocation_date: string
//           revoked_by: string | null
//           revoked_at: string | null
//           created_at: string
//         }
//         Insert: {
//           id?: string
//           zone_id: string
//           payment_id?: string | null
//           allocated_spaces: number
//           status?: 'approved' | 'revoked'
//           reference?: string | null
//           amount_received?: number | null
//           approved_by?: string | null
//           allocation_date?: string
//           revoked_by?: string | null
//           revoked_at?: string | null
//           created_at?: string
//         }
//         Update: {
//           allocated_spaces?: number
//           status?: 'approved' | 'revoked'
//           revoked_by?: string | null
//           revoked_at?: string | null
//         }
//         Relationships: []
//       }
//       registration_allocation_transactions: {
//         Row: {
//           id: string
//           zone_id: string
//           allocation_id: string | null
//           registration_id: string | null
//           transaction_type: 'allocation' | 'deduction' | 'reversal' | 'adjustment' | 'revocation'
//           spaces_delta: number
//           balance_before: number
//           balance_after: number
//           actor_id: string | null
//           reference: string | null
//           metadata: Json
//           created_at: string
//         }
//         Insert: {
//           id?: string
//           zone_id: string
//           allocation_id?: string | null
//           registration_id?: string | null
//           transaction_type: 'allocation' | 'deduction' | 'reversal' | 'adjustment' | 'revocation'
//           spaces_delta: number
//           balance_before: number
//           balance_after: number
//           actor_id?: string | null
//           reference?: string | null
//           metadata?: Json
//           created_at?: string
//         }
//         Update: never
//         Relationships: []
//       }
//       tools_pass_records: {
//         Row: {
//           registration_id: string
//           status: 'pending' | 'approved' | 'activated' | 'failed'
//           activation_available_at: string | null
//           approved_by: string | null
//           approved_at: string | null
//           activated_by: string | null
//           activated_at: string | null
//           failed_reason: string | null
//           created_at: string
//           updated_at: string
//         }
//         Insert: {
//           registration_id: string
//           status?: 'pending' | 'approved' | 'activated' | 'failed'
//           activation_available_at?: string | null
//           approved_by?: string | null
//           approved_at?: string | null
//           activated_by?: string | null
//           activated_at?: string | null
//           failed_reason?: string | null
//           created_at?: string
//           updated_at?: string
//         }
//         Update: {
//           status?: 'pending' | 'approved' | 'activated' | 'failed'
//           activation_available_at?: string | null
//           approved_by?: string | null
//           approved_at?: string | null
//           activated_by?: string | null
//           activated_at?: string | null
//           failed_reason?: string | null
//           updated_at?: string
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
//           registration_id: string | null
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
//           registration_id?: string | null
//           exported_at?: string
//         }
//         Update: Record<string, never>
//         Relationships: []
//       }
//       import_batches: {
//         Row: {
//           id: string
//           zone_id: string
//           actor_id: string | null
//           source: string
//           file_name: string
//           status: string
//           total_rows: number
//           valid_rows: number
//           error_rows: number
//           imported_rows: number
//           created_at: string
//           completed_at: string | null
//         }
//         Insert: {
//           id?: string
//           zone_id: string
//           actor_id?: string | null
//           source?: string
//           file_name: string
//           status?: string
//           total_rows?: number
//           valid_rows?: number
//           error_rows?: number
//           imported_rows?: number
//           created_at?: string
//           completed_at?: string | null
//         }
//         Update: Record<string, never>
//         Relationships: []
//       }
//       import_rows: {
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
//           phone: string | null
//           zone_id: string | null
//           payment_status: string | null
//           registration_source: string
//           status: string
//           error_message: string | null
//           created_at: string
//         }
//         Insert: Record<string, never>
//         Update: Record<string, never>
//         Relationships: []
//       }
//       kingspass_status_history: {
//         Row: {
//           id: string
//           registration_id: string
//           previous_status: string
//           new_status: string
//           note: string | null
//           actor_id: string | null
//           created_at: string
//         }
//         Insert: {
//           id?: string
//           registration_id: string
//           previous_status: string
//           new_status: string
//           note?: string | null
//           actor_id?: string | null
//           created_at?: string
//         }
//         Update: Record<string, never>
//         Relationships: []
//       }
//     }
//     Views: {
//       participant_directory: {
//         Row: {
//           id: string
//           first_name: string
//           surname: string
//           title: string | null
//           designation: string | null
//           age_group: string | null
//           email: string | null
//           phone: string | null
//           country: string | null
//           kingschat_username: string | null
//           registration_source: string
//           registration_status: string
//           payment_status: string
//           kingspass_status: string
//           kingspass_exported_at: string | null
//           created_at: string
//           zone_id: string
//           zone_name: string
//           qr_status: string
//           tools_pass_status: string
//         }
//         Relationships: []
//       }
//       zone_allocation_overview: {
//         Row: {
//           zone_id: string
//           zone_name: string
//           zone_id_code: string | null
//           approved_spaces: number
//           used_spaces: number
//           remaining_spaces: number
//           confirmed_amount: number
//           confirmed_payments: number
//         }
//         Relationships: []
//       }
//       zone_delegate_progress: {
//         Row: {
//           zone_id: string
//           zone_name: string
//           zone_id_code: string | null
//           target: number
//           registered: number
//           remaining: number
//           pct: number
//         }
//         Relationships: []
//       }
//       zone_analytics_overview: {
//         Row: {
//           zone_id: string
//           zone_name: string
//           zone_id_code: string | null
//           is_activated: boolean
//           total_registered: number
//           paid: number
//           unpaid: number
//           pending: number
//           cancelled: number
//           zone_managers: number
//           cell_leaders: number
//         }
//         Relationships: []
//       }
//     }
//     Functions: {
//       confirm_zone_registration_payment: {
//         Args: { p_actor_id: string; p_payment_id: string; p_allocated_spaces: number }
//         Returns: string
//       }
//       allocate_zone_spaces: {
//         Args: { p_actor_id: string; p_zone_id: string; p_spaces: number; p_reference?: string | null }
//         Returns: string
//       }
//       set_kingspass_status: {
//         Args: { p_actor_id: string; p_registration_ids: string[]; p_status: string; p_note?: string | null }
//         Returns: number
//       }
//       update_zone_staff: {
//         Args: { p_actor_id: string; p_user_id: string; p_display_name: string; p_email: string }
//         Returns: undefined
//       }
//       reject_zone_registration_payment: {
//         Args: { p_actor_id: string; p_payment_id: string; p_reason: string }
//         Returns: undefined
//       }
//       reverse_registration_payment: {
//         Args: { p_actor_id: string; p_registration_id: string; p_reason: string }
//         Returns: boolean
//       }
//       tools_pass_approve: {
//         Args: { p_actor_id: string; p_registration_ids: string[]; p_activation_available_at?: string | null }
//         Returns: number
//       }
//       tools_pass_activate: {
//         Args: { p_actor_id: string; p_registration_ids: string[] }
//         Returns: number
//       }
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
//           p_zone_id?: string | null
//         }
//         Returns: { batch_id: string; rows_imported: number }[]
//       }
//       registration_fee: {
//         Args: { p_designation: string }
//         Returns: number | null
//       }
//       submit_zone_payment_batch: {
//         Args: {
//           p_actor_id: string
//           p_registration_ids: string[]
//           p_amount_received: number
//           p_reference: string | null
//           p_evidence_path: string
//           p_submission_id?: string | null
//         }
//         Returns: { submission_id: string; expected_amount: number; participant_count: number }[]
//       }
//       request_payment_correction: {
//         Args: { p_actor_id: string; p_submission_id: string; p_reason: string }
//         Returns: undefined
//       }
//       confirm_payment_submission: {
//         Args: { p_actor_id: string; p_submission_id: string; p_evidence_verified: boolean }
//         Returns: {
//           registration_id: string
//           ticket_token: string
//           email: string | null
//           first_name: string
//           surname: string
//           title: string | null
//           zone_name: string
//         }[]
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
//       registration_source: 'public' | 'zone_ui' | 'zone_bulk_upload'
//     }
//     CompositeTypes: { [_ in never]: never }
//   }
// }



// Mirrors supabase/migrations (consolidated schema + registration contact
// extension + books/publications export tables) in the shape
// `supabase gen types typescript` produces.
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
          activation_token: string | null
          activated_at: string | null
          admin_email: string | null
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
          activation_token?: string | null
          activated_at?: string | null
          admin_email?: string | null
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
          activation_token?: string | null
          activated_at?: string | null
          admin_email?: string | null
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
          display_name: string | null
          is_active: boolean
          activated_at: string | null
          invited_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          role: Database['public']['Enums']['app_role']
          zone_id?: string | null
          display_name?: string | null
          is_active?: boolean
          activated_at?: string | null
          invited_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          role?: Database['public']['Enums']['app_role']
          zone_id?: string | null
          display_name?: string | null
          is_active?: boolean
          activated_at?: string | null
          invited_at?: string | null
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
      zone_activation_codes: {
        Row: {
          id: string
          zone_id: string
          auth_user_id: string | null
          email: string
          display_name: string | null
          kind: string
          code_hash: string
          expires_at: string
          used_at: string | null
          created_at: string
        }
        Insert: {
          id?: string
          zone_id: string
          auth_user_id?: string | null
          email: string
          display_name?: string | null
          kind?: string
          code_hash: string
          expires_at: string
          used_at?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          zone_id?: string
          auth_user_id?: string | null
          email?: string
          display_name?: string | null
          kind?: string
          code_hash?: string
          expires_at?: string
          used_at?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'zone_activation_codes_zone_id_fkey'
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
          payment_submission_id: string | null
          payment_confirmed_at: string | null
          registration_source: Database['public']['Enums']['registration_source']
          email: string | null
          phone: string | null
          country: string | null
          guardian_email: string | null
          guardian_phone: string | null
          consent_acknowledged: boolean
          kingspass_status: string
          kingspass_exported_at: string | null
          kingspass_ticket_category: string | null
          kingspass_ticket_id: string | null
          kingspass_colour_scheme: string[] | null
          kingspass_eligible: boolean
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
          payment_submission_id?: string | null
          payment_confirmed_at?: string | null
          registration_source: Database['public']['Enums']['registration_source']
          email?: string | null
          phone?: string | null
          country?: string | null
          guardian_email?: string | null
          guardian_phone?: string | null
          consent_acknowledged?: boolean
          kingspass_status?: string
          kingspass_exported_at?: string | null
          kingspass_ticket_category?: string | null
          kingspass_ticket_id?: string | null
          kingspass_colour_scheme?: string[] | null
          kingspass_eligible?: boolean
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
          payment_submission_id?: string | null
          payment_confirmed_at?: string | null
          registration_source?: Database['public']['Enums']['registration_source']
          email?: string | null
          phone?: string | null
          country?: string | null
          guardian_email?: string | null
          guardian_phone?: string | null
          consent_acknowledged?: boolean
          kingspass_status?: string
          kingspass_exported_at?: string | null
          kingspass_ticket_category?: string | null
          kingspass_ticket_id?: string | null
          kingspass_colour_scheme?: string[] | null
          kingspass_eligible?: boolean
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
          {
            foreignKeyName: 'registrations_payment_submission_id_fkey'
            columns: ['payment_submission_id']
            isOneToOne: false
            referencedRelation: 'payment_submissions'
            referencedColumns: ['id']
          },
        ]
      }
      payment_submissions: {
        Row: {
          id: string
          zone_id: string
          submitted_by: string
          status: 'pending' | 'confirmed'
          expected_amount: number
          amount_received: number
          reference: string | null
          evidence_path: string
          correction_note: string | null
          correction_requested_at: string | null
          confirmed_by: string | null
          confirmed_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          zone_id: string
          submitted_by: string
          status?: 'pending' | 'confirmed'
          expected_amount?: number
          amount_received: number
          reference?: string | null
          evidence_path: string
          correction_note?: string | null
          correction_requested_at?: string | null
          confirmed_by?: string | null
          confirmed_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          zone_id?: string
          submitted_by?: string
          status?: 'pending' | 'confirmed'
          expected_amount?: number
          amount_received?: number
          reference?: string | null
          evidence_path?: string
          correction_note?: string | null
          correction_requested_at?: string | null
          confirmed_by?: string | null
          confirmed_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'payment_submissions_zone_id_fkey'
            columns: ['zone_id']
            isOneToOne: false
            referencedRelation: 'zones'
            referencedColumns: ['id']
          },
        ]
      }
      payment_submission_participants: {
        Row: {
          id: string
          submission_id: string
          registration_id: string
          fee_amount: number
          is_active: boolean
          submitted_email_sent_at: string | null
          submitted_email_error: string | null
          confirmed_email_sent_at: string | null
          confirmed_email_error: string | null
          created_at: string
        }
        Insert: {
          id?: string
          submission_id: string
          registration_id: string
          fee_amount: number
          is_active?: boolean
          submitted_email_sent_at?: string | null
          submitted_email_error?: string | null
          confirmed_email_sent_at?: string | null
          confirmed_email_error?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          submission_id?: string
          registration_id?: string
          fee_amount?: number
          is_active?: boolean
          submitted_email_sent_at?: string | null
          submitted_email_error?: string | null
          confirmed_email_sent_at?: string | null
          confirmed_email_error?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'payment_submission_participants_submission_id_fkey'
            columns: ['submission_id']
            isOneToOne: false
            referencedRelation: 'payment_submissions'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'payment_submission_participants_registration_id_fkey'
            columns: ['registration_id']
            isOneToOne: false
            referencedRelation: 'registrations'
            referencedColumns: ['id']
          },
        ]
      }
      registration_tickets: {
        Row: {
          registration_id: string
          ticket_token: string
          issued_at: string
          email_sent_at: string | null
          email_error: string | null
        }
        Insert: {
          registration_id: string
          ticket_token?: string
          issued_at?: string
          email_sent_at?: string | null
          email_error?: string | null
        }
        Update: {
          registration_id?: string
          ticket_token?: string
          issued_at?: string
          email_sent_at?: string | null
          email_error?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'registration_tickets_registration_id_fkey'
            columns: ['registration_id']
            isOneToOne: true
            referencedRelation: 'registrations'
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
      zone_registration_capacity: {
        Row: {
          zone_id: string
          approved_spaces: number
          used_spaces: number
          updated_at: string
        }
        Insert: {
          zone_id: string
          approved_spaces?: number
          used_spaces?: number
          updated_at?: string
        }
        Update: {
          zone_id?: string
          approved_spaces?: number
          used_spaces?: number
          updated_at?: string
        }
        Relationships: []
      }
      zone_delegate_targets: {
        Row: {
          zone_id: string
          target: number
          created_at: string
          updated_at: string
        }
        Insert: {
          zone_id: string
          target: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          target?: number
          updated_at?: string
        }
        Relationships: []
      }
      zone_registration_payments: {
        Row: {
          id: string
          zone_id: string
          submitted_by: string | null
          status: 'pending' | 'confirmed' | 'rejected'
          amount_received: number
          reference: string | null
          evidence_path: string | null
          submitted_at: string
          confirmed_by: string | null
          confirmed_at: string | null
          rejection_reason: string | null
          rejected_by: string | null
          rejected_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          zone_id: string
          submitted_by?: string | null
          status?: 'pending' | 'confirmed' | 'rejected'
          amount_received: number
          reference?: string | null
          evidence_path?: string | null
          submitted_at?: string
          confirmed_by?: string | null
          confirmed_at?: string | null
          rejection_reason?: string | null
          rejected_by?: string | null
          rejected_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          status?: 'pending' | 'confirmed' | 'rejected'
          amount_received?: number
          reference?: string | null
          evidence_path?: string | null
          confirmed_by?: string | null
          confirmed_at?: string | null
          rejection_reason?: string | null
          rejected_by?: string | null
          rejected_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      registration_allocations: {
        Row: {
          id: string
          zone_id: string
          payment_id: string | null
          allocated_spaces: number
          status: 'approved' | 'revoked'
          reference: string | null
          amount_received: number | null
          approved_by: string | null
          allocation_date: string
          revoked_by: string | null
          revoked_at: string | null
          created_at: string
        }
        Insert: {
          id?: string
          zone_id: string
          payment_id?: string | null
          allocated_spaces: number
          status?: 'approved' | 'revoked'
          reference?: string | null
          amount_received?: number | null
          approved_by?: string | null
          allocation_date?: string
          revoked_by?: string | null
          revoked_at?: string | null
          created_at?: string
        }
        Update: {
          allocated_spaces?: number
          status?: 'approved' | 'revoked'
          revoked_by?: string | null
          revoked_at?: string | null
        }
        Relationships: []
      }
      registration_allocation_transactions: {
        Row: {
          id: string
          zone_id: string
          allocation_id: string | null
          registration_id: string | null
          transaction_type: 'allocation' | 'deduction' | 'reversal' | 'adjustment' | 'revocation'
          spaces_delta: number
          balance_before: number
          balance_after: number
          actor_id: string | null
          reference: string | null
          metadata: Json
          created_at: string
        }
        Insert: {
          id?: string
          zone_id: string
          allocation_id?: string | null
          registration_id?: string | null
          transaction_type: 'allocation' | 'deduction' | 'reversal' | 'adjustment' | 'revocation'
          spaces_delta: number
          balance_before: number
          balance_after: number
          actor_id?: string | null
          reference?: string | null
          metadata?: Json
          created_at?: string
        }
        Update: never
        Relationships: []
      }
      tools_pass_records: {
        Row: {
          registration_id: string
          status: 'pending' | 'approved' | 'activated' | 'failed'
          activation_available_at: string | null
          approved_by: string | null
          approved_at: string | null
          activated_by: string | null
          activated_at: string | null
          failed_reason: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          registration_id: string
          status?: 'pending' | 'approved' | 'activated' | 'failed'
          activation_available_at?: string | null
          approved_by?: string | null
          approved_at?: string | null
          activated_by?: string | null
          activated_at?: string | null
          failed_reason?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          status?: 'pending' | 'approved' | 'activated' | 'failed'
          activation_available_at?: string | null
          approved_by?: string | null
          approved_at?: string | null
          activated_by?: string | null
          activated_at?: string | null
          failed_reason?: string | null
          updated_at?: string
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
          registration_id: string | null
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
          registration_id?: string | null
          exported_at?: string
        }
        Update: Record<string, never>
        Relationships: []
      }
      import_batches: {
        Row: {
          id: string
          zone_id: string
          actor_id: string | null
          source: string
          file_name: string
          status: string
          total_rows: number
          valid_rows: number
          error_rows: number
          imported_rows: number
          created_at: string
          completed_at: string | null
        }
        Insert: {
          id?: string
          zone_id: string
          actor_id?: string | null
          source?: string
          file_name: string
          status?: string
          total_rows?: number
          valid_rows?: number
          error_rows?: number
          imported_rows?: number
          created_at?: string
          completed_at?: string | null
        }
        Update: Record<string, never>
        Relationships: []
      }
      import_rows: {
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
          phone: string | null
          zone_id: string | null
          payment_status: string | null
          registration_source: string
          status: string
          error_message: string | null
          created_at: string
        }
        Insert: Record<string, never>
        Update: Record<string, never>
        Relationships: []
      }
      kingspass_issuances: {
        Row: { id: string; registration_id: string; batch_id: string; success: boolean; error_message: string | null; actor_id: string | null; created_at: string }
        Insert: { registration_id: string; batch_id: string; success: boolean; error_message?: string | null }
        Update: Record<string, never>
        Relationships: []
      }
      kingspass_status_history: {
        Row: {
          id: string
          registration_id: string
          previous_status: string
          new_status: string
          note: string | null
          actor_id: string | null
          created_at: string
        }
        Insert: {
          id?: string
          registration_id: string
          previous_status: string
          new_status: string
          note?: string | null
          actor_id?: string | null
          created_at?: string
        }
        Update: Record<string, never>
        Relationships: []
      }
      kings_pass_classification_mapping: {
        Row: {
          id: string
          zone_id: string
          designation: string
          ticket_category: string
          ticket_id: string | null
          colour_scheme: string[]
          is_active: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          zone_id: string
          designation: string
          ticket_category: string
          ticket_id?: string | null
          colour_scheme?: string[]
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          zone_id?: string
          designation?: string
          ticket_category?: string
          ticket_id?: string | null
          colour_scheme?: string[]
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'kings_pass_classification_mapping_zone_id_fkey'
            columns: ['zone_id']
            isOneToOne: false
            referencedRelation: 'zones'
            referencedColumns: ['id']
          },
        ]
      }
      kings_chat_notifications: {
        Row: {
          id: string
          registration_id: string
          ticket_id: string | null
          kcusername: string
          message: string
          status: string
          error_message: string | null
          error_code: string | null
          attempt_number: number
          sent_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          registration_id: string
          ticket_id?: string | null
          kcusername: string
          message: string
          status?: string
          error_message?: string | null
          error_code?: string | null
          attempt_number?: number
          sent_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          registration_id?: string
          ticket_id?: string | null
          kcusername?: string
          message?: string
          status?: string
          error_message?: string | null
          error_code?: string | null
          attempt_number?: number
          sent_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'kings_chat_notifications_registration_id_fkey'
            columns: ['registration_id']
            isOneToOne: false
            referencedRelation: 'registrations'
            referencedColumns: ['id']
          },
        ]
      }
    }
    Views: {
      participant_directory: {
        Row: {
          id: string
          first_name: string
          surname: string
          title: string | null
          designation: string | null
          age_group: string | null
          email: string | null
          phone: string | null
          country: string | null
          kingschat_username: string | null
          registration_source: string
          registration_status: string
          payment_status: string
          kingspass_status: string
          kingspass_exported_at: string | null
          created_at: string
          zone_id: string
          zone_name: string
          qr_status: string
          tools_pass_status: string
        }
        Relationships: []
      }
      zone_allocation_overview: {
        Row: {
          zone_id: string
          zone_name: string
          zone_id_code: string | null
          approved_spaces: number
          used_spaces: number
          remaining_spaces: number
          confirmed_amount: number
          confirmed_payments: number
        }
        Relationships: []
      }
      zone_delegate_progress: {
        Row: {
          zone_id: string
          zone_name: string
          zone_id_code: string | null
          target: number
          registered: number
          remaining: number
          pct: number
        }
        Relationships: []
      }
      zone_analytics_overview: {
        Row: {
          zone_id: string
          zone_name: string
          zone_id_code: string | null
          is_activated: boolean
          total_registered: number
          paid: number
          unpaid: number
          pending: number
          cancelled: number
          zone_managers: number
          cell_leaders: number
        }
        Relationships: []
      }
    }
    Functions: {
      hq_update_delegate_contact: {
        Args: { p_registration_id: string; p_first_name: string; p_surname: string; p_email: string; p_phone: string; p_kingschat_username: string }
        Returns: undefined
      }
      confirm_zone_registration_payment: {
        Args: { p_actor_id: string; p_payment_id: string; p_allocated_spaces: number }
        Returns: string
      }
      allocate_zone_spaces: {
        Args: { p_actor_id: string; p_zone_id: string; p_spaces: number; p_reference?: string | null }
        Returns: string
      }
      set_kingspass_status: {
        Args: { p_actor_id: string; p_registration_ids: string[]; p_status: string; p_note?: string | null }
        Returns: number
      }
      update_zone_staff: {
        Args: { p_actor_id: string; p_user_id: string; p_display_name: string; p_email: string }
        Returns: undefined
      }
      reject_zone_registration_payment: {
        Args: { p_actor_id: string; p_payment_id: string; p_reason: string }
        Returns: undefined
      }
      reverse_registration_payment: {
        Args: { p_actor_id: string; p_registration_id: string; p_reason: string }
        Returns: boolean
      }
      tools_pass_approve: {
        Args: { p_actor_id: string; p_registration_ids: string[]; p_activation_available_at?: string | null }
        Returns: number
      }
      tools_pass_activate: {
        Args: { p_actor_id: string; p_registration_ids: string[] }
        Returns: number
      }
      current_app_role: { Args: Record<PropertyKey, never>; Returns: string }
      current_app_zone_id: { Args: Record<PropertyKey, never>; Returns: string }
      is_hq_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_zone_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      import_registrations: {
        Args: {
          p_file_name: string
          p_rows: Json
          p_rows_in_file: number
          p_rows_rejected: number
          p_rows_skipped: number
          p_zone_id?: string | null
        }
        Returns: { batch_id: string; rows_imported: number }[]
      }
      registration_fee: {
        Args: { p_designation: string }
        Returns: number | null
      }
      submit_zone_payment_batch: {
        Args: {
          p_actor_id: string
          p_registration_ids: string[]
          p_amount_received: number
          p_reference: string | null
          p_evidence_path: string
          p_submission_id?: string | null
        }
        Returns: { submission_id: string; expected_amount: number; participant_count: number }[]
      }
      request_payment_correction: {
        Args: { p_actor_id: string; p_submission_id: string; p_reason: string }
        Returns: undefined
      }
      confirm_payment_submission: {
        Args: { p_actor_id: string; p_submission_id: string; p_evidence_verified: boolean }
        Returns: {
          registration_id: string
          ticket_token: string
          email: string | null
          first_name: string
          surname: string
          title: string | null
          zone_name: string
        }[]
      }
      claim_zone: {
        Args: { p_zone_id: string; p_auth_user_id: string; p_email: string; p_display_name?: string | null }
        Returns: { success: boolean; zone_id: string | null; error: string | null }[]
      }
      claim_zone_activation: {
        Args: { p_code: string; p_auth_user_id: string; p_display_name?: string | null }
        Returns: { success: boolean; zone_id: string | null; error: string | null }[]
      }
      claim_staff_invitation: {
        Args: { p_code: string; p_auth_user_id: string; p_display_name?: string | null }
        Returns: { success: boolean; zone_id: string | null; error: string | null }[]
      }
      issue_zone_activation_code: {
        Args: { p_zone_id: string; p_email: string; p_expires_at: string }
        Returns: string
      }
      invite_zone_staff: {
        Args: {
          p_zone_id: string
          p_email: string
          p_display_name: string
          p_expires_at: string
          p_actor_id: string
        }
        Returns: string
      }
      set_staff_active: {
        Args: { p_user_id: string; p_is_active: boolean; p_actor_id: string }
        Returns: undefined
      }
      get_zone_staff: {
        Args: { p_zone_id: string }
        Returns: {
          user_id: string
          display_name: string | null
          email: string
          is_active: boolean
          activated_at: string | null
          invited_at: string | null
          created_at: string
        }[]
      }
      get_zone_activation_history: {
        Args: { p_zone_id: string }
        Returns: {
          code_id: string
          email: string
          kind: string
          display_name: string | null
          created_at: string
          expires_at: string
          used_at: string | null
          auth_user_id: string | null
        }[]
      }
    }
    Enums: {
      app_role: 'hq_admin' | 'zone_admin'
      registration_status: 'registered' | 'cancelled' | 'pending'
      payment_status: 'unpaid' | 'paid' | 'refunded'
      registration_source: 'public' | 'zone_ui' | 'zone_bulk_upload'
    }
    CompositeTypes: { [_ in never]: never }
  }
}

