"use client";

import { useState } from "react";
import { useLanguage } from "@/lib/i18n";

export interface StaffMember {
  id: string;
  name: string;
  active: boolean;
  created_at: string;
  last_seen_at: string | null;
}

interface StaffManagerClientProps {
  shopName: string;
  shopSlug: string;
  siteUrl: string;
  initialStaff: StaffMember[];
}

const copy = {
  en: {
    infoTitle: "How staff login works",
    infoDesc:
      "Give each cashier their own name and PIN so you can pause or remove an employee anytime without changing the PIN for everyone else, and see when each staff member last signed in.",
    shopCodeLabel: "Shop code (for /login → Staff)",
    staffLinkLabel: "Direct staff link (recommended — PIN only)",
    copy: "Copy",
    copied: "Copied ✓",
    open: "Open",
    addTitle: "Add staff member",
    nameLabel: "Employee name",
    namePlaceholder: "e.g. Ahmed",
    pinLabel: "PIN (4–12 digits)",
    pinPlaceholder: "e.g. 4821",
    addBtn: "Add employee",
    adding: "Adding...",
    listTitle: (shop: string) => `${shop} staff`,
    empty:
      "No individual staff members added yet. Add your first cashier above — until then, your backup shop PIN from Settings still works.",
    active: "Active",
    paused: "Paused",
    lastSeen: "Last sign-in",
    never: "Never signed in",
    pause: "Pause",
    activate: "Activate",
    resetPin: "Change PIN",
    newPinPlaceholder: "New PIN (4–12 digits)",
    save: "Save",
    cancel: "Cancel",
    remove: "Delete",
    confirmRemove: (name: string) => `Remove ${name}? They will no longer be able to sign in.`,
    errName: "Enter a name (at least 2 characters)",
    errPin: "PIN must be 4 to 12 digits",
    errGeneric: "Something went wrong, please try again",
    addedMsg: "Staff member added",
    updatedMsg: "Updated successfully",
    removedMsg: "Staff member removed",
    backupNote:
      "Note: You also have a backup shop PIN inside Settings that can still be used alongside individual staff PINs.",
  },
  ar: {
    infoTitle: "إزاي الموظف بيدخل؟",
    infoDesc:
      "اعمل لكل كاشير اسم وكود (PIN) خاص بيه عشان تقدر توقف أو تحذف أي موظف لو مشي من غير ما تغيّر الكود لباقي الموظفين، وتتابع آخر وقت دخل فيه كل موظف.",
    shopCodeLabel: "كود المحل (عشان صفحة الدخول ← الموظف)",
    staffLinkLabel: "لينك الموظف المباشر (الأسهل — بيدخل بالـ PIN بس)",
    copy: "نسخ",
    copied: "تم النسخ ✓",
    open: "فتح",
    addTitle: "إضافة موظف جديد",
    nameLabel: "اسم الموظف",
    namePlaceholder: "مثال: أحمد",
    pinLabel: "كود الموظف (4 إلى 12 رقم)",
    pinPlaceholder: "مثال: 4821",
    addBtn: "إضافة الموظف",
    adding: "جاري الإضافة...",
    listTitle: (shop: string) => `موظفو ${shop}`,
    empty:
      "لسه ما ضفتش موظفين. ضيف أول موظف من الفورم فوق — ولحد ما تضيفهم، كود المحل الاحتياطي في الإعدادات لسه شغال.",
    active: "نشط",
    paused: "موقوف",
    lastSeen: "آخر دخول",
    never: "لسه ما دخلش",
    pause: "إيقاف",
    activate: "تفعيل",
    resetPin: "تغيير الكود",
    newPinPlaceholder: "كود جديد (4-12 رقم)",
    save: "حفظ",
    cancel: "إلغاء",
    remove: "حذف",
    confirmRemove: (name: string) => `متأكد إنك عايز تحذف ${name}؟ مش هيقدر يدخل تاني.`,
    errName: "اكتب اسم الموظف (حرفين على الأقل)",
    errPin: "الكود لازم يكون من 4 إلى 12 رقم",
    errGeneric: "حصلت مشكلة، جرّب تاني",
    addedMsg: "تمت إضافة الموظف",
    updatedMsg: "تم التحديث",
    removedMsg: "تم حذف الموظف",
    backupNote:
      "ملحوظة: كود الموظف الاحتياطي اللي في صفحة الإعدادات لسه شغال بجانب أكواد الموظفين دي.",
  },
} as const;

