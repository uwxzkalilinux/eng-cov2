"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { useSession } from "next-auth/react";

const STATUS_LABELS: Record<string, string> = { PENDING: "قيد الانتظار", IN_PROGRESS: "قيد التنفيذ", COMPLETED: "مكتمل", OVERDUE: "متأخر", CANCELLED: "ملغى" };
const STATUS_BADGE: Record<string, string> = { PENDING: "badge-pending", IN_PROGRESS: "badge-in-progress", COMPLETED: "badge-completed", OVERDUE: "badge-overdue", CANCELLED: "bg-slate-500/20 text-slate-400 border-slate-500/30" };
const PRIORITY_LABELS: Record<string, string> = { LOW: "منخفضة", MEDIUM: "متوسطة", HIGH: "عالية", CRITICAL: "حرجة" };

export default function TaskDetailPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const { data: session } = useSession();
  const [task, setTask] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [comment, setComment] = useState("");
  const [sendingComment, setSendingComment] = useState(false);
  const [editEndDate, setEditEndDate] = useState("");
  const [savingDate, setSavingDate] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [engineers, setEngineers] = useState<any[]>([]);
  const [updatingEngineer, setUpdatingEngineer] = useState(false);

  useEffect(() => { 
    fetchTask(); 
    fetchEngineers();
  }, [id]);

  async function fetchEngineers() {
    const res = await fetch("/api/users");
    if (res.ok) {
      const users = await res.json();
      setEngineers(users.filter((u: any) => u.role === "ENGINEER"));
    }
  }

  async function fetchTask() {
    const res = await fetch(`/api/tasks/${id}`);
    if (res.ok) { const data = await res.json(); setTask(data); setEditEndDate(data.endDate.slice(0, 10)); }
    setLoading(false);
  }

  async function updateStatus(newStatus: string) {
    setUpdatingStatus(true);
    await fetch(`/api/tasks/${id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: newStatus }) });
    setUpdatingStatus(false);
    fetchTask();
  }

  async function updateEngineer(newEngineerId: string) {
    if (!newEngineerId) return;
    setUpdatingEngineer(true);
    await fetch(`/api/tasks/${id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ engineerId: newEngineerId }) });
    setUpdatingEngineer(false);
    fetchTask();
  }

  async function submitComment() {
    if (!comment.trim()) return;
    setSendingComment(true);
    const res = await fetch(`/api/tasks/${id}/comments`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ body: comment }) });
    setSendingComment(false);
    if (res.ok) {
      setComment("");
      fetchTask();
    } else {
      const data = await res.json();
      alert("لم يتم إرسال التعليق: " + (data.error || "خطأ غير معروف"));
    }
  }

  async function updateEndDate() {
    setSavingDate(true);
    await fetch(`/api/tasks/${id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ endDate: editEndDate }) });
    setSavingDate(false);
    fetchTask();
  }

  async function uploadFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const fd = new FormData();
    fd.append("file", file);
    await fetch(`/api/tasks/${id}/attachments`, { method: "POST", body: fd });
    setUploading(false);
    fetchTask();
  }

  async function handleDelete() {
    if (!confirm("هل أنت متأكد من حذف هذه الفقرة نهائياً؟")) return;
    setDeleting(true);
    const res = await fetch(`/api/tasks/${id}`, { method: "DELETE" });
    if (res.ok) {
      router.push("/manager/tasks");
    } else {
      alert("حدث خطأ أثناء الحذف.");
      setDeleting(false);
    }
  }

  async function deleteAttachment(attachmentId: string) {
    if (!confirm("هل أنت متأكد من حذف هذا المرفق نهائياً؟")) return;
    
    const res = await fetch(`/api/attachments/${attachmentId}`, {
      method: "DELETE",
    });
    
    if (res.ok) {
      setTask((t: any) => ({ ...t, attachments: t.attachments.filter((a: any) => a.id !== attachmentId) }));
    } else {
      alert("حدث خطأ أثناء حذف المرفق");
    }
  }

  if (loading) return <div className="text-center text-slate-500 py-20">جاري التحميل...</div>;
  if (!task) return <div className="text-center text-red-400 py-20">الفقرة غير موجودة</div>;

  const isOverdue = new Date(task.endDate) < new Date() && task.status !== "COMPLETED";

  return (
    <div className="animate-fade-in space-y-5 w-full">
      {/* Header */}
      <div className="glass-card p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className={`badge ${STATUS_BADGE[task.status]}`}>{STATUS_LABELS[task.status]}</span>
              <span className="badge badge-pending">{PRIORITY_LABELS[task.priority]}</span>
              {isOverdue && <span className="badge badge-overdue animate-pulse-glow">⚠️ متأخرة</span>}
            </div>
            <h1 className="text-xl font-bold text-white">{task.titleAr}</h1>
            <p className="text-slate-400 text-sm mt-1">{task.descriptionAr}</p>
          </div>
          <div className="flex flex-col items-end gap-3">
            <button 
              onClick={handleDelete} 
              disabled={deleting} 
              className="btn btn-danger py-2 px-4 text-xs">
              {deleting ? "جاري الحذف..." : "حذف الفقرة 🗑️"}
            </button>

            <div className="form-group w-40">
              <label className="form-label-tab text-xs py-1">تغيير الحالة</label>
              <select
                className="input text-sm font-bold"
                value={task.status}
                disabled={updatingStatus}
                onChange={(e) => updateStatus(e.target.value)}
              >
                <option value="PENDING">بالانتظار ⏱️</option>
                <option value="IN_PROGRESS">قيد التنفيذ ⏳</option>
                <option value="COMPLETED">مكتمل ✅</option>
                <option value="CANCELLED">ملغى ❌</option>
              </select>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6 pt-6 border-t border-white/5">
          <div className="form-group">
            <label className="form-label-tab text-xs">المنطقة</label>
            <div className="input h-11 flex items-center text-sm font-bold">{task.zone.nameAr}</div>
          </div>
          
          <div className="form-group">
            <label className="form-label-tab text-xs">المهندس المسؤول</label>
            {session?.user?.role === "SUPER_ADMIN" || session?.user?.role === "PROJECT_MANAGER" ? (
              <select 
                className="input h-11 text-sm font-bold"
                value={task.engineerId}
                disabled={updatingEngineer}
                onChange={(e) => updateEngineer(e.target.value)}
              >
                {engineers.map((e) => (
                  <option key={e.id} value={e.id}>{e.nameAr || e.name}</option>
                ))}
              </select>
            ) : (
              <div className="input h-11 flex items-center text-sm font-bold">{task.engineer.nameAr || task.engineer.name}</div>
            )}
          </div>
          
          <div className="form-group">
            <label className="form-label-tab text-xs">تاريخ البداية</label>
            <div className="input h-11 flex items-center text-sm font-bold">{new Date(task.startDate).toLocaleDateString("ar-IQ")}</div>
          </div>
          
          <div className="form-group">
            <label className="form-label-tab text-xs">الموعد النهائي</label>
            <div className="flex w-full">
              <input type="date" className="input h-11 text-sm font-bold rounded-l-none border-l border-white/10" dir="ltr" value={editEndDate} onChange={(e) => setEditEndDate(e.target.value)} />
              <button className="btn btn-primary h-11 rounded-r-none px-4" onClick={updateEndDate} disabled={savingDate}>
                {savingDate ? "..." : "حفظ"}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Custom Fields */}
        {task.customFields.length > 0 && (
          <div className="glass-card p-5">
            <h2 className="font-semibold text-white mb-4">الحقول المخصصة</h2>
            <div className="space-y-4">
              {task.customFields.map((field: any) => {
                const value = task.fieldValues.find((fv: any) => fv.fieldId === field.id);
                return (
                  <div key={field.id} className="form-group">
                    <label className="form-label-tab text-xs flex justify-between gap-4">
                      <span>{field.labelAr}</span>
                      {field.isRequired && <span className="text-red-700">مطلوب</span>}
                    </label>
                    <div className="input min-h-11 flex items-center text-sm font-bold">
                      {value ? (
                        <span className="text-white">{value.value}</span>
                      ) : (
                        <span className="text-slate-500 italic">لم يُعبأ بعد</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Attachments */}
        <div className="glass-card p-5">
          <h2 className="font-semibold text-white mb-4">المرفقات (دليل الإنجاز)</h2>
          <div className="space-y-2 mb-3">
            {task.attachments.map((att: any) => (
              <div key={att.id} className="flex items-center gap-2">
                <a href={att.url} target="_blank" rel="noopener noreferrer"
                  className="flex items-center gap-3 p-2 rounded-xl bg-white/3 border border-white/5 hover:border-amber-500/20 transition-colors group flex-1">
                  <div className="w-8 h-8 rounded-lg bg-amber-500/10 flex items-center justify-center text-amber-400">
                    {att.fileType.includes("pdf") ? "📄" : "🖼️"}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-slate-300 group-hover:text-amber-400 truncate">{att.filename}</p>
                    <p className="text-xs text-slate-600">{(att.fileSize / 1024).toFixed(1)} KB</p>
                  </div>
                </a>
                {session?.user?.role === "SUPER_ADMIN" && (
                  <button onClick={() => deleteAttachment(att.id)} className="w-10 h-10 flex items-center justify-center rounded-xl bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors" title="حذف المرفق">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                  </button>
                )}
              </div>
            ))}
            {task.attachments.length === 0 && <p className="text-slate-600 text-sm">لا توجد مرفقات</p>}
          </div>
          <label className="btn btn-secondary w-full cursor-pointer">
            <input type="file" className="hidden" accept="image/*,.pdf" onChange={uploadFile} disabled={uploading} />
            {uploading ? "جاري الرفع..." : "📎 رفع ملف"}
          </label>
        </div>
      </div>

      {/* Comments Thread */}
      <div className="glass-card p-5">
        <h2 className="font-semibold text-white mb-4">التعليقات ({task.comments.length})</h2>
        <div className="space-y-3 mb-4 max-h-96 overflow-y-auto">
          {task.comments.map((c: any) => (
            <div key={c.id} className={`flex gap-3 ${c.author.role === "ENGINEER" ? "flex-row-reverse" : ""}`}>
              <div className="w-8 h-8 rounded-xl bg-slate-700 flex items-center justify-center text-xs font-bold text-white flex-shrink-0">
                {(c.author.nameAr || c.author.name).charAt(0)}
              </div>
              <div className={`max-w-xs ${c.author.role === "ENGINEER" ? "items-end" : "items-start"} flex flex-col`}>
                <div className={`px-4 py-2.5 rounded-2xl text-sm ${c.author.role === "ENGINEER" ? "bg-amber-500/10 border border-amber-500/20 text-amber-100 rounded-tl-sm" : "bg-white/5 border border-white/10 text-slate-200 rounded-tr-sm"}`}>
                  {c.body}
                </div>
                <p className="text-xs text-slate-600 mt-1 px-1">
                  {c.author.nameAr || c.author.name} • {new Date(c.createdAt).toLocaleString("ar-IQ")}
                </p>
              </div>
            </div>
          ))}
          {task.comments.length === 0 && <p className="text-slate-600 text-sm text-center py-4">لا توجد تعليقات بعد</p>}
        </div>

        <div className="flex gap-3">
          <input className="input flex-1" placeholder="اكتب تعليقاً..." value={comment} onChange={(e) => setComment(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && submitComment()} />
          <button className="btn btn-primary px-5" onClick={submitComment} disabled={sendingComment || !comment.trim()}>
            {sendingComment ? "..." : "إرسال"}
          </button>
        </div>
      </div>

      {/* Activity Log */}
      <div className="glass-card p-5">
        <h2 className="font-semibold text-white mb-4">سجل النشاط</h2>
        <div className="space-y-2">
          {task.activityLogs.map((log: any) => (
            <div key={log.id} className="flex items-start gap-3 text-sm">
              <div className="w-1.5 h-1.5 rounded-full bg-amber-400 mt-2 flex-shrink-0" />
              <div>
                <span className="text-slate-300">{log.descriptionAr}</span>
                <span className="text-slate-600 text-xs mr-2">• {log.user.nameAr || log.user.name} • {new Date(log.createdAt).toLocaleDateString("ar-IQ")}</span>
              </div>
            </div>
          ))}
          {task.activityLogs.length === 0 && <p className="text-slate-600 text-sm">لا يوجد نشاط</p>}
        </div>
      </div>
    </div>
  );
}
