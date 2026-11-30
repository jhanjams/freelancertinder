import { q } from "./db.ts";
export function notify(userId: number, type: string, title: string, body: string, link?: string) {
  q.run("INSERT INTO notifications(user_id,type,title,body,link) VALUES (?,?,?,?,?)", userId, type, title, body, link ?? null);
}
export function activity(userId: number | null, kind: string) { q.run("INSERT INTO activity_log(user_id,kind) VALUES (?,?)", userId, kind); }
export function audit(adminId: number, action: string, targetType?: string, targetId?: number, detail?: string) {
  q.run("INSERT INTO admin_audit_logs(admin_id,action,target_type,target_id,detail) VALUES (?,?,?,?,?)", adminId, action, targetType ?? null, targetId ?? null, detail ?? null);
}
