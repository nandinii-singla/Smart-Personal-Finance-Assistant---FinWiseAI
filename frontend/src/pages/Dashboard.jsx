import { useEffect, useState } from "react";
import { ArrowDownRight, ArrowUpRight, Bot, CalendarDays, CircleDollarSign, CreditCard, FileDown, Sparkles, Target, Wallet } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import api from "../services/api";
import { currency } from "../components/format";
import { Button, Card, EmptyState, ErrorMessage, Loading, PageHeader } from "../components/ui";

const COLORS = ["#20a477", "#5979af", "#e7a94b", "#9277c8", "#e17c77", "#48a7b6", "#78905c", "#9aa9bd"];

function Metric({ label, value, note, icon: Icon, tone }) {
  return <Card className="p-5"><div className="flex items-start justify-between"><div><p className="text-sm font-medium text-slate-500">{label}</p><p className="mt-2 text-2xl font-bold tracking-tight text-ink">{value}</p></div><span className={`grid h-10 w-10 place-items-center rounded-xl ${tone}`}><Icon size={19} /></span></div><p className="mt-3 text-xs text-slate-400">{note}</p></Card>;
}

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState(false);
  useEffect(() => { api.get("/dashboard").then(({ data: value }) => setData(value)).catch((reason) => setError(reason.response?.data?.error || "Couldn't load your dashboard.")); }, []);
  const downloadReport = async () => {
    setDownloading(true);
    setError("");
    try {
      const monthStart = `${data.month}-01`;
      const [year, month] = data.month.split("-").map(Number);
      const monthEnd = new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10);
      const { data: expenseData } = await api.get("/expenses", { params: { start: monthStart, end: monthEnd } });
      const { jsPDF } = await import("jspdf");
      const doc = new jsPDF();
      let y = 20;
      const addLine = (text, size = 10, bold = false) => {
        doc.setFont("helvetica", bold ? "bold" : "normal");
        doc.setFontSize(size);
        const lines = doc.splitTextToSize(text, 174);
        lines.forEach((line) => {
          if (y > 275) { doc.addPage(); y = 20; }
          doc.text(line, 18, y);
          y += size >= 15 ? 11 : 7;
        });
      };
      addLine("FinWise AI", 20, true);
      addLine(`Monthly financial report - ${data.month}`, 12, true);
      y += 3;
      addLine(`Monthly income: INR ${Number(data.monthly_income).toFixed(2)}`);
      addLine(`Total expenses: INR ${Number(data.total_spent).toFixed(2)}`);
      addLine(`Remaining balance: INR ${Number(data.remaining_balance).toFixed(2)}`);
      addLine(`Savings goal progress: ${data.savings_progress}%`);
      addLine(`Financial health score: ${data.financial_health_score}/100`);
      addLine(`Spending risk: ${data.spending_risk.category} (${data.spending_risk.score}/100)`);
      y += 4;
      addLine("Category breakdown", 13, true);
      if (data.category_breakdown.length) {
        data.category_breakdown.forEach((item) => addLine(`${item.category}: INR ${Number(item.amount).toFixed(2)}`));
      } else addLine("No expenses recorded this month.");
      y += 4;
      addLine("Transactions", 13, true);
      if (expenseData.expenses.length) {
        expenseData.expenses.forEach((item) => addLine(`${item.date} | ${item.category} | ${item.description} | INR ${Number(item.amount).toFixed(2)}`));
      } else addLine("No transactions recorded this month.");
      addLine("Generated from your saved FinWise AI account data.", 9);
      doc.save(`finwise-monthly-report-${data.month}.pdf`);
    } catch (reason) {
      setError(reason.response?.data?.error || "Couldn't create your monthly report.");
    } finally {
      setDownloading(false);
    }
  };
  if (!data && !error) return <Loading />;
  return (
    <>
      <PageHeader eyebrow="Your financial snapshot" title="Good to see you." description="A clear picture of where your money is going this month." action={<div className="flex flex-wrap items-center gap-2"><span className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-600"><CalendarDays size={16} />{data?.month}</span><Button variant="secondary" onClick={downloadReport} disabled={downloading || !data}><FileDown size={16} />{downloading ? "Preparing..." : "Download PDF"}</Button></div>} />
      <ErrorMessage>{error}</ErrorMessage>
      {data && <>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Metric label="Monthly income" value={currency(data.monthly_income)} note="Your planned monthly allowance" icon={CircleDollarSign} tone="bg-blue-50 text-blue-700" />
          <Metric label="Total spent" value={currency(data.total_spent)} note="Recorded expenses this month" icon={CreditCard} tone="bg-amber-50 text-amber-700" />
          <Metric label="Balance remaining" value={currency(data.remaining_balance)} note="Income minus recorded spending" icon={Wallet} tone="bg-emerald-50 text-emerald-700" />
          <Metric label="Savings progress" value={`${data.savings_progress}%`} note="Across all active goals" icon={Target} tone="bg-violet-50 text-violet-700" />
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <Metric label="Financial health" value={`${data.financial_health_score}/100`} note="Fuzzy score from this month's finances" icon={Sparkles} tone="bg-emerald-50 text-emerald-700" />
          <Metric label="Spending risk" value={data.spending_risk.category} note={`${data.spending_risk.score}/100 risk score`} icon={Bot} tone={data.spending_risk.score >= 75 ? "bg-rose-50 text-rose-700" : "bg-amber-50 text-amber-700"} />
          <Metric label="Daily spending guide" value={currency(data.daily_spending_limit)} note="After essentials and savings goals" icon={Wallet} tone="bg-blue-50 text-blue-700" />
        </div>
        <div className="mt-5 grid gap-5 xl:grid-cols-3">
          <Card><div className="mb-4 flex items-center justify-between"><div><h2 className="font-bold text-ink">Spending by category</h2><p className="mt-1 text-xs text-slate-400">A monthly breakdown of your expenses</p></div><span className="rounded-lg bg-slate-50 p-2 text-slate-400"><CreditCard size={17} /></span></div>
            {data.category_breakdown.length ? <div className="grid items-center gap-2 md:grid-cols-[1.1fr_.9fr]"><div className="h-56"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={data.category_breakdown} dataKey="amount" nameKey="category" innerRadius={56} outerRadius={88} paddingAngle={3}>{data.category_breakdown.map((item, index) => <Cell key={item.category} fill={COLORS[index % COLORS.length]} />)}</Pie><Tooltip formatter={(value) => currency(value)} /></PieChart></ResponsiveContainer></div><div className="space-y-3">{data.category_breakdown.map((item, index) => <div key={item.category} className="flex items-center justify-between gap-4 text-sm"><span className="flex items-center gap-2 text-slate-600"><span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />{item.category}</span><span className="font-semibold text-ink">{currency(item.amount)}</span></div>)}</div></div> : <EmptyState title="Your chart is ready when you are" description="Add an expense to see your spending breakdown." />}
          </Card>
          <Card><div className="mb-5 flex items-center justify-between"><div><h2 className="font-bold text-ink">Budget utilization</h2><p className="mt-1 text-xs text-slate-400">How each category compares with its plan</p></div></div>
            {data.budget_utilization.length ? <div className="space-y-5">{data.budget_utilization.map((item) => <div key={item.category}><div className="mb-2 flex justify-between text-sm"><span className="font-medium text-slate-600">{item.category}</span><span className="text-slate-400">{currency(item.spent)} / {currency(item.budget)}</span></div><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${item.utilization > 100 ? "bg-rose-500" : "bg-mint"}`} style={{ width: `${Math.min(100, item.utilization)}%` }} /></div><p className="mt-1.5 text-right text-xs text-slate-400">{item.utilization}% used</p></div>)}</div> : <EmptyState title="No category budgets yet" description="Create your first budget to track progress here." />}
          </Card>
          <Card><div className="mb-4"><h2 className="font-bold text-ink">Income vs expenses</h2><p className="mt-1 text-xs text-slate-400">This month at a glance</p></div><div className="h-60"><ResponsiveContainer width="100%" height="100%"><BarChart data={data.income_vs_expense} margin={{ top: 8, right: 4, left: -18, bottom: 4 }}><CartesianGrid stroke="#eef2f6" vertical={false} /><XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: "#8290a4", fontSize: 11 }} /><YAxis axisLine={false} tickLine={false} tick={{ fill: "#8290a4", fontSize: 10 }} /><Tooltip formatter={(value) => currency(value)} /><Bar dataKey="amount" fill="#20a477" radius={[7, 7, 0, 0]} maxBarSize={44} /></BarChart></ResponsiveContainer></div><div className="mt-2 flex items-center gap-2 text-xs text-slate-400"><span className="h-2 w-2 rounded-full bg-mint" /> Current month totals from your records</div></Card>
        </div>
        <div className="mt-5 grid gap-5 xl:grid-cols-[1.2fr_.8fr]">
          <Card><div className="mb-4 flex items-center justify-between"><div><h2 className="font-bold text-ink">Recent transactions</h2><p className="mt-1 text-xs text-slate-400">Your latest recorded expenses</p></div><a href="/expenses" className="text-xs font-semibold text-mint">View all</a></div>
            {data.recent_transactions.length ? <div className="divide-y divide-slate-100">{data.recent_transactions.map((item) => <div key={item.id} className="flex items-center gap-3 py-3"><span className="grid h-9 w-9 place-items-center rounded-xl bg-slate-50 text-slate-500"><CreditCard size={16} /></span><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-ink">{item.description}</p><p className="mt-0.5 text-xs text-slate-400">{item.category} · {item.date}</p></div><span className="text-sm font-semibold text-ink">−{currency(item.amount)}</span></div>)}</div> : <EmptyState title="No transactions yet" description="Your spending activity will show up here." />}
          </Card>
          <Card className="overflow-hidden bg-navy text-white"><div className="flex items-start justify-between"><div><p className="text-xs font-semibold uppercase tracking-[.16em] text-emerald-300">A smarter next step</p><h2 className="mt-2 text-xl font-bold">A personal insight</h2></div><span className="grid h-10 w-10 place-items-center rounded-xl bg-white/10 text-emerald-300"><Bot size={20} /></span></div><p className="mt-3 text-sm leading-6 text-white/75">{data.insights[0]}</p><a href="/advisor" className="mt-5 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-navy transition hover:bg-emerald-50"><Sparkles size={16} /> See the full analysis <ArrowUpRight size={15} /></a><div className="mt-6 flex items-center gap-3 border-t border-white/10 pt-4 text-xs text-white/50"><ArrowDownRight size={15} /> Generated from your saved financial data</div></Card>
        </div>
      </>}
    </>
  );
}
