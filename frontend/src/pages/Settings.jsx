import { useEffect, useState } from "react";
import { CircleUserRound, LockKeyhole } from "lucide-react";
import { useOutletContext } from "react-router-dom";
import api from "../services/api";
import { Button, Card, ErrorMessage, Field, Loading, PageHeader } from "../components/ui";

export default function SettingsPage() {
  const { setUser } = useOutletContext();
  const [form, setForm] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  useEffect(() => { api.get("/auth/profile").then(({ data }) => setForm(data.user)).catch((reason) => setError(reason.response?.data?.error || "Couldn't load your profile.")); }, []);
  const save = async (event) => {
    event.preventDefault(); setError(""); setMessage("");
    try {
      const { data } = await api.put("/auth/profile", { name: form.name, monthly_income: Number(form.monthly_income) });
      setForm(data.user); setUser(data.user); localStorage.setItem("finwise-user", JSON.stringify(data.user)); setMessage("Your profile has been updated.");
    } catch (reason) { setError(reason.response?.data?.error || "Couldn't update your profile."); }
  };
  return <>
    <PageHeader eyebrow="Your account" title="A few details about you." description="Keep your profile and monthly income up to date for more relevant analysis." />
    {!form && !error ? <Loading /> : <Card className="max-w-2xl"><div className="mb-5 flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-blue-700"><CircleUserRound size={20} /></span><div><h2 className="font-bold text-ink">Profile settings</h2><p className="text-xs text-slate-400">Your data stays private to your account</p></div></div>
      {form && <form onSubmit={save} className="space-y-4"><Field label="Full name" value={form.name} onChange={(event) => setForm((value) => ({ ...value, name: event.target.value }))} required maxLength={100} /><Field label="Email" value={form.email} disabled /><Field label="Monthly income / allowance (₹)" type="number" min="0" step="0.01" value={form.monthly_income} onChange={(event) => setForm((value) => ({ ...value, monthly_income: event.target.value }))} required /><ErrorMessage>{error}</ErrorMessage>{message && <p role="status" className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{message}</p>}<Button type="submit">Save changes</Button></form>}
      <div className="mt-7 flex gap-3 border-t border-slate-100 pt-5"><LockKeyhole size={16} className="mt-0.5 shrink-0 text-mint" /><p className="text-xs leading-5 text-slate-400">Your financial information is associated with your account and protected by authentication. Use a unique password for your account.</p></div>
    </Card>}
  </>;
}
