"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

export default function ManagerZonesPage() {
  const [zones, setZones] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [engineers, setEngineers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [selectedProject, setSelectedProject] = useState("");
  const [form, setForm] = useState({ name: "", nameAr: "", description: "", projectId: "", engineerIds: [] as string[] });

  useEffect(() => { fetchAll(); }, []);

  async function fetchAll() {
    const [zRes, pRes, uRes] = await Promise.all([fetch("/api/zones"), fetch("/api/projects"), fetch("/api/users")]);
    if (zRes.ok) setZones(await zRes.json());
    if (pRes.ok) setProjects(await pRes.json());
    if (uRes.ok) { const u = await uRes.json(); setEngineers(u.filter((u: any) => u.role === "ENGINEER")); }
    setLoading(false);
  }

  async function handleCreate() {
    if (!form.nameAr.trim() || !form.projectId) {
      alert("يرجى تعبئة الحقول الإجبارية (*)");
      return;
    }

    setSaving(true);
    const payload = { ...form, name: form.name || form.nameAr };
    const res = await fetch("/api/zones", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    setSaving(false);
    if (res.ok) { 
      setShowModal(false); 
      fetchAll(); 
      setForm({ name: "", nameAr: "", description: "", projectId: "", engineerIds: [] }); 
      alert("تمت الإضافة بنجاح");
    } else {
      alert("حدث خطأ أثناء الإنشاء");
    }
  }

  function toggleEngineer(id: string) {
    setForm((f) => ({
      ...f,
      engineerIds: f.engineerIds.includes(id) ? f.engineerIds.filter((e) => e !== id) : [...f.engineerIds, id],
    }));
  }

  const filtered = selectedProject ? zones.filter((z) => z.projectId === selectedProject) : zones;

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">المناطق</h1>
          <p className="text-slate-400 text-sm mt-0.5">{zones.length} منطقة في جميع المشاريع</p>
        </div>
        <button id="create-zone-btn" onClick={() => setShowModal(true)} className="btn btn-primary">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
          إنشاء منطقة
        </button>
      </div>

      {/* Project Filter */}
      <div className="glass-card p-4 mb-4">
        <select className="input w-64" value={selectedProject} onChange={(e) => setSelectedProject(e.target.value)}>
          <option value="">جميع المشاريع</option>
          {projects.map((p) => <option key={p.id} value={p.id}>{p.nameAr}</option>)}
        </select>
      </div>

      {loading ? (
        <div className="text-center text-slate-500 py-12">جاري التحميل...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((zone) => (
            <div key={zone.id} className="glass-card glass-card-hover p-5">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="font-semibold text-white">{zone.nameAr}</h3>
                  <p className="text-xs text-slate-500">{zone.name}</p>
                </div>
                <span className="badge badge-in-progress">{zone._count.tasks} فقرة</span>
              </div>

              {zone.description && <p className="text-xs text-slate-500 mb-3">{zone.description}</p>}

              <div>
                <p className="text-xs text-slate-500 mb-2">المهندسون المعيّنون:</p>
                {zone.engineers.length === 0 ? (
                  <p className="text-xs text-slate-600 italic">لم يُعيَّن مهندسون بعد</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {zone.engineers.map((ze: any) => (
                      <div key={ze.id} className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-white/5 border border-white/8">
                        <div className="w-5 h-5 rounded-md bg-slate-600 flex items-center justify-center text-xs font-bold text-white">
                          {(ze.user.nameAr || ze.user.name).charAt(0)}
                        </div>
                        <span className="text-xs text-slate-300">{ze.user.nameAr || ze.user.name}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
          {filtered.length === 0 && (
            <div className="col-span-3 glass-card p-12 text-center text-slate-500">لا توجد مناطق</div>
          )}
        </div>
      )}

      {/* Modal */}
      {showModal && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-2 sm:p-4 bg-black/80 backdrop-blur-sm overflow-hidden">
          <div className="glass-card w-full max-w-2xl max-h-[95vh] flex flex-col p-4 sm:p-6 animate-fade-in">
            <h2 className="text-lg font-bold text-white mb-4 flex-shrink-0">إنشاء منطقة جديدة</h2>
            <div className="space-y-4 overflow-y-auto flex-1 pr-1 custom-scrollbar">
              <div className="grid grid-cols-2 gap-3">
                <div className="floating-group">
                  <input className="floating-input peer" placeholder=" " value={form.nameAr} onChange={(e) => setForm({ ...form, nameAr: e.target.value })} />
                  <label className="floating-label">الاسم (AR) *</label>
                </div>
                <div className="floating-group">
                  <input className="floating-input peer" dir="ltr" placeholder=" " value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                  <label className="floating-label">Name (EN)</label>
                </div>
              </div>
              <div className="floating-group">
                <select className="floating-input peer" value={form.projectId} onChange={(e) => setForm({ ...form, projectId: e.target.value })}>
                  <option value="">اختر مشروعاً</option>
                  {projects.map((p) => <option key={p.id} value={p.id}>{p.nameAr}</option>)}
                </select>
                <label className="floating-label" style={{ top: "0.5rem", fontSize: "0.65rem", color: "rgba(212, 175, 55, 0.8)", transform: "translateY(0)" }}>المشروع *</label>
              </div>
              <div>
                <label className="text-xs text-slate-400 mb-2 block">المهندسون المعيّنون</label>
                <div className="space-y-1.5 max-h-40 overflow-y-auto">
                  {engineers.map((eng) => (
                    <label key={eng.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-white/5 cursor-pointer">
                      <input type="checkbox" checked={form.engineerIds.includes(eng.id)} onChange={() => toggleEngineer(eng.id)} className="rounded" />
                      <span className="text-sm text-slate-300">{eng.nameAr || eng.name}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex gap-3 mt-4 pt-4 border-t border-white/10 flex-shrink-0">
              <button className="btn btn-primary flex-1 py-3" onClick={handleCreate} disabled={saving}>{saving ? "جاري الإنشاء..." : "إنشاء"}</button>
              <button className="btn btn-secondary flex-1 py-3" onClick={() => setShowModal(false)}>إلغاء</button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
