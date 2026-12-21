
import { useState } from "react";
import { supabase } from "../supabase";
import {
  Wallet,
  Mail,
  Lock,
  User,
  ArrowRight,
  Sparkles,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import "./Auth.css";

export default function Auth() {
  const [isLogin, setIsLogin] = useState(true);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) throw error;
      } else {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: name } },
        });

        if (error) throw error;

        setMessage("Account created! Check your email to confirm.");
      }
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-layout">

        <section className="auth-hero">
          <div className="brand">
            <div className="brand-icon">
              <Wallet size={24} />
            </div>
            <span>SpendWise <b>AI</b></span>
          </div>

          <div className="hero-content">
            <div className="hero-tag">
              <Sparkles size={15} />
              AI-Powered Personal Finance
            </div>

            <h1>
              Your money.
              <br />
              <span>Your clarity.</span>
            </h1>

            <p>
              Track spending, understand your habits, and make
              smarter financial decisions with your personal AI assistant.
            </p>

            <div className="hero-features">
              <div>
                <TrendingUp size={20} />
                <span>Smart spending insights</span>
              </div>

              <div>
                <Sparkles size={20} />
                <span>AI-powered recommendations</span>
              </div>

              <div>
                <ShieldCheck size={20} />
                <span>Secure expense management</span>
              </div>
            </div>
          </div>

          <div className="hero-bottom">
            <span>Personal finance, simplified.</span>
            <span>© 2026 SpendWise AI</span>
          </div>
        </section>

        <section className="auth-form-section">
          <div className="auth-form-container">
            <div className="mobile-brand">
              <Wallet size={24} />
              SpendWise AI
            </div>

            <div className="welcome-text">
              <h2>{isLogin ? "Welcome back!" : "Create your account"}</h2>
              <p>
                {isLogin
                  ? "Enter your details to access your dashboard."
                  : "Start your journey toward smarter money management."}
              </p>
            </div>

            <div className="auth-tabs">
              <button
                type="button"
                className={isLogin ? "active" : ""}
                onClick={() => {
                  setIsLogin(true);
                  setMessage("");
                }}
              >
                Sign In
              </button>

              <button
                type="button"
                className={!isLogin ? "active" : ""}
                onClick={() => {
                  setIsLogin(false);
                  setMessage("");
                }}
              >
                Sign Up
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              {!isLogin && (
                <div className="form-group">
                  <label>Full Name</label>
                  <div className="input-wrapper">
                    <User size={18} />
                    <input
                      placeholder="Enter your full name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />
                  </div>
                </div>
              )}

              <div className="form-group">
                <label>Email Address</label>
                <div className="input-wrapper">
                  <Mail size={18} />
                  <input
                    type="email"
                    placeholder="name@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Password</label>
                <div className="input-wrapper">
                  <Lock size={18} />
                  <input
                    type="password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    minLength={6}
                    required
                  />
                </div>
              </div>

              {isLogin && (
                <div className="forgot-password">
                  <button
                    type="button"
                    onClick={async () => {
                      if (!email) {
                        setMessage("Enter your email address first.");
                        return;
                      }

                      const { error } =
                        await supabase.auth.resetPasswordForEmail(email);

                      setMessage(
                        error ? error.message : "Password reset email sent."
                      );
                    }}
                  >
                    Forgot password?
                  </button>
                </div>
              )}

              <button className="submit-button" disabled={loading}>
                {loading
                  ? "Please wait..."
                  : isLogin
                  ? "Sign In to Dashboard"
                  : "Create Account"}

                {!loading && <ArrowRight size={18} />}
              </button>
            </form>

            {message && <div className="auth-message">{message}</div>}

            <div className="security-note">
              <ShieldCheck size={16} />
              Your financial data is protected and secure.
            </div>
          </div>
        </section>

      </div>
    </div>
  );
}
