import {
  Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart,
  Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { CHART_COLORS } from "../utils/constants";
import { money } from "../utils/format";
import EmptyState from "./EmptyState";

const INCOME = "#1f8a5b";
const EXPENSE = "#d4452b";
const tip = (v) => money(v);

const hasData = (d) => Array.isArray(d) && d.some((x) => (x.income || 0) + (x.expense || 0) + (x.total || 0) > 0);

export function IncomeExpenseChart({ data }) {
  if (!hasData(data)) return <EmptyState icon="📊" title="Nothing to chart yet" hint="Add a few transactions and your overview shows up here." />;
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#dde4e1" />
        <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={12} />
        <YAxis tickLine={false} axisLine={false} fontSize={12} />
        <Tooltip formatter={tip} />
        <Legend />
        <Bar dataKey="income" name="Income" fill={INCOME} radius={[4, 4, 0, 0]} />
        <Bar dataKey="expense" name="Expenses" fill={EXPENSE} radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function CategoryPie({ data }) {
  if (!hasData(data)) return <EmptyState icon="🥧" title="No spending in this period" hint="Expenses by category appear once you log some." />;
  return (
    <ResponsiveContainer width="100%" height={280}>
      <PieChart>
        <Pie data={data} dataKey="total" nameKey="category" innerRadius={60} outerRadius={100} paddingAngle={2}>
          {data.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
        </Pie>
        <Tooltip formatter={tip} />
        <Legend />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function TrendChart({ data, kind = "bar" }) {
  if (!hasData(data)) return <EmptyState icon="📈" title="No trend yet" hint="Spending trends appear once you have transactions in this period." />;
  const Chart = kind === "line" ? LineChart : BarChart;
  return (
    <ResponsiveContainer width="100%" height={280}>
      <Chart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#dde4e1" />
        <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={12} />
        <YAxis tickLine={false} axisLine={false} fontSize={12} />
        <Tooltip formatter={tip} />
        <Legend />
        {kind === "line" ? (
          <>
            <Line type="monotone" dataKey="income" name="Income" stroke={INCOME} strokeWidth={2} dot={false} />
            <Line type="monotone" dataKey="expense" name="Expenses" stroke={EXPENSE} strokeWidth={2} dot={false} />
          </>
        ) : (
          <>
            <Bar dataKey="income" name="Income" fill={INCOME} radius={[4, 4, 0, 0]} />
            <Bar dataKey="expense" name="Expenses" fill={EXPENSE} radius={[4, 4, 0, 0]} />
          </>
        )}
      </Chart>
    </ResponsiveContainer>
  );
}
