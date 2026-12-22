import { useEffect, useMemo, useState } from "react";
import {
  LayoutDashboard,
  Wallet,
  ChartNoAxesColumn,
  Bot,
  Settings,
  LogOut,
  Bell,
  Search,
  Plus,
  X,
  Trash2,
  Send,
  Sparkles,
  CircleDollarSign,
} from "lucide-react";

import { supabase } from "../supabase";
import "./Dashboard.css";
import Analytics from "../Analytics";

const currencyOptions = {
  INR: { locale: "en-IN", symbol: "₹" },
  USD: { locale: "en-US", symbol: "$" },
  EUR: { locale: "de-DE", symbol: "€" },
  GBP: { locale: "en-GB", symbol: "£" },
};

const money = (value, currency = "INR") => {
  const selectedCurrency = currencyOptions[currency] || currencyOptions.INR;

  return `${selectedCurrency.symbol}${Number(value || 0).toLocaleString(
    selectedCurrency.locale,
    {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }
  )}`;
};

export default function Dashboard({
  activePage: pageProp,
  setActivePage: setPageProp,
  handleLogout: logoutProp,
}) {
  const [localPage, setLocalPage] = useState(pageProp || "Dashboard");
  const [currency, setCurrency] = useState(
  localStorage.getItem("currency") || "INR"
);
  const activePage = pageProp || localPage;
  const setActivePage = setPageProp || setLocalPage;

  const [expenses, setExpenses] = useState([]);
  const [income, setIncome] = useState([]);
  const [incomeLoading, setIncomeLoading] = useState(true);

  // Income form states
  const [showIncomeForm, setShowIncomeForm] = useState(false);
  const [incomeSource, setIncomeSource] = useState("");
  const [incomeAmount, setIncomeAmount] = useState("");
  const [incomeDate, setIncomeDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [incomeNote, setIncomeNote] = useState("");
  const [incomeSaving, setIncomeSaving] = useState(false);

  // Expense form states
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("Food");
  const [expenseDate, setExpenseDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [saving, setSaving] = useState(false);

  // AI Chat states
  const [chatMessages, setChatMessages] = useState([
    {
      role: "assistant",
      content:
        "Hi! I'm SpendWise AI. Ask me about budgeting, saving, or ways to understand your spending. I can also review the expense data you share in this chat.",
    },
  ]);

  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);

  // Fetch expenses
  async function fetchExpenses() {
    setLoading(true);

    const { data, error } = await supabase
      .from("expenses")
      .select("*")
      .order("expense_date", { ascending: false });

    if (error) {
      console.error("Error fetching expenses:", error.message);
    } else {
      setExpenses(data || []);
    }

    setLoading(false);
  }

  // Fetch income
  async function fetchIncome() {
    setIncomeLoading(true);

    const { data, error } = await supabase
      .from("income")
      .select("*")
      .order("income_date", { ascending: false });

    if (error) {
      console.error("Error fetching income:", error.message);
    } else {
      setIncome(data || []);
    }

    setIncomeLoading(false);
  }

  // Delete expense
  async function handleDeleteExpense(id) {
    if (!window.confirm("Are you sure you want to delete this expense?")) {
      return;
    }

    const { error } = await supabase
      .from("expenses")
      .delete()
      .eq("id", id);

    if (error) {
      alert("Failed to delete expense: " + error.message);
      return;
    }

    await fetchExpenses();
    alert("Expense deleted successfully!");
  }

  // Add expense
  async function handleAddExpense(e) {
    e.preventDefault();

    if (!title.trim() || Number(amount) <= 0) {
      alert("Please enter a valid title and amount.");
      return;
    }

    setSaving(true);

    try {
      const { data: userData, error: userError } =
        await supabase.auth.getUser();

      if (userError || !userData.user) {
        throw new Error("User not authenticated.");
      }

      const { error } = await supabase.from("expenses").insert([
        {
          user_id: userData.user.id,
          title: title.trim(),
          amount: Number(amount),
          category,
          expense_date: expenseDate,
        },
      ]);

      if (error) throw error;

      setTitle("");
      setAmount("");
      setCategory("Food");
      setExpenseDate(new Date().toISOString().split("T")[0]);
      setShowForm(false);

      await fetchExpenses();

      alert("Expense added successfully!");
    } catch (error) {
      alert(error.message || "Unable to save expense.");
    } finally {
      setSaving(false);
    }
  }

  // Add income
  async function handleAddIncome(e) {
    e.preventDefault();

    if (!incomeSource.trim() || Number(incomeAmount) <= 0) {
      alert("Please enter a valid income source and amount.");
      return;
    }

    setIncomeSaving(true);

    try {
      const { data: userData, error: userError } =
        await supabase.auth.getUser();

      if (userError || !userData.user) {
        throw new Error("User not authenticated.");
      }

      const { error } = await supabase.from("income").insert([
        {
          user_id: userData.user.id,
          source: incomeSource.trim(),
          amount: Number(incomeAmount),
          income_date: incomeDate,
          note: incomeNote.trim(),
        },
      ]);

      if (error) throw error;

      setIncomeSource("");
      setIncomeAmount("");
      setIncomeDate(new Date().toISOString().split("T")[0]);
      setIncomeNote("");
      setShowIncomeForm(false);

      await fetchIncome();

      alert("Income added successfully!");
    } catch (error) {
      alert(error.message || "Unable to save income.");
    } finally {
      setIncomeSaving(false);
    }
  }

  // Load expenses and income
  useEffect(() => {
    fetchExpenses();
    fetchIncome();
  }, []);

  // Logout
  async function handleLogout() {
    if (logoutProp) return logoutProp();

    await supabase.auth.signOut();
  }

  // Monthly calculations
  const thisMonth = new Date().getMonth();
  const thisYear = new Date().getFullYear();

  const monthlyExpenses = expenses.filter((expense) => {
    const date = new Date(`${expense.expense_date}T00:00:00`);

    return (
      date.getMonth() === thisMonth &&
      date.getFullYear() === thisYear
    );
  });

  const totalExpenses = monthlyExpenses.reduce(
    (sum, expense) => sum + Number(expense.amount),
    0
  );

  const monthlyIncome = income.filter((item) => {
    const date = new Date(`${item.income_date}T00:00:00`);

    return (
      date.getMonth() === thisMonth &&
      date.getFullYear() === thisYear
    );
  });

  const totalIncome = monthlyIncome.reduce(
    (sum, item) => sum + Number(item.amount),
    0
  );

  const availableBalance = totalIncome - totalExpenses;

  const totalSavings = Math.max(0, availableBalance);

  // Filter expenses
  const filteredExpenses = useMemo(
    () =>
      expenses.filter((expense) => {
        const matchesSearch = (expense.title || "")
          .toLowerCase()
          .includes(searchTerm.toLowerCase());

        const matchesCategory =
          selectedCategory === "All" ||
          expense.category === selectedCategory;

        return matchesSearch && matchesCategory;
      }),
    [expenses, searchTerm, selectedCategory]
  );

  // AI chatbot
  async function sendChatMessage(e) {
    e.preventDefault();

    const text = chatInput.trim();

    if (!text || chatLoading) return;

    const updatedMessages = [
      ...chatMessages,
      { role: "user", content: text },
    ];

    setChatMessages(updatedMessages);
    setChatInput("");
    setChatLoading(true);

    try {
      const { data: sessionData, error: sessionError } =
        await supabase.auth.getSession();

      const token = sessionData?.session?.access_token;

      if (sessionError || !token) {
        throw new Error(
          "Please sign in again to use the AI Assistant."
        );
      }

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          messages: updatedMessages
            .slice(-12)
            .map(({ role, content }) => ({ role, content })),

          expenseSummary: {
            currentMonthTotal: totalExpenses,
            currency: "INR",
            countThisMonth: monthlyExpenses.length,
          },
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.error || "The AI request failed.");
      }

      setChatMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content:
            data.reply ||
            "I couldn't generate a response. Please try again.",
        },
      ]);
    } catch (error) {
      setChatMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content: `Sorry, ${error.message || "something went wrong"}`,
        },
      ]);
    } finally {
      setChatLoading(false);
    }
  }

  // Sidebar navigation
