-- Enable real-time for kings_chat_notifications table
-- so the Kings Chat Notifications page updates live.

alter publication supabase_realtime add table public.kings_chat_notifications;
