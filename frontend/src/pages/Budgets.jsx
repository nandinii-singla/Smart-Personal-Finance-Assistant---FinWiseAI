import { useEffect, useState } from "react";
import { BarChart3, Pencil, Plus, Trash2 } from "lucide-react";
import api from "../services/api";
import { currency, currentMonth } from "../components/format";
import { Button, Card, EmptyState, ErrorMessage, Field, Loading, PageHeader, SelectField } from "../components/ui";

const categories = ["Food", "Transportation", "Shopping", "Education", "Entertainment", "Bills", "Healthcare", "Other"];
export default function Budgets() {
  const [data, setData] = useState(null);
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({ category: "Food", amount: "" });
  const [income, setIncome] = useState("");
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(true);
  const load = async () => {
    try {
      const [budgetResponse, profileResponse] = await Promise.all([api.get("/budgets"), api.get("/auth/profile")]);
      setData(budgetResponse.data); setProfile(profileResponse.data.user); setIncome(budgetResponse.data.monthly_income);
    } catch (reason) { setError(reason.response?.data?.error || "Couldn't load budget data."); }
    finally { setBusy(false); }
  };
  useEffect(() => { load(); }, []);
  const submitBudget = async (event) => {
    event.preventDefault(); setError("");
    try {
      if (editing) await api.put(`/budgets/${editing}`, { amount: Number(form.amount) });
      else await api.post("/budgets", { ...form, amount: Number(form.amount) });
      setEditing(null); setForm({ category: "Food", amount: "" }); await load();
    } catch (reason) { setError(reason.response?.data?.error || "Couldn't save this budget."); }
  };
  const saveIncome = async (event) => {
    event.preventDefault(); setError("");
    try { await api.put("/auth/profile", { monthly_income: Number(income) }); await load(); }
    catch (reason) { setError(reason.response?.data?.error || "Couldn't update monthly income."); }
  };
  const edit = (item) => { setEditing(item.id); setForm({ category: item.category, amount: item.amount }); };
  const remove = async (id) => {
    if (!window.confirm("Delete this category budget?")) return;
    try { await api.delete(`/budgets/${id}`); await load(); } catch (reason) { setError(reason.response?.data?.error || "Couldn't delete the budget."); }
  };
  if (busy) return <Loading />;
  return <>
    <PageHeader eyebrow="Budget planner" title="Give your money a plan." description="Set your monthly allowance and decide what feels right for each category." action={<span className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-600">{data?.month || currentMonth()}</span>} />
    <ErrorMessage>{error}</ErrorMessage>
    <div className="grid gap-5 xl:grid-cols-[.75fr_1.25fr]">
      <div className="space-y-5">
        <Card><div className="mb-5 flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-blue-700"><BarChart3 size={19} /></span><div><h2 className="font-bold text-ink">Monthly allowance</h2><p className="text-xs text-slate-400">Set your income for this month</p></div></div><form onSubmit={saveIncome} className="flex items-end gap-3"><Field label="Income (₹)" type="number" min="0" step="0.01" value={income} onChange={(event) => setIncome(event.target.value)} required /><Button type="submit">Update</Button></form></Card>
        <Card><div className="mb-5 flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-mint"><Plus size={19} /></span><div><h2 className="font-bold text-ink">{editing ? "Adjust budget" : "Add category budget"}</h2><p className="text-xs text-slate-400">Give a category a monthly limit</p></div></div><form onSubmit={submitBudget} className="space-y-4"><SelectField label="Category" value={form.category} onChange={(event) => setForm((value) => ({ ...value, category: event.target.value }))} disabled={Boolean(editing)}>{categories.map((category) => <option key={category}>{category}</option>)}</SelectField><Field label="Budget (₹)" type="number" min="0" step="0.01" value={form.amount} onChange={(event) => setForm((value) => ({ ...value, amount: event.target.value }))} required /><div className="flex gap-2"><Button type="submit">{editing ? "Save budget" : "Add budget"}</Button>{editing && <Button type="button" variant="secondary" onClick={() => { setEditing(null); setForm({ category: "Food", amount: "" }); }}>Cancel</Button>}</div></form></Card>
      </div>
      <Card><div className="mb-5"><h2 className="font-bold text-ink">Category budgets</h2><p className="mt-1 text-xs text-slate-400">Your spending against each monthly limit</p></div>
        {data?.budgets?.length ? <div className="space-y-5">{data.budgets.map((item) => <div key={item.id} className="rounded-xl border border-slate-100 p-4"><div className="flex items-start justify-between gap-3"><div><h3 className="font-semibold text-ink">{item.category}</h3><p className="mt-1 text-xs text-slate-400">{currency(item.spent)} spent · {currency(item.remaining)} remaining</p></div><div className="flex items-center gap-2"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${item.utilization > 100 ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-700"}`}>{item.utilization}%</span><button aria-label="Edit budget" onClick={() => edit(item)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"><Pencil size={15} /></button><button aria-label="Delete budget" onClick={() => remove(item.id)} className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"><Trash2 size={15} /></button></div></div><div className="mb-1 mt-4 flex justify-between text-xs text-slate-400"><span>Utilization</span><span>{currency(item.spent)} / {currency(item.amount)}</span></div><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${item.utilization > 100 ? "bg-rose-500" : "bg-mint"}`} style={{ width: `${Math.min(100, item.utilization)}%` }} /></div></div>)}</div> : <EmptyState title="Your plan starts here" description="Add a category budget to see how your spending is tracking." />}
        {profile && <p className="mt-5 border-t border-slate-100 pt-4 text-xs text-slate-400">Income recorded for {profile.name}. Budgets are saved to your account.</p>}
      </Card>
    </div>
  </>;
}
