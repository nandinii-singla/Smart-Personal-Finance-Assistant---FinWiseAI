import { useEffect, useState } from "react";
import { Pencil, Plus, Trash2, Wallet } from "lucide-react";
import api from "../services/api";
import { currency, today } from "../components/format";
import { Button, Card, EmptyState, ErrorMessage, Field, Loading, PageHeader, SelectField } from "../components/ui";

const categories = ["Food", "Transportation", "Shopping", "Education", "Entertainment", "Bills", "Healthcare", "Other"];
const empty = { amount: "", category: "Food", date: today(), description: "", payment_method: "" };

export default function Expenses() {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState({ start: "", end: "" });
  const load = () => api.get("/expenses", { params: Object.fromEntries(Object.entries(filter).filter(([, value]) => value)) }).then(({ data }) => setItems(data.expenses)).catch((reason) => setError(reason.response?.data?.error || "Couldn't load expenses.")).finally(() => setLoading(false));
  useEffect(() => { load(); }, [filter.start, filter.end]);
  const change = (key) => (event) => setForm((value) => ({ ...value, [key]: event.target.value }));
  const save = async (event) => {
    event.preventDefault();
    setError("");
    try {
      if (editing) await api.put(`/expenses/${editing}`, form);
      else await api.post("/expenses", form);
      setForm(empty); setEditing(null); await load();
    } catch (reason) { setError(reason.response?.data?.error || "Couldn't save this expense."); }
  };
  const edit = (item) => { setEditing(item.id); setForm({ amount: item.amount, category: item.category, date: item.date, description: item.description, payment_method: item.payment_method || "" }); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const remove = async (id) => {
    if (!window.confirm("Delete this expense?")) return;
    try { await api.delete(`/expenses/${id}`); await load(); } catch (reason) { setError(reason.response?.data?.error || "Couldn't delete this expense."); }
  };
  return <>
    <PageHeader eyebrow="Expense tracker" title="Every detail, accounted for." description="Capture spending as it happens, then look back with a little more clarity." />
    <div className="grid gap-5 xl:grid-cols-[.8fr_1.2fr]">
      <Card><div className="mb-5 flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-mint"><Plus size={19} /></span><div><h2 className="font-bold text-ink">{editing ? "Edit expense" : "Add an expense"}</h2><p className="text-xs text-slate-400">A few details are all it takes</p></div></div>
        <form onSubmit={save} className="space-y-4"><Field label="Description" value={form.description} onChange={change("description")} placeholder="e.g. Lunch with friends" maxLength={240} required />
          <div className="grid grid-cols-2 gap-3"><Field label="Amount (₹)" type="number" min="0.01" step="0.01" value={form.amount} onChange={change("amount")} required /><SelectField label="Category" value={form.category} onChange={change("category")}>{categories.map((category) => <option key={category}>{category}</option>)}</SelectField></div>
          <div className="grid grid-cols-2 gap-3"><Field label="Date" type="date" value={form.date} onChange={change("date")} required /><Field label="Payment method" value={form.payment_method} onChange={change("payment_method")} placeholder="Optional" maxLength={40} /></div>
          <ErrorMessage>{error}</ErrorMessage><div className="flex gap-2"><Button type="submit">{editing ? "Save changes" : "Save expense"}</Button>{editing && <Button type="button" variant="secondary" onClick={() => { setEditing(null); setForm(empty); }}>Cancel</Button>}</div>
        </form>
      </Card>
      <Card><div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-bold text-ink">Transaction history</h2><p className="mt-1 text-xs text-slate-400">Browse and manage your expenses</p></div><span className="rounded-lg bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-500">{items.length} entries</span></div>
        <div className="mb-4 grid grid-cols-2 gap-3"><Field label="From" type="date" value={filter.start} onChange={(event) => setFilter((value) => ({ ...value, start: event.target.value }))} /><Field label="To" type="date" value={filter.end} onChange={(event) => setFilter((value) => ({ ...value, end: event.target.value }))} /></div>
        <ErrorMessage>{error}</ErrorMessage>{loading ? <Loading /> : items.length ? <div className="divide-y divide-slate-100">{items.map((item) => <div key={item.id} className="flex items-center gap-3 py-3.5"><span className="grid h-10 w-10 place-items-center rounded-xl bg-slate-50 text-slate-500"><Wallet size={17} /></span><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-ink">{item.description}</p><p className="mt-1 text-xs text-slate-400">{item.category} · {item.date}{item.payment_method ? ` · ${item.payment_method}` : ""}</p></div><span className="text-sm font-semibold text-ink">{currency(item.amount)}</span><button aria-label="Edit" onClick={() => edit(item)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-ink"><Pencil size={15} /></button><button aria-label="Delete" onClick={() => remove(item.id)} className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"><Trash2 size={15} /></button></div>)}</div> : <EmptyState title="Nothing to show just yet" description="Add your first expense or adjust the date filter." />}
      </Card>
    </div>
  </>;
}
