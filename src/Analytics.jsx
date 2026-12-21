import { useEffect, useMemo, useState } from "react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import { supabase } from "./supabase";

const COLORS = ["#6366f1", "#14b8a6", "#f59e0b", "#ec4899", "#8b5cf6", "#0ea5e9", "#ef4444", "#84cc16", "#64748b"];

const money = (value) =>
  `₹${Number(value || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

export default function Analytics() {
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    async function loadAnalytics() {
      setLoading(true);
      setErrorMessage("");

      const { data: userData, error: userError } = await supabase.auth.getUser();
      if (userError || !userData?.user) {
        setErrorMessage("Please sign in to view your analytics.");
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from("expenses")
        .select("id, title, amount, category, expense_date")
        .eq("user_id", userData.user.id)
        .order("expense_date", { ascending: false });

      if (error) {
        setErrorMessage(error.message || "Could not load analytics.");
      } else {
        setExpenses(data || []);
      }
      setLoading(false);
    }

    loadAnalytics();
  }, []);

  const totalSpending = useMemo(
    () => expenses.reduce((sum, item) => sum + Number(item.amount || 0), 0),
    [expenses]
  );

  const categoryData = useMemo(() => {
    const grouped = {};
    expenses.forEach((item) => {
      const key = item.category || "Other";
      grouped[key] = (grouped[key] || 0) + Number(item.amount || 0);
    });
    return Object.entries(grouped)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [expenses]);

  const monthlyData = useMemo(() => {
    const now = new Date();
    const months = [];

    for (let offset = 5; offset >= 0; offset -= 1) {
      const date = new Date(now.getFullYear(), now.getMonth() - offset, 1);
      months.push({
        key: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`,
        month: date.toLocaleDateString("en-IN", { month: "short", year: "2-digit" }),
        total: 0,
      });
    }

    const monthLookup = Object.fromEntries(months.map((month) => [month.key, month]));
    expenses.forEach((item) => {
      if (!item.expense_date) return;
      const key = item.expense_date.slice(0, 7);
      if (monthLookup[key]) monthLookup[key].total += Number(item.amount || 0);
    });

    return months;
  }, [expenses]);

  const highestCategory = categoryData.length ? categoryData[0] : null;
  const averageExpense = expenses.length ? totalSpending / expenses.length : 0;

  const cardStyle = {
    background: "#ffffff",
    border: "1px solid #e5e7eb",
    borderRadius: "14px",
    padding: "20px",
    boxShadow: "0 2px 8px rgba(15, 23, 42, 0.04)",
    minWidth: 0,
  };

  const headingStyle = {
    margin: "0 0 16px",
    color: "#111827",
    fontSize: "17px",
    fontWeight: 700,
  };

  if (loading) {
    return <div style={{ padding: 24, color: "#64748b" }}>Loading your analytics...</div>;
  }

  if (errorMessage) {
    return (
      <div style={{ ...cardStyle, color: "#b91c1c" }}>
        <h2 style={headingStyle}>Analytics unavailable</h2>
        <p style={{ margin: 0 }}>{errorMessage}</p>
      </div>
    );
  }

  return (
    <div style={{ display: "grid", gap: 20, width: "100%", color: "#111827" }}>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
          gap: 16,
        }}
      >
        <div style={cardStyle}>
          <p style={{ margin: "0 0 8px", color: "#64748b", fontSize: 13 }}>Total Spending</p>
          <h2 style={{ margin: 0, fontSize: 25 }}>{money(totalSpending)}</h2>
          <p style={{ margin: "8px 0 0", color: "#64748b", fontSize: 12 }}>Across all recorded expenses</p>
        </div>
        <div style={cardStyle}>
          <p style={{ margin: "0 0 8px", color: "#64748b", fontSize: 13 }}>Transactions</p>
          <h2 style={{ margin: 0, fontSize: 25 }}>{expenses.length}</h2>
          <p style={{ margin: "8px 0 0", color: "#64748b", fontSize: 12 }}>Total expense entries</p>
        </div>
        <div style={cardStyle}>
          <p style={{ margin: "0 0 8px", color: "#64748b", fontSize: 13 }}>Average Expense</p>
          <h2 style={{ margin: 0, fontSize: 25 }}>{money(averageExpense)}</h2>
          <p style={{ margin: "8px 0 0", color: "#64748b", fontSize: 12 }}>Per transaction</p>
        </div>
        <div style={cardStyle}>
          <p style={{ margin: "0 0 8px", color: "#64748b", fontSize: 13 }}>Top Category</p>
          <h2 style={{ margin: 0, fontSize: 25 }}>{highestCategory?.name || "—"}</h2>
          <p style={{ margin: "8px 0 0", color: "#64748b", fontSize: 12 }}>
            {highestCategory ? money(highestCategory.value) : "No expense data yet"}
          </p>
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 340px), 1fr))",
          gap: 20,
        }}
      >
        <section style={cardStyle}>
          <h3 style={headingStyle}>Spending by Category</h3>
          {categoryData.length === 0 ? (
            <p style={{ color: "#64748b" }}>Add expenses to see category breakdown.</p>
          ) : (
            <div style={{ width: "100%", height: 310 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="45%"
                    outerRadius={105}
                    innerRadius={55}
                    paddingAngle={2}
                  >
                    {categoryData.map((entry, index) => (
                      <Cell key={entry.name} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => money(value)} />
                  <Legend verticalAlign="bottom" />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section style={cardStyle}>
          <h3 style={headingStyle}>Monthly Spending (Last 6 Months)</h3>
          <div style={{ width: "100%", height: 310 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyData} margin={{ top: 8, right: 8, left: 4, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="month" tick={{ fill: "#64748b", fontSize: 12 }} />
                <YAxis
                  tick={{ fill: "#64748b", fontSize: 12 }}
                  tickFormatter={(value) => value >= 1000 ? `₹${Math.round(value / 1000)}k` : `₹${value}`}
                  width={55}
                />
                <Tooltip formatter={(value) => money(value)} />
                <Bar dataKey="total" name="Spending" fill="#6366f1" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      <section style={cardStyle}>
        <h3 style={headingStyle}>Category Breakdown</h3>
        {categoryData.length === 0 ? (
          <p style={{ color: "#64748b" }}>No expenses to summarize yet.</p>
        ) : (
          <div style={{ display: "grid", gap: 14 }}>
            {categoryData.map((item, index) => {
              const percentage = totalSpending > 0 ? (item.value / totalSpending) * 100 : 0;
              return (
                <div key={item.name}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 12, marginBottom: 6, flexWrap: "wrap" }}>
                    <span style={{ fontWeight: 600 }}>{item.name}</span>
                    <span style={{ color: "#64748b" }}>{money(item.value)} · {percentage.toFixed(1)}%</span>
                  </div>
                  <div style={{ height: 8, borderRadius: 99, background: "#eef2f7", overflow: "hidden" }}>
                    <div
                      style={{
                        width: `${percentage}%`,
                        height: "100%",
                        borderRadius: 99,
                        background: COLORS[index % COLORS.length],
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
