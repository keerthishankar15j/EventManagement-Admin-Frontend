import { useEffect, useState } from "react";
import axios from "axios";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  Outlet,
} from "react-router-dom";
import { ADMIN_API_URL } from "./api/axiosConfig";
import {
  clearAdminSession,
  getAdminDetails,
  hasAdminSession,
} from "./api/adminAuth";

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

// =====================================================
// USERS
// =====================================================

import Userlogin from "./components/Userslogin";

// =====================================================
// ADMIN LAYOUT
// =====================================================

const AdminLayout = () => {
  const [authState, setAuthState] = useState(() =>
    hasAdminSession() ? "checking" : "unauthenticated"
  );

  useEffect(() => {
    if (authState !== "checking") {
      return undefined;
    }

    const storedAdmin = getAdminDetails();
    let active = true;

    axios
      .get(`${ADMIN_API_URL.replace(/\/+$/, "")}/admin/session`)
      .then(({ data }) => {
        const verifiedAdmin = data?.admin;
        const verifiedId = verifiedAdmin?.id ?? verifiedAdmin?._id;
        const isAuthenticated =
          data?.success === true &&
          String(verifiedId || "") === storedAdmin?.id &&
          verifiedAdmin?.email === storedAdmin?.email &&
          verifiedAdmin?.role === "admin";

        if (!isAuthenticated) {
          clearAdminSession();
        }

        if (active) {
          setAuthState(
            isAuthenticated ? "authenticated" : "unauthenticated"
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
  }, [authState]);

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