export function StaffManagerClient({
  shopName,
  shopSlug,
  siteUrl,
  initialStaff,
}: StaffManagerClientProps) {
  const { lang } = useLanguage();
  const t = copy[lang];

  const [staff, setStaff] = useState<StaffMember[]>(initialStaff);
  const [name, setName] = useState("");
  const [pin, setPin] = useState("");
  const [adding, setAdding] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const [editingPinId, setEditingPinId] = useState<string | null>(null);
  const [newPin, setNewPin] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rowError, setRowError] = useState<string | null>(null);

  const cleanBase = siteUrl.replace(/\/+$/, "");
  const directStaffUrl = `${cleanBase}/s/${shopSlug}`;

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  }

  async function copyText(text: string, kind: "code" | "link") {
    try {
      await navigator.clipboard.writeText(text);
      if (kind === "code") {
        setCopiedCode(true);
        setTimeout(() => setCopiedCode(false), 1800);
      } else {
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 1800);
      }
    } catch {
      // ignore clipboard errors
    }
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    const trimmedName = name.trim();
    const cleanPin = pin.trim().replace(/\s+/g, "");
    if (trimmedName.length < 2) {
      setFormError(t.errName);
      return;
    }
    if (!/^\d{4,12}$/.test(cleanPin)) {
      setFormError(t.errPin);
      return;
    }

    setAdding(true);
    try {
      const res = await fetch("/api/owner/staff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmedName, pin: cleanPin }),
      });
      const data = (await res.json()) as { staff?: StaffMember; error?: string };
      if (!res.ok || !data.staff) {
        setFormError(data.error || t.errGeneric);
        return;
      }
      setStaff((prev) => [data.staff!, ...prev]);
      setName("");
      setPin("");
      showToast(t.addedMsg);
    } catch {
      setFormError(t.errGeneric);
    } finally {
      setAdding(false);
    }
  }

  async function handleToggleActive(member: StaffMember) {
    setRowError(null);
    setBusyId(member.id);
    try {
      const res = await fetch("/api/owner/staff", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: member.id, active: !member.active }),
      });
      const data = (await res.json()) as { staff?: StaffMember; error?: string };
      if (!res.ok || !data.staff) {
        setRowError(data.error || t.errGeneric);
        return;
      }
      setStaff((prev) => prev.map((s) => (s.id === member.id ? data.staff! : s)));
      showToast(t.updatedMsg);
    } catch {
      setRowError(t.errGeneric);
    } finally {
      setBusyId(null);
    }
  }

  async function handleSavePin(memberId: string) {
    setRowError(null);
    const cleanPin = newPin.trim().replace(/\s+/g, "");
    if (!/^\d{4,12}$/.test(cleanPin)) {
      setRowError(t.errPin);
      return;
    }
    setBusyId(memberId);
    try {
      const res = await fetch("/api/owner/staff", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: memberId, pin: cleanPin }),
      });
      const data = (await res.json()) as { staff?: StaffMember; error?: string };
      if (!res.ok || !data.staff) {
        setRowError(data.error || t.errGeneric);
        return;
      }
      setStaff((prev) => prev.map((s) => (s.id === memberId ? data.staff! : s)));
      setEditingPinId(null);
      setNewPin("");
      showToast(t.updatedMsg);
    } catch {
      setRowError(t.errGeneric);
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(member: StaffMember) {
    if (!window.confirm(t.confirmRemove(member.name))) return;
    setRowError(null);
    setBusyId(member.id);
    try {
      const res = await fetch(
        `/api/owner/staff?id=${encodeURIComponent(member.id)}`,
        { method: "DELETE" }
      );
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        setRowError(data.error || t.errGeneric);
        return;
      }
      setStaff((prev) => prev.filter((s) => s.id !== member.id));
      showToast(t.removedMsg);
    } catch {
      setRowError(t.errGeneric);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      {toast && (
        <div className="rounded-[12px] bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-[14px] font-medium text-emerald-800">
          {toast}
        </div>
      )}

      {/* Shop code & direct staff link */}
      <section className="bg-white rounded-[22px] p-5 border border-[#EAE4DC] space-y-4">
        <div className="space-y-1">
          <h2 className="font-display text-[17px] font-bold text-[#1C1917]">
            {t.infoTitle}
          </h2>
          <p className="text-[14px] text-[#57534E] leading-relaxed">
            {t.infoDesc}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <div className="p-3.5 rounded-[14px] bg-[#FBF8F4] border border-[#EAE4DC] space-y-1.5">
            <p className="text-[12px] font-medium text-[#57534E]">
              {t.shopCodeLabel}
            </p>
            <div className="flex items-center justify-between gap-2">
              <code
                className="text-[15px] font-bold text-[#1C1917] font-mono select-all"
                dir="ltr"
              >
                {shopSlug}
              </code>
              <button
                type="button"
                onClick={() => void copyText(shopSlug, "code")}
                className="h-8 px-3 rounded-[9px] bg-white border border-[#EAE4DC] text-[12px] font-semibold text-[#1C1917] hover:border-[#A8532A]/40 cursor-pointer shrink-0"
              >
                {copiedCode ? t.copied : t.copy}
              </button>
            </div>
          </div>

          <div className="p-3.5 rounded-[14px] bg-[#FBF8F4] border border-[#EAE4DC] space-y-1.5">
            <p className="text-[12px] font-medium text-[#57534E]">
              {t.staffLinkLabel}
            </p>
            <div className="flex items-center justify-between gap-2">
              <code
                className="text-[12px] font-medium text-[#1C1917] font-mono truncate"
                dir="ltr"
              >
                {directStaffUrl}
              </code>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => void copyText(directStaffUrl, "link")}
                  className="h-8 px-2.5 rounded-[9px] bg-white border border-[#EAE4DC] text-[12px] font-semibold text-[#1C1917] hover:border-[#A8532A]/40 cursor-pointer"
                >
                  {copiedLink ? t.copied : t.copy}
                </button>
                <a
                  href={`/s/${shopSlug}`}
                  className="h-8 px-2.5 rounded-[9px] bg-[#A8532A] text-white text-[12px] font-semibold inline-flex items-center hover:bg-[#934621]"
                >
                  {t.open}
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Add staff form */}
      <form
        onSubmit={handleAdd}
        noValidate
        className="bg-white rounded-[22px] p-5 border border-[#EAE4DC] space-y-4"
      >
        <h2 className="font-display text-[17px] font-bold text-[#1C1917]">
          {t.addTitle}
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="staff-name"
              className="block text-[13px] font-medium text-[#1C1917] mb-1.5"
            >
              {t.nameLabel}
            </label>
            <input
              id="staff-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t.namePlaceholder}
              className="w-full h-[46px] px-4 rounded-[12px] border border-[#EAE4DC] bg-[#FBF8F4] text-[15px]"
            />
          </div>

          <div>
            <label
              htmlFor="staff-new-pin"
              className="block text-[13px] font-medium text-[#1C1917] mb-1.5"
            >
              {t.pinLabel}
            </label>
            <input
              id="staff-new-pin"
              type="tel"
              inputMode="numeric"
              dir="ltr"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder={t.pinPlaceholder}
              className="w-full h-[46px] px-4 rounded-[12px] border border-[#EAE4DC] bg-[#FBF8F4] text-[15px] tabular-nums"
            />
          </div>
        </div>

        {formError && (
          <p className="text-[13px] text-[#C0362C] font-medium" role="alert">
            {formError}
          </p>
        )}

        <button
          type="submit"
          disabled={adding}
          className="h-[46px] px-6 rounded-[12px] bg-[#A8532A] hover:bg-[#934621] text-white text-[14px] font-semibold transition-colors disabled:opacity-60 cursor-pointer"
        >
          {adding ? t.adding : t.addBtn}
        </button>
      </form>

      {/* Staff list */}
      <section className="bg-white rounded-[22px] p-5 border border-[#EAE4DC] space-y-3">
        <h2 className="font-display text-[17px] font-bold text-[#1C1917]">
          {t.listTitle(shopName)}
        </h2>

        {rowError && (
          <p className="text-[13px] text-[#C0362C] font-medium" role="alert">
            {rowError}
          </p>
        )}

        {staff.length === 0 ? (
          <p className="text-[14px] text-[#57534E] leading-relaxed">{t.empty}</p>
        ) : (
          <div className="divide-y divide-[#EAE4DC]">
            {staff.map((s) => {
              const isBusy = busyId === s.id;
              const isEditing = editingPinId === s.id;
              return (
                <div key={s.id} className="py-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-[15px] text-[#1C1917]">
                          {s.name}
                        </span>
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                            s.active
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-red-50 text-red-700"
                          }`}
                        >
                          {s.active ? t.active : t.paused}
                        </span>
                      </div>
                      <p className="text-[12px] text-[#57534E] mt-0.5">
                        {t.lastSeen}:{" "}
                        {s.last_seen_at
                          ? new Date(s.last_seen_at).toLocaleString(
                              lang === "ar" ? "ar-EG" : "en-GB",
                              { dateStyle: "short", timeStyle: "short" }
                            )
                          : t.never}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          setEditingPinId(isEditing ? null : s.id);
                          setNewPin("");
                          setRowError(null);
                        }}
                        className="h-8 px-3 rounded-[9px] border border-[#EAE4DC] bg-[#FBF8F4] text-[12px] font-medium text-[#1C1917] cursor-pointer disabled:opacity-50"
                      >
                        {t.resetPin}
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleToggleActive(s)}
                        className="h-8 px-3 rounded-[9px] border border-[#EAE4DC] bg-[#FBF8F4] text-[12px] font-medium text-[#1C1917] cursor-pointer disabled:opacity-50"
                      >
                        {s.active ? t.pause : t.activate}
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleDelete(s)}
                        className="h-8 px-3 rounded-[9px] border border-[#C0362C]/30 bg-white text-[12px] font-medium text-[#C0362C] cursor-pointer disabled:opacity-50"
                      >
                        {t.remove}
                      </button>
                    </div>
                  </div>

                  {isEditing && (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <input
                        type="tel"
                        inputMode="numeric"
                        dir="ltr"
                        value={newPin}
                        onChange={(e) => setNewPin(e.target.value)}
                        placeholder={t.newPinPlaceholder}
                        className="h-9 px-3 rounded-[10px] border border-[#EAE4DC] bg-[#FBF8F4] text-[13px] tabular-nums w-44"
                      />
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleSavePin(s.id)}
                        className="h-9 px-3.5 rounded-[10px] bg-[#A8532A] text-white text-[12px] font-semibold cursor-pointer disabled:opacity-50"
                      >
                        {t.save}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingPinId(null);
                          setNewPin("");
                        }}
                        className="h-9 px-3 rounded-[10px] border border-[#EAE4DC] text-[12px] font-medium text-[#57534E] cursor-pointer"
                      >
                        {t.cancel}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        <p className="text-[12px] text-[#57534E] pt-2 border-t border-[#EAE4DC]">
          {t.backupNote}
        </p>
      </section>
    </div>
  );
}
