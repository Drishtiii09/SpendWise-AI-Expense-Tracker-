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

const COLORS = [
  "#6366f1",
  "#14b8a6",
  "#f59e0b",
  "#ec4899",
  "#8b5cf6",
  "#0ea5e9",
  "#ef4444",
  "#84cc16",
  "#64748b",
];

const currencyOptions = {
  INR: { locale: "en-IN", symbol: "₹" },
  USD: { locale: "en-US", symbol: "$" },
  EUR: { locale: "de-DE", symbol: "€" },
  GBP: { locale: "en-GB", symbol: "£" },
};

const money = (value, currency = "INR") => {
  const selectedCurrency =
    currencyOptions[currency] || currencyOptions.INR;

  return `${selectedCurrency.symbol}${Number(value || 0).toLocaleString(
    selectedCurrency.locale,
    {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }
  )}`;
};

export default function Analytics({ currency = "INR" }) {
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    async function loadAnalytics() {
      setLoading(true);
      setErrorMessage("");

      const { data: userData, error: userError } =
        await supabase.auth.getUser();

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
    () =>
      expenses.reduce(
        (sum, item) => sum + Number(item.amount || 0),
        0
      ),
    [expenses]
  );

  const categoryData = useMemo(() => {
    const grouped = {};

    expenses.forEach((item) => {
      const key = item.category || "Other";

      grouped[key] =
        (grouped[key] || 0) + Number(item.amount || 0);
    });

    return Object.entries(grouped)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [expenses]);

  const monthlyData = useMemo(() => {
    const now = new Date();
    const months = [];

    for (let offset = 5; offset >= 0; offset -= 1) {
      const date = new Date(
        now.getFullYear(),
        now.getMonth() - offset,
        1
      );

      months.push({
        key: `${date.getFullYear()}-${String(
          date.getMonth() + 1
        ).padStart(2, "0")}`,
        month: date.toLocaleDateString("en-IN", {
          month: "short",
          year: "2-digit",
        }),
        total: 0,
      });
    }

    const monthLookup = Object.fromEntries(
      months.map((month) => [month.key, month])
    );

    expenses.forEach((item) => {
      if (!item.expense_date) return;

      const key = item.expense_date.slice(0, 7);

      if (monthLookup[key]) {
        monthLookup[key].total += Number(item.amount || 0);
      }
    });

    return months;
  }, [expenses]);

  const highestCategory =
    categoryData.length > 0 ? categoryData[0] : null;

  const averageExpense =
    expenses.length > 0
      ? totalSpending / expenses.length
      : 0;

  const cardStyle = {
    background: "#ffffff",
    border: "1px solid #e5e7eb",
    borderRadius: "14px",
    padding: "20px",
    boxShadow: "0 2px 8px rgba(15, 23, 42, 0.04)",
    minWidth: 0,
    color: "#111827",
  };

  const headingStyle = {
    margin: "0 0 16px",
    color: "#111827",
    fontSize: "17px",
    fontWeight: 700,
  };

  const valueStyle = {
    margin: 0,
    fontSize: 25,
    color: "#111827",
    fontWeight: 700,
  };

  const labelStyle = {
    margin: "0 0 8px",
    color: "#64748b",
    fontSize: 13,
  };

  const descriptionStyle = {
    margin: "8px 0 0",
    color: "#64748b",
    fontSize: 12,
  };

  if (loading) {
    return (
      <div style={{ padding: 24, color: "#64748b" }}>
        Loading your analytics...
      </div>
    );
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
    <div
      style={{
        display: "grid",
        gap: 20,
        width: "100%",
        color: "#111827",
      }}
    >
      {/* Summary Cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
          gap: 16,
        }}
      >
        {/* Total Spending */}
        <div style={cardStyle}>
          <p style={labelStyle}>Total Spending</p>

     <h2
  className="analytics-metric-value"
  style={{
    margin: 0,
    fontSize: "25px",
    color: "#000000",
    fontWeight: 700,
    opacity: 1,
    filter: "none",
  }}
>
  {money(totalSpending, currency)}
</h2>
          <p style={descriptionStyle}>
            Across all recorded expenses
          </p>
        </div>

        {/* Transactions */}
        <div style={cardStyle}>
          <p style={labelStyle}>Transactions</p>

          <h2 style={valueStyle}>
            {expenses.length}
          </h2>

          <p style={descriptionStyle}>
            Total expense entries
          </p>
        </div>

        {/* Average Expense */}
        <div style={cardStyle}>
          <p style={labelStyle}>Average Expense</p>
<h2
  className="analytics-metric-value"
  style={{
    margin: 0,
    fontSize: "25px",
    color: "#000000",
    fontWeight: 700,
    opacity: 1,
    filter: "none",
  }}
>
  {money(averageExpense, currency)}
</h2>

          <p style={descriptionStyle}>
            Per transaction
          </p>
        </div>

        {/* Top Category */}
        <div style={cardStyle}>
          <p style={labelStyle}>Top Category</p>

          <h2 style={valueStyle}>
            {highestCategory?.name || "—"}
          </h2>

          <p style={descriptionStyle}>
            {highestCategory
              ? money(highestCategory.value, currency)
              : "No expense data yet"}
          </p>
        </div>
      </div>

      {/* Charts */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns:
            "repeat(auto-fit, minmax(min(100%, 340px), 1fr))",
          gap: 20,
        }}
      >
        {/* Spending by Category */}
        <section style={cardStyle}>
          <h3 style={headingStyle}>
            Spending by Category
          </h3>

          {categoryData.length === 0 ? (
            <p style={{ color: "#64748b" }}>
              Add expenses to see category breakdown.
            </p>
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
                      <Cell
                        key={entry.name}
                        fill={COLORS[index % COLORS.length]}
                      />
                    ))}
                  </Pie>

                  <Tooltip
                    formatter={(value) => money(value, currency)}
                  />

                  <Legend verticalAlign="bottom" />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        {/* Monthly Spending */}
        <section style={cardStyle}>
          <h3 style={headingStyle}>
            Monthly Spending (Last 6 Months)
          </h3>

          <div style={{ width: "100%", height: 310 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={monthlyData}
                margin={{
                  top: 8,
                  right: 8,
                  left: 4,
                  bottom: 8,
                }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#e5e7eb"
                />

                <XAxis
                  dataKey="month"
                  tick={{ fill: "#64748b", fontSize: 12 }}
                />

                <YAxis
                  tick={{ fill: "#64748b", fontSize: 12 }}
                  tickFormatter={(value) => {
                    const symbol =
                      currencyOptions[currency]?.symbol || "₹";

                    return value >= 1000
                      ? `${symbol}${Math.round(value / 1000)}k`
                      : `${symbol}${value}`;
                  }}
                  width={55}
                />

                <Tooltip
                  formatter={(value) => money(value, currency)}
                />

                <Bar
                  dataKey="total"
                  name="Spending"
                  fill="#6366f1"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Category Breakdown */}
      <section style={cardStyle}>
        <h3 style={headingStyle}>
          Category Breakdown
        </h3>

        {categoryData.length === 0 ? (
          <p style={{ color: "#64748b" }}>
            No expenses to summarize yet.
          </p>
        ) : (
          <div style={{ display: "grid", gap: 14 }}>
            {categoryData.map((item, index) => {
              const percentage =
                totalSpending > 0
                  ? (item.value / totalSpending) * 100
                  : 0;

              return (
                <div key={item.name}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: 12,
                      marginBottom: 6,
                      flexWrap: "wrap",
                    }}
                  >
                    <span
                      style={{
                        fontWeight: 600,
                        color: "#111827",
                      }}
                    >
                      {item.name}
                    </span>

                    <span style={{ color: "#64748b" }}>
                      {money(item.value, currency)} ·{" "}
                      {percentage.toFixed(1)}%
                    </span>
                  </div>

                  <div
                    style={{
                      height: 8,
                      borderRadius: 99,
                      background: "#eef2f7",
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        width: `${percentage}%`,
                        height: "100%",
                        borderRadius: 99,
                        background:
                          COLORS[index % COLORS.length],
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