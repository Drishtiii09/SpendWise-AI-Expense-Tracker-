
import { useEffect, useState } from "react";
import { supabase } from "./supabase";
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import Analytics from "./Analytics";

function App() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activePage, setActivePage] = useState("Dashboard");

  useEffect(() => {
    let mounted = true;

    async function initializeSession() {
      const { data, error } = await supabase.auth.getSession();

      if (error) {
        console.error("Session error:", error.message);
      }

      if (mounted) {
        setSession(data?.session || null);
        setLoading(false);
      }
    }

    initializeSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      if (mounted) {
        setSession(newSession);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  async function handleLogout() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      console.error("Logout error:", error.message);
      alert("Logout failed. Please try again.");
      return;
    }

    setSession(null);
    setActivePage("Dashboard");
  }

  if (loading) {
    return (
      <div style={{ padding: "30px" }}>
        Loading SpendWise AI...
      </div>
    );
  }

  if (!session) {
    return <Auth />;
  }

  return (
    <Dashboard
      activePage={activePage}
      setActivePage={setActivePage}
      handleLogout={handleLogout}
      AnalyticsComponent={Analytics}
    />
  );
}

export default App;
