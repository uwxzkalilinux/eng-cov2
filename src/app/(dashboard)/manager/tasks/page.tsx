"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import Link from "next/link";

type Task = {
  id: string;
  title: string;
  titleAr: string;
  status: string;
  priority: string;
  startDate: string;
  endDate: string;
  zone: { id: string; name: string; nameAr: string; projectId: string };
  engineer: { id: string; name: string; nameAr: string };
  _count: { attachments: number; comments: number };
  customFields: any[];
};

const STATUS_LABELS: Record<string, string> = { PENDING: "انتظار", IN_PROGRESS: "جاري", COMPLETED: "مكتمل", OVERDUE: "متأخر", CANCELLED: "ملغى" };
const STATUS_BADGE: Record<string, string> = { PENDING: "badge-pending", IN_PROGRESS: "badge-in-progress", COMPLETED: "badge-completed", OVERDUE: "badge-overdue", CANCELLED: "bg-slate-500/20 text-slate-400 border-slate-500/30" };
const PRIORITY_BADGE: Record<string, string> = { LOW: "badge-low", MEDIUM: "badge-medium", HIGH: "badge-high", CRITICAL: "badge-critical" };
const PRIORITY_LABELS: Record<string, string> = { LOW: "منخفضة", MEDIUM: "متوسطة", HIGH: "عالية", CRITICAL: "حرجة" };