const navItems = [
  { name: "Dashboard", icon: LayoutDashboard },
  { name: "Expenses", icon: Wallet },
  { name: "Income", icon: CircleDollarSign },
  { name: "Analytics", icon: ChartNoAxesColumn },
  { name: "AI Assistant", icon: Bot },
  { name: "Settings", icon: Settings },
];

  return (
    <div className="dashboard-layout">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <Wallet size={25} />
          <span>
            SpendWise <b>AI</b>
          </span>
        </div>

        <p className="sidebar-label">MENU</p>

        <nav>
          {navItems.map(({ name, icon: Icon }) => (
            <button
              key={name}
              className={`nav-item ${
                activePage === name ? "active" : ""
              }`}
              onClick={() => setActivePage(name)}
            >
              <Icon size={20} />
              {name}
            </button>
          ))}
        </nav>

        <button className="logout-button" onClick={handleLogout}>
          <LogOut size={20} />
          Logout
        </button>
      </aside>

      <main className="dashboard-main">
        <header className="dashboard-header">
          <div>
            <h1>{activePage}</h1>

            <p>
              {activePage === "Dashboard"
                ? "Welcome to your financial overview."
                : `Manage your ${activePage.toLowerCase()} in SpendWise AI.`}
            </p>
          </div>

          <div className="header-actions">
            <button
              className="icon-button"
              type="button"
              aria-label="Search"
            >
              <Search size={20} />
            </button>

            <button
              className="icon-button"
              type="button"
              aria-label="Notifications"
            >
              <Bell size={20} />
            </button>

            {activePage === "Dashboard" && (
              <button
                className="add-expense-button"
                type="button"
                onClick={() => setShowIncomeForm(true)}
              >
                <Plus size={18} />
                Add Income
              </button>
            )}

            {(activePage === "Dashboard" ||
              activePage === "Expenses") && (
              <button
                className="add-expense-button"
                type="button"
                onClick={() => setShowForm(true)}
              >
                <Plus size={18} />
                Add Expense
              </button>
            )}
          </div>
        </header>

        {/* Add Income Form */}
        {showIncomeForm && activePage === "Dashboard" && (
          <section className="expense-form-section">
            <div className="expense-form-header">
              <h2>Add New Income</h2>

              <button
                type="button"
                className="icon-button"
                onClick={() => setShowIncomeForm(false)}
                aria-label="Close income form"
              >
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={handleAddIncome}
              className="expense-form"
            >
              <div className="form-group">
                <label>Income Source</label>

                <input
                  type="text"
                  placeholder="e.g. Salary, Freelancing"
                  value={incomeSource}
                  onChange={(e) =>
                    setIncomeSource(e.target.value)
                  }
                  required
                />
              </div>

              <div className="form-group">
                <label>Amount (₹)</label>

                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  placeholder="Enter amount"
                  value={incomeAmount}
                  onChange={(e) =>
                    setIncomeAmount(e.target.value)
                  }
                  required
                />
              </div>

              <div className="form-group">
                <label>Income Date</label>

                <input
                  type="date"
                  value={incomeDate}
                  onChange={(e) =>
                    setIncomeDate(e.target.value)
                  }
                  required
                />
              </div>

              <div className="form-group">
                <label>Note (optional)</label>

                <input
                  type="text"
                  placeholder="e.g. December salary"
                  value={incomeNote}
                  onChange={(e) =>
                    setIncomeNote(e.target.value)
                  }
                />
              </div>

              <div className="expense-form-actions">
                <button
                  type="button"
                  className="cancel-button"
                  onClick={() => setShowIncomeForm(false)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="add-expense-button"
                  disabled={incomeSaving}
                >
                  {incomeSaving ? "Saving..." : "Save Income"}
                </button>
              </div>
            </form>
          </section>
        )}

        {/* Add Expense Form */}
        {showForm &&
          (activePage === "Dashboard" ||
            activePage === "Expenses") && (
            <section className="expense-form-section">
              <div className="expense-form-header">
                <h2>Add New Expense</h2>

                <button
                  type="button"
                  className="icon-button"
                  onClick={() => setShowForm(false)}
                >
                  <X size={20} />
                </button>
              </div>

              <form
                onSubmit={handleAddExpense}
                className="expense-form"
              >
                <div className="form-group">
                  <label>Expense Title</label>

                  <input
                    type="text"
                    placeholder="e.g. Grocery Shopping"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Amount (₹)</label>

                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    placeholder="Enter amount"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Category</label>

                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                  >
                    {[
                      "Food",
                      "Shopping",
                      "Transport",
                      "Bills",
                      "Entertainment",
                      "Healthcare",
                      "Education",
                      "Travel",
                      "Other",
                    ].map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label>Expense Date</label>

                  <input
                    type="date"
                    value={expenseDate}
                    onChange={(e) =>
                      setExpenseDate(e.target.value)
                    }
                    required
                  />
                </div>

                <div className="expense-form-actions">
                  <button
                    type="button"
                    className="cancel-button"
                    onClick={() => setShowForm(false)}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="add-expense-button"
                    disabled={saving}
                  >
                    {saving ? "Saving..." : "Save Expense"}
                  </button>
                </div>
              </form>
            </section>
          )}

        {/* Dashboard */}
        {activePage === "Dashboard" && (
          <>{/* Monthly Summary */}
<section className="monthly-summary">
  <div className="monthly-summary-header">
    <div>
      <h2>Monthly Summary</h2>
      <p>
        {new Date().toLocaleDateString("en-IN", {
          month: "long",
          year: "numeric",
        })}
      </p>
    </div>
    <Sparkles size={22} color="#6366f1" />
  </div>

  <div className="monthly-summary-grid">
    <div className="monthly-summary-item income">
      <span>Monthly Income</span>
      <h3>
        {incomeLoading ? "Loading..." : money(totalIncome, currency)}
      </h3>
      <p>Money received this month</p>
    </div>

    <div className="monthly-summary-item expenses">
      <span>Monthly Expenses</span>
      <h3>
        {loading ? "Loading..." :money(totalExpenses, currency)}
      </h3>
      <p>Money spent this month</p>
    </div>
  </div>
</section>done
            <section className="dashboard-cards">
              <div className="dashboard-card">
                <p>Available Balance</p>

                <h2>
                  {incomeLoading || loading
                    ? "Loading..."
                    : money(availableBalance, currency)}
                </h2>

                <span>
                  Income - Expenses (Current month)
                </span>
              </div>

              <div className="dashboard-card">
                <p>Total Expenses</p>

                <h2>
                  {loading
                    ? "Loading..."
                    : money(totalExpenses)}
                </h2>

                <span>Current month</span>
              </div>

              <div className="dashboard-card">
                <p>Total Savings</p>

                <h2>
                  {incomeLoading || loading
                    ? "Loading..."
                    : money(totalSavings)}
                </h2>

                <span>
                  Remaining income (Current month)
                </span>
              </div>
            </section>

            <ExpenseList
              loading={loading}
              expenses={filteredExpenses}
              searchTerm={searchTerm}
              setSearchTerm={setSearchTerm}
              selectedCategory={selectedCategory}
              setSelectedCategory={setSelectedCategory}
              currency={currency}
              handleDeleteExpense={handleDeleteExpense}
            />

            {/* Income Records */}
            <section className="dashboard-empty">
              <div className="recent-expenses-header">
                <div>
                  <h3>Income Records</h3>
                  <p>Review income you have added.</p>
                </div>
              </div>

              {incomeLoading ? (
                <p>Loading income...</p>
              ) : income.length === 0 ? (
                <div className="no-expenses-found">
                  <CircleDollarSign size={28} />
                  <p>No income records yet.</p>
                  <span>
                    Use Add Income to record your income.
                  </span>
                </div>
              ) : (
                <div className="expense-list">
                  {income.map((item) => (
                    <div
                      className="expense-item"
                      key={item.id}
                    >
                      <div className="expense-item-details">
                        <h4>{item.source}</h4>

                        <p>
                          {item.income_date}
                          {item.note
                            ? ` · ${item.note}`
                            : ""}
                        </p>
                      </div>

                      <div className="expense-item-actions">
                        <strong>{money(item.amount, currency)}</strong>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}

        {/* Expenses Page */}
        {activePage === "Expenses" && (
          <ExpenseList
            loading={loading}
            expenses={filteredExpenses}
            searchTerm={searchTerm}
            setSearchTerm={setSearchTerm}
            selectedCategory={selectedCategory}
            setSelectedCategory={setSelectedCategory}
            handleDeleteExpense={handleDeleteExpense}
          />
        )}

       {/* Income Page */}
{activePage === "Income" && (
  <section className="sw-income-page">
    <div className="sw-income-heading">
      <div className="sw-income-summary">
  <div className="sw-income-summary-card">
    <div className="sw-income-summary-icon">
      <CircleDollarSign size={22} />
    </div>
    <div>
      <p>Total Income</p>
      <h3>
        ₹{monthlyIncome
          .reduce((sum, item) => sum + Number(item.amount), 0)
          .toLocaleString("en-IN")}
      </h3>
    </div>
  </div>

  <div className="sw-income-summary-card">
    <div className="sw-income-summary-icon">
      <Wallet size={22} />
    </div>
    <div>
      <p>Income Records</p>
      <h3>{monthlyIncome.length}</h3>
    </div>
  </div>
</div>
      <div>
        <h2>Income Management</h2>
        <p>Track and manage all your income in one place.</p>
      </div>

      <button
        className="add-expense-button"
        type="button"
        onClick={() => setShowIncomeForm(true)}
      >
        <Plus size={18} />
        Add Income
      </button>
    </div>

    {/* Income list */}
    <div className="sw-income-list">
      <div className="sw-income-table-header">
  <span>INCOME SOURCE</span>
  <span>DATE</span>
  <span style={{ textAlign: "right" }}>AMOUNT</span>
</div>
      {monthlyIncome.length === 0 ? (
        <p>No income records found. Add your first income.</p>
      ) : (
        monthlyIncome.map((item) => (
  <div className="sw-income-table-row" key={item.id}>
    <div className="sw-income-source">
      <div className="sw-income-avatar">
        <CircleDollarSign size={20} />
      </div>

      <div>
        <h3>{item.source}</h3>
        <p>{item.note || "Income recorded"}</p>
      </div>
    </div>

    <div className="sw-income-date">
      {new Date(item.income_date).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })}
    </div>

    <div className="sw-income-amount">
      +₹{Number(item.amount).toLocaleString("en-IN")}
    </div>
  </div>
))
        
      )}
    </div>
  </section>
)}

{/* Analytics Page */}
{activePage === "Analytics" && <Analytics currency={currency} />}done

        {/* AI Assistant Page */}
        {activePage === "AI Assistant" && (
          <section className="sw-ai-chat">
            <div className="sw-ai-heading">
              <div className="sw-ai-icon">
                <Sparkles size={23} />
              </div>

              <div>
                <h2>SpendWise AI Assistant</h2>
                <p>
                  Ask questions about budgeting and your monthly
                  spending.
                </p>
              </div>
            </div>

            <div
              className="sw-ai-messages"
              aria-live="polite"
            >
              {chatMessages.map((message, index) => (
                <div
                  key={`${message.role}-${index}`}
                  className={`sw-ai-message ${
                    message.role === "user"
                      ? "user"
                      : "assistant"
                  }`}
                >
                  <div className="sw-ai-message-label">
                    {message.role === "user"
                      ? "You"
                      : "SpendWise AI"}
                  </div>

                  <p>{message.content}</p>
                </div>
              ))}

              {chatLoading && (
                <div className="sw-ai-message assistant">
                  <div className="sw-ai-message-label">
                    SpendWise AI
                  </div>

                  <p>Thinking…</p>
                </div>
              )}
            </div>

            <form
              className="sw-ai-form"
              onSubmit={sendChatMessage}
            >
              <input
                value={chatInput}
                onChange={(e) =>
                  setChatInput(e.target.value)
                }
                placeholder="Ask about budgeting, saving, or expenses…"
                disabled={chatLoading}
                maxLength={1500}
              />

              <button
                type="submit"
                disabled={
                  chatLoading || !chatInput.trim()
                }
                aria-label="Send message"
              >
                <Send size={18} />
                Send
              </button>
            </form>

            <p className="sw-ai-disclaimer">
              AI responses are informational and may not be
              fully accurate. Avoid sharing sensitive personal
              or banking details.
            </p>
          </section>
        )}

        {/* Settings Page */}
        {activePage === "Settings" && (
          <section className="dashboard-empty">
            <h2>Settings</h2>
            <div style={{ marginTop: "20px", textAlign: "left" }}>
  <label
    htmlFor="currency-select"
    style={{
      display: "block",
      marginBottom: "10px",
      fontWeight: "600",
    }}
  >
    Select Currency
  </label>

  <select
    id="currency-select"
    value={currency}
    onChange={(e) => {
      const selectedCurrency = e.target.value;
      setCurrency(selectedCurrency);
      localStorage.setItem("currency", selectedCurrency);
    }}
    style={{
      padding: "10px",
      borderRadius: "8px",
      border: "1px solid #d1d5db",
      minWidth: "200px",
    }}
  >
    <option value="INR">₹ Indian Rupee (INR)</option>
    <option value="USD">$ US Dollar (USD)</option>
    <option value="EUR">€ Euro (EUR)</option>
    <option value="GBP">£ British Pound (GBP)</option>
  </select>
</div>
            <p>
              Customize your SpendWise preferences.
            </p>
          </section>
        )}
      </main>

      {/* AI Chat Styling */}
      <style>{`
        .sw-ai-chat {
          background: #fff;
          border: 1px solid #e7eaf0;
          border-radius: 18px;
          padding: 22px;
          max-width: 900px;
          display: flex;
          flex-direction: column;
          gap: 16px;
          min-height: 520px;
        }

        .sw-ai-heading {
          display: flex;
          align-items: center;
          gap: 13px;
          border-bottom: 1px solid #edf0f4;
          padding-bottom: 16px;
        }

        .sw-ai-icon {
          background: #eef2ff;
          color: #4f46e5;
          padding: 12px;
          border-radius: 14px;
          display: flex;
        }

        .sw-ai-heading h2 {
          margin: 0 0 5px;
          font-size: 20px;
        }

        .sw-ai-heading p {
          margin: 0;
          color: #6b7280;
          font-size: 13px;
        }

        .sw-ai-messages {
          display: flex;
          flex-direction: column;
          gap: 12px;
          flex: 1;
          overflow-y: auto;
          max-height: 440px;
          padding: 2px;
        }

        .sw-ai-message {
          padding: 12px 15px;
          border-radius: 14px;
          max-width: 85%;
          white-space: pre-wrap;
          overflow-wrap: anywhere;
        }

        .sw-ai-message.assistant {
          background: #f4f6fb;
          align-self: flex-start;
          color: #202938;
        }

        .sw-ai-message.user {
          background: #4f46e5;
          color: white;
          align-self: flex-end;
        }

        .sw-ai-message-label {
          font-size: 11px;
          font-weight: 700;
          opacity: 0.75;
          margin-bottom: 5px;
        }

        .sw-ai-message p {
          margin: 0;
          font-size: 14px;
          line-height: 1.55;
        }

        .sw-ai-form {
          display: flex;
          gap: 10px;
          border: 1px solid #dfe3eb;
          border-radius: 14px;
          padding: 8px;
        }

        .sw-ai-form input {
          flex: 1;
          min-width: 0;
          border: 0;
          outline: none;
          padding: 10px 12px;
          font: inherit;
          background: transparent;
          color: #202938 !important;
          caret-color: #4f46e5;
        }

        .sw-ai-form input::placeholder {
          color: #8a93a3 !important;
          opacity: 1;
        }

        .sw-ai-form input:focus {
          color: #202938 !important;
        }

        .sw-ai-form button {
          display: flex;
          align-items: center;
          gap: 8px;
          border: 0;
          border-radius: 10px;
          background: #4f46e5;
          color: white;
          padding: 10px 15px;
          font-weight: 600;
          cursor: pointer;
        }

        .sw-ai-form button:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .sw-ai-disclaimer {
          font-size: 11px;
          color: #8a93a3;
          margin: 0;
        }

        @media (max-width: 600px) {
          .sw-ai-chat {
            padding: 14px;
          }

          .sw-ai-message {
            max-width: 95%;
          }

          .sw-ai-form button {
            padding: 10px;
          }
        }
      `}</style>
    </div>
  );
}

// Expense List Component
function ExpenseList({
  loading,
  expenses,
  searchTerm,
  setSearchTerm,
  selectedCategory,
  setSelectedCategory,
   currency,
  handleDeleteExpense,
}) {
  return (
    <section className="dashboard-empty">
      <div className="recent-expenses-header">
        <div>
          <h3>
            {loading ? "Loading expenses..." : "Expenses"}
          </h3>

          <p>Track and manage your spending.</p>
        </div>
      </div>

      <div className="expense-controls">
        <div className="expense-search-wrapper">
          <Search size={18} />

          <input
            type="text"
            placeholder="Search expenses..."
            value={searchTerm}
            onChange={(e) =>
              setSearchTerm(e.target.value)
            }
            className="expense-search"
          />
        </div>

        <select
          value={selectedCategory}
          onChange={(e) =>
            setSelectedCategory(e.target.value)
          }
          className="expense-filter"
        >
          {[
            "All",
            "Food",
            "Shopping",
            "Transport",
            "Bills",
            "Entertainment",
            "Healthcare",
            "Education",
            "Travel",
            "Other",
          ].map((item) => (
            <option key={item} value={item}>
              {item === "All"
                ? "All Categories"
                : item}
            </option>
          ))}
        </select>
      </div>

      {!loading && expenses.length === 0 && (
        <div className="no-expenses-found">
          <Search size={28} />
          <p>No expenses found.</p>
          <span>
            Add an expense or adjust your search/category.
          </span>
        </div>
      )}

      {!loading && expenses.length > 0 && (
        <div className="expense-list">
          {expenses.map((expense) => (
            <div
              className="expense-item"
              key={expense.id}
            >
              <div className="expense-item-details">
                <h4>{expense.title}</h4>

                <p>
                  {expense.category} · {expense.expense_date}
                </p>
              </div>

              <div className="expense-item-actions">
                <strong>-{money(expense.amount, currency)}</strong>

                <button
                  type="button"
                  className="delete-expense-button"
                  onClick={() =>
                    handleDeleteExpense(expense.id)
                  }
                  title="Delete expense"
                >
                  <Trash2 size={17} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}