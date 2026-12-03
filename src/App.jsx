import { useEffect, useState } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  Outlet,
} from "react-router-dom";
import adminApi, { ADMIN_API_URL } from "./api/axiosConfig";

import AdminLogin from "./components/AdminLogin";
import AdminNavbar from "./components/Admin_navbar";
import AdminDashboard from "./components/Admin_dashboard";
import AdminEvents from "./components/Admin_Events";
import EditEvent from "./components/EditEvent";
import AddEvent from "./components/AddEvent";
import EventDetails from "./components/EventDetails";
import AdminMessages from "./components/AdminMessages";
import AdminOrganizerRequests from "./components/AdminOrganizerRequests";
import Bookings from "./components/Bookings";
import {
  clearAdminSession,
  getAdminDetails,
  hasAdminSession,
} from "./api/adminAuth";

// =====================================================
// USERS
// =====================================================

import Userlogin from "./components/Userslogin";

// =====================================================
// ADMIN LAYOUT
// =====================================================

const AdminLayout = () => {
  const [hasSession] = useState(() => hasAdminSession());
  const [validationAttempt, setValidationAttempt] = useState(0);
  const [authState, setAuthState] = useState(
    hasSession ? "checking" : "unauthenticated"
  );
  const [authError, setAuthError] = useState("");

  useEffect(() => {
    if (!hasSession) {
      return undefined;
    }

    const storedAdmin = getAdminDetails();
    let active = true;

    adminApi
      .get(`${ADMIN_API_URL.replace(/\/+$/, "")}/admin/session`)
      .then(({ data }) => {
        const verifiedAdmin = data?.admin;
        const matchesStoredAdmin =
          data?.success === true &&
          verifiedAdmin?.role === "admin" &&
          String(verifiedAdmin?.id ?? verifiedAdmin?._id ?? "") ===
            String(storedAdmin?.id ?? storedAdmin?._id ?? "") &&
          verifiedAdmin?.email === storedAdmin?.email;

        if (!matchesStoredAdmin) {
          clearAdminSession();
        }

        if (active) {
          setAuthState(
            matchesStoredAdmin ? "authenticated" : "unauthenticated"
          );
        }
      })
      .catch((error) => {
        if (!active) {
          return;
        }

        const status = error.response?.status;

        if (status === 401 || status === 403) {
          clearAdminSession();
          setAuthState("unauthenticated");
          return;
        }

        setAuthError(
          status === 503
            ? "The Admin Backend session service is temporarily unavailable (503). Your saved session has been kept. Please try again shortly."
            : status >= 500
              ? `The Admin Backend could not verify your session (${status}). Your saved session has been kept. Please try again shortly.`
              : !error.response
                ? "Unable to reach the Admin Backend to verify your session. Your saved session has been kept. Check your connection and try again."
                : `The Admin Backend returned HTTP ${status} while verifying your session. Your saved session has been kept. Please try again.`
        );
        setAuthState("unavailable");
      });

    return () => {
      active = false;
    };
  }, [hasSession, validationAttempt]);

  if (authState === "checking") {
    return <div className="admin-auth-check">Checking admin session...</div>;
  }

  if (authState === "unavailable") {
    return (
      <div className="admin-login-page">
        <main className="admin-login-card admin-session-card">
          <div className="admin-icon" aria-hidden="true">!</div>
          <h1>Session verification unavailable</h1>
          <p className="admin-subtitle" role="alert" aria-live="polite">
            {authError}
          </p>
          <button
            type="button"
            className="admin-login-btn"
            onClick={() => {
              setAuthError("");
              setAuthState("checking");
              setValidationAttempt((attempt) => attempt + 1);
            }}
          >
            RETRY SESSION CHECK
          </button>
        </main>
      </div>
    );
  }

  if (authState === "unauthenticated") {
    return <Navigate to="/admin-login" replace />;
  }

  return (
    <div className="admin-layout">

      {/* SIDEBAR */}
      <AdminNavbar />

      {/* PAGE CONTENT */}
      <div className="admin-page-content">
        <Outlet />
      </div>

    </div>
  );
};

// =====================================================
// APP
// =====================================================

function App() {
  return (
    <BrowserRouter>

      <Routes>

        {/* =================================================
            LOGIN PAGE
        ================================================= */}

        <Route
          path="/admin-login"
          element={<AdminLogin />}
        />

        {/* =================================================
            ADMIN LAYOUT
        ================================================= */}

        <Route element={<AdminLayout />}>

          {/* =================================================
              DASHBOARD
          ================================================= */}

          <Route
            path="/dashboard"
            element={<AdminDashboard />}
          />

          {/* =================================================
              ADMIN DASHBOARD
          ================================================= */}

          <Route
            path="/admin-dashboard"
            element={<AdminDashboard />}
          />

          {/* =================================================
              EVENTS
          ================================================= */}

          <Route
            path="/events"
            element={<AdminEvents />}
          />

          {/* =================================================
              ADD EVENT
          ================================================= */}

          <Route
            path="/events/add"
            element={<AddEvent />}
          />

          {/* =================================================
              EVENT DETAILS
          ================================================= */}

          <Route
            path="/events/details/:id"
            element={<EventDetails />}
          />

          {/* =================================================
              EDIT EVENT
          ================================================= */}

          <Route
            path="/events/edit/:id"
            element={<EditEvent />}
          />

          {/* =================================================
              USERS / LOGIN ACTIVITY
          ================================================= */}

          <Route
            path="/users"
            element={<Userlogin />}
          />

          {/* =================================================
              MESSAGES
          ================================================= */}

          <Route
            path="/admin-messages"
            element={<AdminMessages />}
          />

          {/* =================================================
              ORGANIZER REQUESTS
          ================================================= */}

          <Route
            path="/organizer-requests"
            element={<AdminOrganizerRequests />}
          />

          {/* =================================================
              BOOKINGS
          ================================================= */}

          <Route
            path="/bookings"
            element={<Bookings />}
          />

        </Route>

        {/* =================================================
            FIRST OPEN → LOGIN
        ================================================= */}

        <Route
          path="/"
          element={
            <Navigate
              to="/admin-login"
              replace
            />
          }
        />

        {/* =================================================
            UNKNOWN URL → LOGIN
        ================================================= */}

        <Route
          path="*"
          element={
            <Navigate
              to="/admin-login"
              replace
            />
          }
        />

      </Routes>

    </BrowserRouter>
  );
}

export default App;