export default function ManagerTasksPage() {
  const router = useRouter();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState("");
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [zones, setZones] = useState<any[]>([]);
  const [engineers, setEngineers] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);
  const [selectedTasks, setSelectedTasks] = useState<string[]>([]);
  const [deleting, setDeleting] = useState(false);

  const [form, setForm] = useState({
    titleAr: "", title: "", descriptionAr: "", description: "",
    zoneId: "", engineerId: "", startDate: "", endDate: "",
    priority: "MEDIUM", customFields: [] as any[],
  });

  useEffect(() => {
    fetchTasks();
    fetchZones();
    fetchEngineers();
  }, []);

  async function fetchTasks() {
    const res = await fetch("/api/tasks");
    if (res.ok) setTasks(await res.json());
    setLoading(false);
  }

  async function fetchZones() {
    const res = await fetch("/api/zones");
    if (res.ok) setZones(await res.json());
  }

  async function fetchEngineers() {
    const res = await fetch("/api/users");
    if (res.ok) {
      const users = await res.json();
      setEngineers(users.filter((u: any) => u.role === "ENGINEER"));
    }
  }

  function addCustomField() {
    setForm((f) => ({
      ...f,
      customFields: [...f.customFields, { label: "", labelAr: "", fieldType: "TEXT", isRequired: true, sortOrder: f.customFields.length }],
    }));
  }

  function updateField(idx: number, key: string, value: any) {
    setForm((f) => {
      const fields = [...f.customFields];
      fields[idx] = { ...fields[idx], [key]: value };
      return { ...f, customFields: fields };
    });
  }

  function removeField(idx: number) {
    setForm((f) => ({ ...f, customFields: f.customFields.filter((_, i) => i !== idx) }));
  }

  async function handleCreate() {
    if (!form.titleAr.trim() || !form.zoneId || !form.engineerId || !form.startDate || !form.endDate) {
      alert("يرجى تعبئة جميع الحقول الإجبارية المشار إليها بعلامة (*)");
      return;
    }
    
    setSaving(true);
    const res = await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setSaving(false);
    if (res.ok) { 
      setShowModal(false); 
      setForm({
        titleAr: "", title: "", descriptionAr: "", description: "",
        zoneId: "", engineerId: "", startDate: "", endDate: "",
        priority: "MEDIUM", customFields: [],
      });
      alert("تم إنشاء الفقرة بنجاح ✅");
      fetchTasks(); 
    } else {
      const data = await res.json();
      alert("حدث خطأ أثناء الإنشاء. يرجى التأكد من ملء جميع الحقول المطلوبة.\n" + (data.error || ""));
    }
  }

  async function deleteSelected() {
    if (!confirm(`هل أنت متأكد من حذف ${selectedTasks.length} فقرات نهائياً؟`)) return;
    setDeleting(true);
    // Delete in bulk or loop
    await Promise.all(selectedTasks.map(id => fetch(`/api/tasks/${id}`, { method: "DELETE" })));
    setDeleting(false);
    setSelectedTasks([]);
    fetchTasks();
  }

  const filtered = tasks.filter((t) => {
    const matchSearch = t.titleAr.includes(search) || t.title.toLowerCase().includes(search.toLowerCase()) || t.engineer.nameAr.includes(search);
    const matchStatus = filterStatus ? t.status === filterStatus : true;
    return matchSearch && matchStatus;
  });

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">الفقرات</h1>
          <p className="text-slate-400 text-sm mt-0.5">{tasks.length} فقرة إجمالاً</p>
        </div>
        <div className="flex gap-3">
          {selectedTasks.length > 0 && (
            <button onClick={deleteSelected} disabled={deleting} className="btn bg-red-500/10 hover:bg-red-500/20 text-red-400">
              {deleting ? "جاري الحذف..." : `حذف المحدد (${selectedTasks.length}) 🗑️`}
            </button>
          )}
          <button id="create-task-btn" onClick={() => setShowModal(true)} className="btn btn-primary">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
            إنشاء فقرة
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="glass-card p-4 mb-4 flex flex-wrap gap-3">
        <div className="flex-1 min-w-48 relative">
          <svg className="w-4 h-4 absolute right-3 top-3 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
          <input className="input pr-9" placeholder="بحث بالعنوان أو المهندس..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className="input w-40" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
          <option value="">كل الحالات</option>
          <option value="PENDING">انتظار</option>
          <option value="IN_PROGRESS">جاري</option>
          <option value="COMPLETED">مكتمل</option>
          <option value="OVERDUE">متأخر</option>
          <option value="CANCELLED">ملغى</option>
        </select>
      </div>

      {/* Tasks Grid */}
      {loading ? (
        <div className="text-center text-slate-500 py-12">جاري التحميل...</div>
      ) : (
        <div className="grid gap-3">
          {filtered.map((task) => {
            const isOverdue = new Date(task.endDate) < new Date() && task.status !== "COMPLETED";
            const daysLeft = Math.ceil((new Date(task.endDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
            return (
              <div key={task.id} className="relative group">
                <div className="absolute right-4 top-1/2 -translate-y-1/2 z-10 flex items-center pr-2">
                  <input 
                    type="checkbox" 
                    className="w-4 h-4 rounded cursor-pointer" 
                    checked={selectedTasks.includes(task.id)}
                    onChange={(e) => {
                      if (e.target.checked) setSelectedTasks([...selectedTasks, task.id]);
                      else setSelectedTasks(selectedTasks.filter(id => id !== task.id));
                    }}
                  />
                </div>
                <Link href={`/manager/tasks/${task.id}`}
                  className="glass-card glass-card-hover p-4 pr-12 flex items-center gap-4 cursor-pointer group w-full">
                  {/* Priority dot */}
                  <div className={`w-1 h-12 rounded-full flex-shrink-0 ${task.priority === "CRITICAL" ? "bg-red-500" : task.priority === "HIGH" ? "bg-orange-500" : task.priority === "MEDIUM" ? "bg-amber-400" : "bg-slate-600"}`} />

                  <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`badge ${STATUS_BADGE[task.status]}`}>{STATUS_LABELS[task.status]}</span>
                    <span className={`badge ${PRIORITY_BADGE[task.priority]}`}>{PRIORITY_LABELS[task.priority]}</span>
                  </div>
                  <h3 className="font-semibold text-white group-hover:text-amber-400 transition-colors">{task.titleAr}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">{task.zone.nameAr} • {task.engineer.nameAr}</p>
                </div>

                <div className="text-left flex-shrink-0">
                  <div className={`text-sm font-medium ${isOverdue ? "text-red-400" : daysLeft <= 3 ? "text-amber-400" : "text-slate-400"}`}>
                    {isOverdue ? `متأخر ${Math.abs(daysLeft)} يوم` : daysLeft === 0 ? "اليوم" : `${daysLeft} يوم`}
                  </div>
                  <div className="flex items-center gap-3 mt-1 text-xs text-slate-600">
                    <span>💬 {task._count.comments}</span>
                    <span>📎 {task._count.attachments}</span>
                  </div>
                </div>

                <svg className="w-4 h-4 text-slate-600 group-hover:text-amber-400 transition-colors flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
              </Link>
            </div>
            );
          })}
          {filtered.length === 0 && (
            <div className="glass-card p-12 text-center text-slate-500">لا توجد فقرات</div>
          )}
        </div>
      )}

      {/* Create Task Modal */}
      {showModal && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-2 sm:p-4 bg-black/80 backdrop-blur-sm overflow-hidden">
          <div className="glass-card w-full max-w-4xl max-h-[95vh] flex flex-col p-4 sm:p-6 animate-fade-in">
            <h2 className="text-lg font-bold text-white mb-4 flex-shrink-0">إنشاء فقرة جديدة</h2>
            <div className="space-y-4 overflow-y-auto flex-1 pr-1 custom-scrollbar">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="floating-group">
                  <input className="floating-input peer" placeholder=" " value={form.titleAr} onChange={(e) => setForm({ ...form, titleAr: e.target.value })} />
                  <label className="floating-label">عنوان الفقرة (AR) *</label>
                </div>
                <div className="floating-group">
                  <input className="floating-input peer" dir="ltr" placeholder=" " value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
                  <label className="floating-label">Task Title (EN)</label>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="floating-group">
                  <select className="floating-input peer" value={form.zoneId} onChange={(e) => setForm({ ...form, zoneId: e.target.value })}>
                    <option value="">اختر منطقة</option>
                    {zones.map((z) => <option key={z.id} value={z.id}>{z.nameAr}</option>)}
                  </select>
                  <label className="floating-label" style={{ top: "0.5rem", fontSize: "0.65rem", color: "rgba(212, 175, 55, 0.8)", transform: "translateY(0)" }}>المنطقة *</label>
                </div>
                <div className="floating-group">
                  <select className="floating-input peer" value={form.engineerId} onChange={(e) => setForm({ ...form, engineerId: e.target.value })}>
                    <option value="">اختر مهندس</option>
                    {engineers.map((e) => <option key={e.id} value={e.id}>{e.nameAr || e.name}</option>)}
                  </select>
                  <label className="floating-label" style={{ top: "0.5rem", fontSize: "0.65rem", color: "rgba(212, 175, 55, 0.8)", transform: "translateY(0)" }}>المهندس المسؤول *</label>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="floating-group">
                  <input type="date" className="floating-input peer" dir="ltr" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
                  <label className="floating-label" style={{ top: "0.5rem", fontSize: "0.65rem", color: "rgba(212, 175, 55, 0.8)", transform: "translateY(0)" }}>تاريخ البداية *</label>
                </div>
                <div className="floating-group">
                  <input type="date" className="floating-input peer" dir="ltr" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} />
                  <label className="floating-label" style={{ top: "0.5rem", fontSize: "0.65rem", color: "rgba(212, 175, 55, 0.8)", transform: "translateY(0)" }}>تاريخ الانتهاء *</label>
                </div>
                <div className="floating-group">
                  <select className="floating-input peer" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                    <option value="LOW">منخفضة</option>
                    <option value="MEDIUM">متوسطة</option>
                    <option value="HIGH">عالية</option>
                    <option value="CRITICAL">حرجة</option>
                  </select>
                  <label className="floating-label" style={{ top: "0.5rem", fontSize: "0.65rem", color: "rgba(212, 175, 55, 0.8)", transform: "translateY(0)" }}>الأولوية *</label>
                </div>
              </div>

              {/* Custom Fields Builder */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-medium text-slate-300">الحقول المخصصة</label>
                  <button onClick={addCustomField} className="btn btn-secondary text-xs py-1 px-3">
                    + إضافة حقل
                  </button>
                </div>
                {form.customFields.map((field, idx) => (
                  <div key={idx} className="p-3 rounded-xl bg-white/3 border border-white/5 mb-2">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-2">
                      <input className="input text-xs" placeholder="اسم الحقل (AR)" value={field.labelAr} onChange={(e) => updateField(idx, "labelAr", e.target.value)} />
                      <input className="input text-xs" dir="ltr" placeholder="Field Name (EN)" value={field.label} onChange={(e) => updateField(idx, "label", e.target.value)} />
                      <select className="input text-xs" value={field.fieldType} onChange={(e) => updateField(idx, "fieldType", e.target.value)}>
                        <option value="TEXT">نص</option>
                        <option value="NUMBER">رقم</option>
                        <option value="DATE">تاريخ</option>
                        <option value="CHECKBOX">صح/خطأ</option>
                        <option value="TEXTAREA">نص طويل</option>
                        <option value="SELECT">قائمة اختيار</option>
                      </select>
                    </div>
                    <div className="flex items-center justify-between">
                      <label className="flex items-center gap-2 text-xs text-slate-400">
                        <input type="checkbox" checked={field.isRequired} onChange={(e) => updateField(idx, "isRequired", e.target.checked)} className="rounded" />
                        مطلوب
                      </label>
                      <button onClick={() => removeField(idx)} className="text-xs text-red-400 hover:text-red-300">حذف</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex gap-3 mt-4 pt-4 border-t border-white/10 flex-shrink-0">
              <button className="btn btn-primary flex-1 py-3" onClick={handleCreate} disabled={saving}>
                {saving ? "جاري الإنشاء..." : "إنشاء الفقرة"}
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
