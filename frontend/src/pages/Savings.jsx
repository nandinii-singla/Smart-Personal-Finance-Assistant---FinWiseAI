import { useEffect, useState } from "react";
import { CalendarDays, Pencil, Plus, Target, Trash2 } from "lucide-react";
import api from "../services/api";
import { currency } from "../components/format";
import { Button, Card, EmptyState, ErrorMessage, Field, Loading, PageHeader } from "../components/ui";

const empty = { name: "", target_amount: "", current_amount: "0", deadline: "" };
export default function Savings() {
  const [goals, setGoals] = useState([]);
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(true);
  const load = () => api.get("/savings").then(({ data }) => setGoals(data.goals)).catch((reason) => setError(reason.response?.data?.error || "Couldn't load savings goals.")).finally(() => setBusy(false));
  useEffect(() => { load(); }, []);
  const change = (key) => (event) => setForm((value) => ({ ...value, [key]: event.target.value }));
  const save = async (event) => {
    event.preventDefault(); setError("");
    const body = { ...form, target_amount: Number(form.target_amount), current_amount: Number(form.current_amount), deadline: form.deadline || null };
    try {
      if (editing) await api.put(`/savings/${editing}`, body);
      else await api.post("/savings", body);
      setForm(empty); setEditing(null); await load();
    } catch (reason) { setError(reason.response?.data?.error || "Couldn't save this goal."); }
  };
  const edit = (goal) => { setEditing(goal.id); setForm({ name: goal.name, target_amount: goal.target_amount, current_amount: goal.current_amount, deadline: goal.deadline || "" }); };
  const remove = async (id) => {
    if (!window.confirm("Delete this savings goal?")) return;
    try { await api.delete(`/savings/${id}`); await load(); } catch (reason) { setError(reason.response?.data?.error || "Couldn't delete the goal."); }
  };
  if (busy) return <Loading />;
  const totalSaved = goals.reduce((sum, goal) => sum + goal.current_amount, 0);
  const totalTarget = goals.reduce((sum, goal) => sum + goal.target_amount, 0);
  return <>
    <PageHeader eyebrow="Savings goals" title="Make room for what matters." description="Give your goals a name, a target and a little steady attention." action={<span className="rounded-xl bg-emerald-50 px-3.5 py-2.5 text-sm font-semibold text-emerald-800">{currency(totalSaved)} saved</span>} />
    <div className="grid gap-5 xl:grid-cols-[.75fr_1.25fr]">
      <Card><div className="mb-5 flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-mint"><Target size={19} /></span><div><h2 className="font-bold text-ink">{editing ? "Edit your goal" : "Create a savings goal"}</h2><p className="text-xs text-slate-400">Keep your next milestone in sight</p></div></div>
        <form onSubmit={save} className="space-y-4"><Field label="Goal name" value={form.name} onChange={change("name")} placeholder="e.g. New laptop" maxLength={100} required /><div className="grid grid-cols-2 gap-3"><Field label="Target (₹)" type="number" min="0.01" step="0.01" value={form.target_amount} onChange={change("target_amount")} required /><Field label="Already saved (₹)" type="number" min="0" step="0.01" value={form.current_amount} onChange={change("current_amount")} required /></div><Field label="Target date" type="date" value={form.deadline} onChange={change("deadline")} /><ErrorMessage>{error}</ErrorMessage><div className="flex gap-2"><Button type="submit">{editing ? "Save changes" : "Create goal"}</Button>{editing && <Button type="button" variant="secondary" onClick={() => { setEditing(null); setForm(empty); }}>Cancel</Button>}</div></form>
      </Card>
      <div className="space-y-5"><Card><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-sm text-slate-500">Overall progress</p><p className="mt-1 text-2xl font-bold text-ink">{currency(totalSaved)} <span className="text-sm font-medium text-slate-400">of {currency(totalTarget)}</span></p></div><div className="grid h-16 w-16 place-items-center rounded-full border-[5px] border-emerald-100 text-sm font-bold text-mint">{totalTarget ? Math.min(100, Math.round(totalSaved / totalTarget * 100)) : 0}%</div></div><div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-mint transition-all" style={{ width: `${totalTarget ? Math.min(100, totalSaved / totalTarget * 100) : 0}%` }} /></div></Card>
        {goals.length ? goals.map((goal) => <Card key={goal.id}><div className="flex items-start gap-4"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-violet-50 text-violet-700"><Target size={20} /></span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-start justify-between gap-2"><div><h3 className="font-bold text-ink">{goal.name}</h3>{goal.deadline && <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-400"><CalendarDays size={13} /> Target date {goal.deadline}</p>}</div><div className="flex gap-1"><button aria-label="Edit goal" onClick={() => edit(goal)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"><Pencil size={15} /></button><button aria-label="Delete goal" onClick={() => remove(goal.id)} className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"><Trash2 size={15} /></button></div></div><div className="mb-2 mt-4 flex justify-between text-sm"><span className="font-semibold text-ink">{currency(goal.current_amount)} <span className="font-normal text-slate-400">saved</span></span><span className="text-slate-400">{currency(goal.remaining_amount)} to go</span></div><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-violet-500 transition-all" style={{ width: `${goal.progress}%` }} /></div></div></div></Card>) : <EmptyState title="A goal worth saving for?" description="Create your first savings goal to see it grow here." />}</div>
    </div>
  </>;
}
