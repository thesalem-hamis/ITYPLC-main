// // Supabase Edge Function (Deno). Lets an HQ administrator invite a staff member and link
// // them to a zone. The service-role key stays inside this function and is never sent to browsers.
// import { createClient } from 'npm:@supabase/supabase-js@2'
// import { handleProvision, type StaffRole } from './handler.ts'

// const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? ''
// const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
// // Set with: supabase secrets set SITE_URL=https://your-production-domain
// const siteUrl = (Deno.env.get('SITE_URL') ?? '').replace(/\/$/, '')

// const admin = createClient(supabaseUrl, serviceRoleKey, {
//   auth: { autoRefreshToken: false, persistSession: false },
// })

// Deno.serve((req) =>
//   handleProvision(req, {
//     allowedOrigin: siteUrl || '*',

//     async getCallerId(jwt) {
//       const { data, error } = await admin.auth.getUser(jwt)
//       return error || !data.user ? null : data.user.id
//     },

//     async getRole(userId) {
//       const { data } = await admin.from('profiles').select('role').eq('id', userId).maybeSingle()
//       return (data?.role as StaffRole | undefined) ?? null
//     },

//     async zoneExists(zoneId) {
//       const { data } = await admin.from('zones').select('id').eq('id', zoneId).maybeSingle()
//       return data !== null
//     },

//     async inviteUser(email) {
//       const { data, error } = await admin.auth.admin.inviteUserByEmail(email, {
//         redirectTo: siteUrl ? `${siteUrl}/auth/set-password` : undefined,
//       })
//       if (error || !data.user) {
//         return { error: error?.code === 'email_exists' || error?.status === 422 ? 'exists' : 'failed' }
//       }
//       return { userId: data.user.id }
//     },

//     async createProfile({ userId, fullName, role, zoneId, actorId }) {
//       const { error } = await admin.rpc('provision_staff_profile', {
//         p_user_id: userId,
//         p_full_name: fullName,
//         p_role: role,
//         p_zone_id: zoneId,
//         p_actor_id: actorId,
//       })
//       return !error
//     },

//     async deleteUser(userId) {
//       await admin.auth.admin.deleteUser(userId)
//     },
//   }),
// )
