import { supabase } from "@/integrations/supabase/client";

export async function createNotification(args: {
  user_id: string;
  type: string;
  title: string;
  message?: string;
  link?: string;
}) {
  await supabase.from("notifications").insert({
    user_id: args.user_id,
    type: args.type,
    title: args.title,
    message: args.message ?? null,
    link: args.link ?? null,
  });
}

export async function logAudit(user_id: string, module: string, action: string, metadata?: Record<string, unknown>) {
  await supabase.from("audit_logs").insert({
    user_id,
    module,
    action,
    metadata: (metadata ?? {}) as never,
  });
}
