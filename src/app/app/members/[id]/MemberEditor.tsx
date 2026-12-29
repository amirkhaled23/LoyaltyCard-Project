"use client";

import { useRef, useState } from "react";
import { revealField } from "@/lib/reveal";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/lib/i18n";

const copy = {
  en: {
    section: "Edit customer",
    name: "Name",
    phone: "Phone",
    save: "Save changes",
    saving: "Saving...",
    saved: "Saved",
    deleteBtn: "Delete customer",
    deleteTitle: "Delete this customer?",
    deleteDesc: (name: string) =>
      `This removes ${name}, their stamps and their visit history for good. Type the customer's name to confirm.`,
    deleteConfirm: "Type the name to confirm",
    deleteCancel: "Cancel",
    deleteDo: "Delete permanently",
    deleting: "Deleting...",
    mismatch: "The name does not match",
    errName: "Write the member's name",
    errPhone: "Enter a valid phone number",
    genericError: "Something went wrong, please try again",
  },
  ar: {
    section: "تعديل بيانات الزبون",
    name: "الاسم",
    phone: "رقم الموبايل",
    save: "حفظ التعديلات",
    saving: "جاري الحفظ...",
    saved: "تم الحفظ",
    deleteBtn: "حذف الزبون",
    deleteTitle: "تحذف الزبون ده؟",
    deleteDesc: (name: string) =>
      `هيتشال ${name} وكل أختامه وسجل زياراته نهائيًا. اكتب اسم الزبون للتأكيد.`,
    deleteConfirm: "اكتب الاسم للتأكيد",
    deleteCancel: "إلغاء",
    deleteDo: "حذف نهائي",
    deleting: "جاري الحذف...",
    mismatch: "الاسم مش مطابق",
    errName: "اكتب اسم الزبون",
    errPhone: "اكتب رقم موبايل صحيح",
    genericError: "حصلت مشكلة، جرّب تاني",
  },
} as const;

export function MemberEditor({
  memberId,
  memberName,
  memberPhone,
  shopName,
}: {
  memberId: string;
  memberName: string;
  memberPhone: string;
  shopName: string;
}) {
  const { lang } = useLanguage();
  const t = copy[lang];
  const router = useRouter();

  const [name, setName] = useState(memberName);
  const [phone, setPhone] = useState(memberPhone);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(
    null
  );
  // Both fields are above the save button; a failed save goes back to the one
  // that stopped it.
  const nameRef = useRef<HTMLInputElement | null>(null);
  const phoneRef = useRef<HTMLInputElement | null>(null);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteText, setDeleteText] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;

    if (!name.trim()) {
      setMessage({ ok: false, text: t.errName });
      revealField(nameRef.current);
      return;
    }
    if (phone.replace(/\D/g, "").length < 8) {
      setMessage({ ok: false, text: t.errPhone });
      revealField(phoneRef.current);
      return;
    }

    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch("/api/owner/members", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: memberId, name: name.trim(), phone: phone.trim() }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setMessage({ ok: false, text: data.error || t.genericError });
        return;
      }
      setMessage({ ok: true, text: t.saved });
      router.refresh();
    } catch {
      setMessage({ ok: false, text: t.genericError });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (deleting) return;
    if (deleteText.trim() !== memberName.trim()) {
      setDeleteError(t.mismatch);
      return;
    }
    setDeleting(true);
    setDeleteError(null);
    try {
      const res = await fetch("/api/owner/members", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: memberId }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setDeleteError(data.error || t.genericError);
        setDeleting(false);
        return;
      }
      router.push("/app/members");
      router.refresh();
    } catch {
      setDeleteError(t.genericError);
      setDeleting(false);
    }
  }

  return (
    <section className="bg-white rounded-[22px] p-6 border border-[#EAE4DC] space-y-4">
      <h2 className="font-display text-[17px] font-bold text-[#1C1917]">
        {t.section}
      </h2>

      <form onSubmit={handleSave} className="space-y-3">
        <div>
          <label
            htmlFor="member-name"
            className="block text-[13px] font-medium text-[#1C1917] mb-1.5"
          >
            {t.name}
          </label>
          <input
            ref={nameRef}
            id="member-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full h-[48px] px-4 rounded-[14px] border border-[#EAE4DC] bg-[#FBF8F4] text-[16px] focus:outline-2 focus:outline-[#A8532A]"
          />
        </div>

        <div>
          <label
            htmlFor="member-phone"
            className="block text-[13px] font-medium text-[#1C1917] mb-1.5"
          >
            {t.phone}
          </label>
          <input
            ref={phoneRef}
            id="member-phone"
            type="tel"
            inputMode="numeric"
            dir="ltr"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full h-[48px] px-4 rounded-[14px] border border-[#EAE4DC] bg-[#FBF8F4] text-[16px] tabular-nums focus:outline-2 focus:outline-[#A8532A]"
          />
        </div>

        {message && (
          <p
            role="status"
            className={`text-[13px] font-medium ${
              message.ok ? "text-emerald-700" : "text-[#C0362C]"
            }`}
          >
            {message.text}
          </p>
        )}

        <button
          type="submit"
          disabled={saving}
          className="w-full h-[48px] rounded-[14px] bg-[#A8532A] text-white text-[15px] font-semibold disabled:opacity-60"
        >
          {saving ? t.saving : t.save}
        </button>
      </form>

      <div className="pt-3 border-t border-[#EAE4DC]">
        {!deleteOpen ? (
          <button
            type="button"
            onClick={() => {
              setDeleteOpen(true);
              setDeleteError(null);
            }}
            className="min-h-[44px] inline-flex items-center px-2 text-[14px] font-semibold text-[#C0362C] cursor-pointer"
          >
            {t.deleteBtn}
          </button>
        ) : (
          <div className="space-y-3">
            <div>
              <p className="text-[15px] font-bold text-[#C0362C]">
                {t.deleteTitle}
              </p>
              <p className="text-[13px] text-[#57534E] mt-1">
                {t.deleteDesc(memberName)}
              </p>
            </div>
            <input
              type="text"
              value={deleteText}
              onChange={(e) => setDeleteText(e.target.value)}
              placeholder={t.deleteConfirm}
              className="w-full h-[46px] px-4 rounded-[14px] border border-[#EAE4DC] bg-[#FBF8F4] text-[15px]"
            />
            {deleteError && (
              <p className="text-[13px] font-medium text-[#C0362C]" role="alert">
                {deleteError}
              </p>
            )}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setDeleteOpen(false);
                  setDeleteText("");
                  setDeleteError(null);
                }}
                className="flex-1 h-[46px] rounded-[14px] border border-[#EAE4DC] text-[15px] font-semibold text-[#1C1917]"
              >
                {t.deleteCancel}
              </button>
              <button
                type="button"
                onClick={() => void handleDelete()}
                disabled={deleting}
                className="flex-1 h-[46px] rounded-[14px] bg-[#C0362C] text-white text-[15px] font-semibold disabled:opacity-60"
              >
                {deleting ? t.deleting : t.deleteDo}
              </button>
            </div>
            <p className="text-[12px] text-[#57534E]">{shopName}</p>
          </div>
        )}
      </div>
    </section>
  );
}
