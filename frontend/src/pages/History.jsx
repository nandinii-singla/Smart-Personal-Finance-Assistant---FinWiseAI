import { useEffect, useState } from "react";
import { Activity, CalendarClock, ChevronDown, ChevronUp } from "lucide-react";
import api from "../services/api";
import { currency } from "../components/format";
import { Card, EmptyState, ErrorMessage, Loading, PageHeader } from "../components/ui";

export default function History() {
  const [items, setItems] = useState([]);
  const [error, setError] = useState("");
  const [expanded, setExpanded] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => { api.get("/analysis/history").then(({ data }) => setItems(data.analyses)).catch((reason) => setError(reason.response?.data?.error || "Couldn't load analysis history.")).finally(() => setLoading(false)); }, []);
  return <>
    <PageHeader eyebrow="Your decision journal" title="A history of your financial check-ins." description="Review past fuzzy analyses and see how your financial picture has changed." />
    <ErrorMessage>{error}</ErrorMessage>
    {loading ? <Loading /> : items.length ? <div className="space-y-4">{items.map((item) => <Card key={item.id} className="p-0"><button onClick={() => setExpanded(expanded === item.id ? null : item.id)} className="flex w-full flex-wrap items-center justify-between gap-4 p-5 text-left sm:p-6"><span className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-mint"><Activity size={19} /></span><span><span className="block font-bold text-ink">Financial analysis</span><span className="mt-1 flex items-center gap-1.5 text-xs text-slate-400"><CalendarClock size={13} />{new Date(item.created_at).toLocaleString()}</span></span></span><span className="flex items-center gap-5"><span className="text-right"><span className="block text-sm font-bold text-ink">{item.outputs.financial_health_score}/100</span><span className="text-xs text-slate-400">health score · {item.outputs.spending_risk_category} risk</span></span>{expanded === item.id ? <ChevronUp size={18} className="text-slate-400" /> : <ChevronDown size={18} className="text-slate-400" />}</span></button>
        {expanded === item.id && <div className="border-t border-slate-100 p-5 sm:p-6"><div className="grid gap-3 sm:grid-cols-4">{[["Monthly income", item.inputs.monthly_income], ["Spent", item.inputs.current_spending], ["Balance remaining", item.inputs.remaining_balance], ["Daily guide", item.outputs.daily_spending_limit.daily_limit]].map(([label, amount]) => <div key={label} className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-400">{label}</p><p className="mt-1 font-semibold text-ink">{currency(amount)}</p></div>)}</div><div className="mt-4 space-y-2">{item.recommendations.map((text) => <p key={text} className="rounded-lg bg-emerald-50/70 px-3 py-2 text-sm text-slate-600">{text}</p>)}</div></div>}
      </Card>)}</div> : <Card><EmptyState title="Your first check-in is still ahead" description="Run an AI analysis to save a financial snapshot here." /></Card>}
  </>;
}
