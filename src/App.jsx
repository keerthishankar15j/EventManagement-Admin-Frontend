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
  const [authState, setAuthState] = useState(
    hasSession ? "checking" : "unauthenticated"
  );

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
      .catch(() => {
        if (active) {
          setAuthState("unauthenticated");
        }
      });

    return () => {
      active = false;
    };
  }, [hasSession]);

  if (authState === "checking") {
    return <div className="admin-auth-check">Checking admin session...</div>;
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