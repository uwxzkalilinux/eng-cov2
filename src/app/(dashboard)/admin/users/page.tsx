"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useSession } from "next-auth/react";

type User = {
  id: string;
  name: string;
  nameAr: string | null;
  email: string;
  role: "SUPER_ADMIN" | "PROJECT_MANAGER" | "ENGINEER";
  isActive: boolean;
  phone: string | null;
  createdAt: string;
  _count: { assignedTasks: number };
};

const ROLE_LABELS = {
  SUPER_ADMIN: "المدير العام",
  PROJECT_MANAGER: "مدير مشروع",
  ENGINEER: "مهندس",
};

const ROLE_COLORS = {
  SUPER_ADMIN: "badge-critical",
  PROJECT_MANAGER: "badge-medium",
  ENGINEER: "badge-in-progress",
};

export default function AdminUsersPage() {
  const { data: session } = useSession();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editUser, setEditUser] = useState<User | null>(null);
  const [search, setSearch] = useState("");
  const [filterRole, setFilterRole] = useState("");
  const [form, setForm] = useState({ name: "", nameAr: "", email: "", password: "", role: "ENGINEER", phone: "" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => { fetchUsers(); }, []);

  async function fetchUsers() {
    const res = await fetch("/api/users");
    if (res.ok) setUsers(await res.json());
    setLoading(false);
  }

  async function handleSave() {
    if (!form.nameAr.trim() || (!editUser && !form.email.trim())) {
      setError("يرجى تعبئة الحقول الإجبارية (*)");
      return;
    }

    setSaving(true);
    setError("");
    try {
      const url = editUser ? `/api/users/${editUser.id}` : "/api/users";
      const method = editUser ? "PUT" : "POST";
      const body = editUser
        ? { name: form.name || form.nameAr, nameAr: form.nameAr, role: form.role, phone: form.phone, ...(form.password ? { password: form.password } : {}) }
        : { ...form, name: form.name || form.nameAr };

      const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (!res.ok) { 
        const d = await res.json(); 
        let errorMsg = "حدث خطأ غير متوقع";
        if (typeof d.error === 'string') {
          errorMsg = d.error;
        } else if (d.error && d.error.fieldErrors) {
          errorMsg = Object.values(d.error.fieldErrors).flat().join(" - ");
        } else if (d.error) {
          errorMsg = JSON.stringify(d.error);
        }
        setError(errorMsg); 
        setSaving(false); 
        return; 
      }

      await fetchUsers();
      setShowModal(false);
      setEditUser(null);
      setForm({ name: "", nameAr: "", email: "", password: "", role: "ENGINEER", phone: "" });
    } finally { setSaving(false); }
  }

  async function toggleActive(user: User) {
    await fetch(`/api/users/${user.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ isActive: !user.isActive }) });
    await fetchUsers();
  }

  async function handleDelete(id: string) {
    if (!confirm("هل أنت متأكد من حذف هذا المستخدم؟")) return;
    await fetch(`/api/users/${id}`, { method: "DELETE" });
    await fetchUsers();
  }

  function openEdit(user: User) {
    setEditUser(user);
    setForm({ name: user.name, nameAr: user.nameAr || "", email: user.email, password: "", role: user.role, phone: user.phone || "" });
    setShowModal(true);
  }

  const filtered = users.filter((u) => {
    const matchSearch = u.name.toLowerCase().includes(search.toLowerCase()) || u.email.toLowerCase().includes(search.toLowerCase()) || (u.nameAr?.includes(search));
    const matchRole = filterRole ? u.role === filterRole : true;
    return matchSearch && matchRole;
  });

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">إدارة المستخدمين</h1>
          <p className="text-slate-400 text-sm mt-0.5">إجمالي {users.length} مستخدم مسجّل</p>
        </div>
        <button id="create-user-btn" onClick={() => { setEditUser(null); setForm({ name: "", nameAr: "", email: "", password: "", role: "ENGINEER", phone: "" }); setShowModal(true); }} className="btn btn-primary">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
          إضافة مستخدم
        </button>
      </div>

      {/* Filters */}
      <div className="glass-card p-4 mb-4 flex flex-wrap gap-3">
        <div className="flex-1 min-w-48 relative">
          <svg className="w-4 h-4 absolute right-3 top-3 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
          <input className="input pr-9" placeholder="بحث بالاسم أو البريد..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className="input w-44" value={filterRole} onChange={(e) => setFilterRole(e.target.value)}>
          <option value="">كل الأدوار</option>
          <option value="SUPER_ADMIN">المدير العام</option>
          <option value="PROJECT_MANAGER">مدير مشروع</option>
          <option value="ENGINEER">مهندس</option>
        </select>
      </div>

      {/* List */}
      <div className="space-y-4">
        {loading ? (
          <div className="p-12 text-center text-slate-500">جاري التحميل...</div>
        ) : (
          <div className="flex flex-col gap-4">
            {filtered.map((user) => (
              <div key={user.id} className="glass-card p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all hover:border-[#d4af37]/30">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-[#121212] border border-white/5 flex items-center justify-center text-lg font-bold text-[#d4af37] flex-shrink-0">
                    {user.name.charAt(0)}
                  </div>
                  <div>
                    <p className="text-lg font-bold text-white mb-0.5">{user.nameAr || user.name}</p>
                    <p className="text-sm text-slate-400" dir="ltr">{user.email}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <span className={`px-4 py-2 text-sm font-bold rounded-full bg-[#121212] ${ROLE_COLORS[user.role]}`}>
                    {ROLE_LABELS[user.role]}
                  </span>
                  <span className={`px-4 py-2 text-sm font-bold rounded-full ${user.isActive ? "bg-green-900/20 text-green-400" : "bg-slate-800 text-slate-400"}`}>
                    {user.isActive ? "نشط" : "موقوف"}
                  </span>
                  
                  <div className="flex items-center gap-2 mr-auto sm:mr-0 px-2 sm:px-4 sm:border-r border-white/5">
                    <button onClick={() => openEdit(user)} className="p-3 rounded-full bg-[#121212] hover:bg-[#d4af37]/20 text-slate-400 hover:text-[#d4af37] transition-all">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                    </button>
                    <button onClick={() => toggleActive(user)} className="p-3 rounded-full bg-[#121212] hover:bg-white/10 text-slate-400 transition-all">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={user.isActive ? "M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" : "M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"} /></svg>
                    </button>
                    {user.id !== session?.user.id && (
                      <button onClick={() => handleDelete(user.id)} className="p-3 rounded-full bg-[#121212] hover:bg-red-900/30 text-slate-400 hover:text-red-400 transition-all">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
            {filtered.length === 0 && (
              <div className="glass-card p-12 text-center text-slate-500 text-lg">لا يوجد مستخدمون مطابقون للبحث</div>
            )}
          </div>
        )}
      </div>

      {/* Modal */}
      {showModal && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-2 sm:p-4 bg-black/80 backdrop-blur-sm overflow-hidden">
          <div className="glass-card w-full max-w-2xl max-h-[95vh] flex flex-col p-4 sm:p-6 animate-fade-in">
            <h2 className="text-lg font-bold text-white mb-4 flex-shrink-0">{editUser ? "تعديل المستخدم" : "إضافة مستخدم جديد"}</h2>
            {error && <p className="text-red-400 text-sm mb-4 p-3 bg-red-500/10 rounded-xl flex-shrink-0">{error}</p>}
            <div className="space-y-4 overflow-y-auto flex-1 pr-1 custom-scrollbar">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="floating-group">
                  <input className="floating-input peer" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder=" " dir="ltr" />
                  <label className="floating-label">الاسم (EN)</label>
                </div>
                <div className="floating-group">
                  <input className="floating-input peer" value={form.nameAr} onChange={(e) => setForm({ ...form, nameAr: e.target.value })} placeholder=" " />
                  <label className="floating-label">الاسم (AR) *</label>
                </div>
              </div>
              {!editUser && (
                <div className="floating-group">
                  <input className="floating-input peer" type="email" dir="ltr" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder=" " />
                  <label className="floating-label">البريد الإلكتروني *</label>
                </div>
              )}
              <div className="floating-group">
                <input className="floating-input peer" type="password" dir="ltr" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder=" " />
                <label className="floating-label">{editUser ? "كلمة مرور جديدة (اتركها فارغة للإبقاء)" : "كلمة المرور"}</label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="floating-group">
                  <select className="floating-input peer" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                    <option value="ENGINEER">مهندس</option>
                    <option value="PROJECT_MANAGER">مدير مشروع</option>
                    <option value="SUPER_ADMIN">مدير عام</option>
                  </select>
                  <label className="floating-label" style={{ top: "0.5rem", fontSize: "0.65rem", color: "rgba(212, 175, 55, 0.8)", transform: "translateY(0)" }}>الدور</label>
                </div>
                <div className="floating-group">
                  <input className="floating-input peer" dir="ltr" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder=" " />
                  <label className="floating-label">رقم الهاتف</label>
                </div>
              </div>
            </div>
            <div className="flex gap-3 mt-4 pt-4 border-t border-white/10 flex-shrink-0">
              <button className="btn btn-primary flex-1 py-3" onClick={handleSave} disabled={saving}>
                {saving ? "جاري الحفظ..." : "حفظ"}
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
