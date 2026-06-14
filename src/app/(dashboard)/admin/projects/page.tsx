"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

type Project = {
  id: string;
  name: string;
  nameAr: string;
  location: string | null;
  locationAr: string | null;
  startDate: string;
  endDate: string;
  isActive: boolean;
  assignments: { user: { id: string; name: string; nameAr: string | null; role?: string } }[];
  _count: { zones: number };
};

import { useSession } from "next-auth/react";

export default function AdminProjectsPage() {
  const { data: session } = useSession();
  const [projects, setProjects] = useState<Project[]>([]);
  const [assignableUsers, setAssignableUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editProject, setEditProject] = useState<Project | null>(null);
  const [form, setForm] = useState({
    name: "", nameAr: "",
    description: "", descriptionAr: "",
    location: "", locationAr: "",
    startDate: "", endDate: "",
    userIds: [] as string[],
  });

  useEffect(() => { fetchAll(); }, []);

  async function fetchAll() {
    const [pRes, uRes] = await Promise.all([fetch("/api/projects"), fetch("/api/users")]);
    if (pRes.ok) setProjects(await pRes.json());
    if (uRes.ok) { 
      const u = await uRes.json(); 
      setAssignableUsers(u.filter((x: any) => x.role === "PROJECT_MANAGER" || x.role === "ENGINEER")); 
    }
    setLoading(false);
  }

  function toggleUser(id: string) {
    setForm((f) => ({
      ...f,
      userIds: f.userIds.includes(id) ? f.userIds.filter((m) => m !== id) : [...f.userIds, id],
    }));
  }

  async function handleSave() {
    if (!form.nameAr.trim() || !form.startDate || !form.endDate) {
      alert("يرجى تعبئة جميع الحقول الإجبارية المشار إليها بعلامة (*)");
      return;
    }

    setSaving(true);
    const payload = { ...form, name: form.name || form.nameAr };
    const url = editProject ? `/api/projects/${editProject.id}` : "/api/projects";
    const method = editProject ? "PUT" : "POST";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    setSaving(false);
    if (res.ok) {
      setShowModal(false);
      setEditProject(null);
      setForm({ name: "", nameAr: "", description: "", descriptionAr: "", location: "", locationAr: "", startDate: "", endDate: "", userIds: [] });
      fetchAll();
    }
  }

  function openEdit(p: Project) {
    setEditProject(p);
    setForm({
      name: p.name, nameAr: p.nameAr,
      description: "", descriptionAr: "", // Not returned in simple GET usually, or we can just leave empty if not fetched
      location: p.location || "", locationAr: p.locationAr || "",
      startDate: new Date(p.startDate).toISOString().split('T')[0],
      endDate: new Date(p.endDate).toISOString().split('T')[0],
      userIds: p.assignments.map(a => a.user.id),
    });
    setShowModal(true);
  }

  async function handleDelete(id: string) {
    if (!confirm("هل أنت متأكد من حذف هذا المشروع؟ جميع البيانات والمناطق والمهام المتعلقة به ستُحذف نهائياً.")) return;
    await fetch(`/api/projects/${id}`, { method: "DELETE" });
    fetchAll();
  }

  const totalDays = (p: Project) => Math.ceil((new Date(p.endDate).getTime() - new Date(p.startDate).getTime()) / 86400000);
  const elapsed = (p: Project) => Math.max(0, Math.ceil((Date.now() - new Date(p.startDate).getTime()) / 86400000));
  const progress = (p: Project) => Math.min(100, Math.round((elapsed(p) / totalDays(p)) * 100));

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">إدارة المشاريع</h1>
          <p className="text-slate-400 text-sm mt-0.5">{projects.length} مشروع مسجّل</p>
        </div>
        {session?.user?.role !== "ENGINEER" && (
          <button id="create-project-btn" onClick={() => { setEditProject(null); setForm({ name: "", nameAr: "", description: "", descriptionAr: "", location: "", locationAr: "", startDate: "", endDate: "", userIds: [] }); setShowModal(true); }} className="btn btn-primary">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
            مشروع جديد
          </button>
        )}
      </div>

      {loading ? (
        <div className="text-center text-slate-500 py-20">جاري التحميل...</div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {projects.map((p) => {
            const pct = progress(p);
            const isOverdue = new Date(p.endDate) < new Date();
            return (
              <div key={p.id} className="glass-card glass-card-hover p-5">
                {/* Header */}
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="font-bold text-white text-base">{p.nameAr}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">{p.name}</p>
                  </div>
                  <span className={`badge ${p.isActive ? "badge-completed" : "badge-pending"}`}>
                    {p.isActive ? "نشط" : "متوقف"}
                  </span>
                </div>

                {/* Location */}
                {p.locationAr && (
                  <p className="text-xs text-slate-400 mb-3 flex items-center gap-1">
                    <span>📍</span> {p.locationAr}
                  </p>
                )}

                {/* Timeline */}
                <div className="flex justify-between text-xs text-slate-500 mb-1.5">
                  <span>{new Date(p.startDate).toLocaleDateString("ar-IQ")}</span>
                  <span className={isOverdue ? "text-red-400 font-medium" : ""}>
                    {new Date(p.endDate).toLocaleDateString("ar-IQ")}
                    {isOverdue && " ⚠️"}
                  </span>
                </div>
                <div className="progress-bar mb-3">
                  <div className="progress-fill" style={{ width: `${pct}%`, background: isOverdue ? "rgb(239 68 68)" : undefined }} />
                </div>
                <p className="text-xs text-slate-600 mb-4">{pct}% من الجدول الزمني</p>

                {/* Stats Row */}
                <div className="flex items-center justify-between pt-3 border-t border-white/5">
                  <div className="flex items-center gap-4 text-xs text-slate-500">
                    <span>🗺️ {p._count.zones} منطقة</span>
                  </div>
                  <div className="flex -space-x-1.5 rtl:space-x-reverse">
                    {p.assignments.slice(0, 4).map((a) => {
                      const isPM = a.user.role === "PROJECT_MANAGER";
                      return (
                        <div key={a.user.id} title={`${a.user.nameAr || a.user.name} - ${isPM ? 'مدير' : 'مهندس'}`}
                          className={`w-7 h-7 rounded-lg border flex items-center justify-center text-xs font-bold ${
                            isPM ? "bg-amber-500/20 border-amber-500/30 text-amber-400" : "bg-blue-500/20 border-blue-500/30 text-blue-400"
                          }`}>
                          {(a.user.nameAr || a.user.name).charAt(0)}
                        </div>
                      );
                    })}
                    {p.assignments.length === 0 && <span className="text-xs text-slate-600 italic">لا يوجد طاقم</span>}
                    {p.assignments.length > 4 && <div className="w-7 h-7 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center text-[10px] text-slate-400">+{p.assignments.length - 4}</div>}
                  </div>
                </div>

                {/* Actions */}
                {session?.user?.role !== "ENGINEER" && (
                  <div className="flex items-center gap-2 mt-4 pt-3 border-t border-white/5">
                    <button onClick={() => openEdit(p)} className="flex-1 btn bg-white/5 hover:bg-white/10 text-slate-300 py-1.5 text-xs">
                      تعديل
                    </button>
                    <button onClick={() => handleDelete(p.id)} className="flex-1 btn bg-red-500/10 hover:bg-red-500/20 text-red-400 py-1.5 text-xs">
                      حذف
                    </button>
                  </div>
                )}
              </div>
            );
          })}
          {projects.length === 0 && (
            <div className="col-span-2 glass-card p-16 text-center">
              <p className="text-5xl mb-3">🏗️</p>
              <p className="text-slate-500">لا توجد مشاريع بعد</p>
            </div>
          )}
        </div>
      )}

      {/* Create Project Modal */}
      {showModal && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-2 sm:p-4 bg-black/80 backdrop-blur-sm overflow-hidden">
          <div className="glass-card w-full max-w-4xl max-h-[95vh] flex flex-col p-4 sm:p-6 animate-fade-in">
            <h2 className="text-lg font-bold text-white mb-4 flex-shrink-0">{editProject ? "تعديل المشروع" : "إنشاء مشروع جديد"}</h2>
            <div className="space-y-4 overflow-y-auto flex-1 pr-1 custom-scrollbar">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="floating-group">
                  <input className="floating-input peer" placeholder=" " value={form.nameAr} onChange={(e) => setForm({ ...form, nameAr: e.target.value })} />
                  <label className="floating-label">اسم المشروع (AR) *</label>
                </div>
                <div className="floating-group">
                  <input className="floating-input peer" dir="ltr" placeholder=" " value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                  <label className="floating-label">Project Name (EN)</label>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="floating-group">
                  <input className="floating-input peer" placeholder=" " value={form.locationAr} onChange={(e) => setForm({ ...form, locationAr: e.target.value })} />
                  <label className="floating-label">الموقع (AR)</label>
                </div>
                <div className="floating-group">
                  <input className="floating-input peer" dir="ltr" placeholder=" " value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
                  <label className="floating-label">Location (EN)</label>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="floating-group">
                  <input type="date" className="floating-input peer" dir="ltr" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
                  <label className="floating-label" style={{ top: "0.5rem", fontSize: "0.65rem", color: "rgba(212, 175, 55, 0.8)", transform: "translateY(0)" }}>تاريخ البداية *</label>
                </div>
                <div className="floating-group">
                  <input type="date" className="floating-input peer" dir="ltr" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} />
                  <label className="floating-label" style={{ top: "0.5rem", fontSize: "0.65rem", color: "rgba(212, 175, 55, 0.8)", transform: "translateY(0)" }}>تاريخ الانتهاء *</label>
                </div>
              </div>
              <div>
                <label className="text-xs text-slate-400 mb-2 block">تعيين طاقم المشروع (مديرين ومهندسين)</label>
                {assignableUsers.length === 0 ? (
                  <p className="text-xs text-slate-600 italic">لا يوجد مستخدمون — أنشئ أولاً من صفحة المستخدمين</p>
                ) : (
                  <div className="space-y-1.5 max-h-36 overflow-y-auto">
                    {assignableUsers.map((user) => {
                      const isPM = user.role === "PROJECT_MANAGER";
                      // If the current logged-in user is a PM, we might not let them assign other PMs easily, or we just let them check the box.
                      return (
                        <label key={user.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-white/5 cursor-pointer">
                          <input type="checkbox" checked={form.userIds.includes(user.id)} onChange={() => toggleUser(user.id)} className="rounded" />
                          <div className={`w-6 h-6 rounded-md flex items-center justify-center text-xs font-bold ${
                            isPM ? "bg-amber-500/15 text-amber-400" : "bg-blue-500/15 text-blue-400"
                          }`}>
                            {(user.nameAr || user.name).charAt(0)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <span className="text-sm text-slate-300 block">{user.nameAr || user.name}</span>
                            <span className="text-[10px] text-slate-500">{isPM ? "مدير مشروع" : "مهندس"}</span>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
            <div className="flex gap-3 mt-4 pt-4 border-t border-white/10 flex-shrink-0">
              <button className="btn btn-primary flex-1 py-3" onClick={handleSave} disabled={saving}>
                {saving ? "جاري الحفظ..." : (editProject ? "حفظ التعديلات" : "إنشاء المشروع")}
              </button>
              <button className="btn btn-secondary flex-1 py-3" onClick={() => setShowModal(false)}>إلغاء</button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
