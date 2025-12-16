import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";

export async function createAuditLog(
  entityType: string,
  entityId: string,
  action: string,
  oldData?: Json,
  newData?: Json
) {
  const { data: { user } } = await supabase.auth.getUser();
  
  await supabase.from("audit_logs").insert([{
    entity_type: entityType,
    entity_id: entityId,
    action,
    user_id: user?.id || null,
    old_data: oldData || null,
    new_data: newData || null,
  }]);
}
