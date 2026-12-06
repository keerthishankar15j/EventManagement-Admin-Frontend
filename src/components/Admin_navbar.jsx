
import { NavLink, useNavigate } from "react-router-dom";
import {
  CalendarDays,
  ChartNoAxesCombined,
  LayoutDashboard,
  LogOut,
  MessageSquareText,
  ShieldAlert,
  Ticket,
  UserRoundCheck,
  UsersRound,
} from "lucide-react";
import { clearAdminSession } from "../api/adminAuth";
import "../styles/Admin_navbar.css";

const AdminNavbar = () => {

  const navigate = useNavigate();

  // =====================================================
  // LOGOUT FUNCTION
  // =====================================================
  const handleLogout = () => {

    const confirmLogout = window.confirm(
      "If you are sure you want to log out?"
    );

    if (confirmLogout) {

      clearAdminSession();

      // Go to admin login page
      navigate("/admin-login", { replace: true });
    }

    // If Cancel / No → nothing happens
  };


  return (
    <aside className="admin-sidebar">

      {/* =====================================================
          LOGO
      ===================================================== */}

      <div className="admin-logo">

        <div className="logo-box">
          A
        </div>

        <div className="admin-logo-text">
          <h2>
            Admin<span>Hub</span>
          </h2>

          <p>
            MANAGEMENT PANEL
          </p>
        </div>

      </div>


      {/* =====================================================
          MENU TITLE
      ===================================================== */}

      <div className="menu-title">
        MAIN MENU
      </div>


      {/* =====================================================
          NAVIGATION MENU
      ===================================================== */}

      <nav className="admin-menu">

        {/* DASHBOARD */}
        <NavLink
          to="/admin-dashboard"
          className={({ isActive }) =>
            isActive
              ? "menu-item active"
              : "menu-item"
          }
        >
          <span className="menu-icon">
            <LayoutDashboard aria-hidden="true" />
          </span>

          <span className="menu-text">
            Dashboard
          </span>
        </NavLink>


        {/* EVENTS */}
        <NavLink
          to="/events"
          className={({ isActive }) =>
            isActive
              ? "menu-item active"
              : "menu-item"
          }
        >
          <span className="menu-icon">
            <CalendarDays aria-hidden="true" />
          </span>

          <span className="menu-text">
            Events
          </span>
        </NavLink>


        {/* USERS */}
        <NavLink
          to="/users"
          className={({ isActive }) =>
            isActive
              ? "menu-item active"
              : "menu-item"
          }
        >
          <span className="menu-icon">
            <UsersRound aria-hidden="true" />
          </span>

          <span className="menu-text">
            Users
          </span>
        </NavLink>

        <NavLink
          to="/suspicious-users"
          className={({ isActive }) =>
            isActive
              ? "menu-item active"
              : "menu-item"
          }
        >
          <span className="menu-icon">
            <ShieldAlert aria-hidden="true" />
          </span>

          <span className="menu-text">
            Suspicious Users
          </span>
        </NavLink>


        {/* ORGANIZER REQUESTS */}
        <NavLink
          to="/organizer-requests"
          className={({ isActive }) =>
            isActive
              ? "menu-item active"
              : "menu-item"
          }
        >
          <span className="menu-icon">
            <UserRoundCheck aria-hidden="true" />
          </span>

          <span className="menu-text">
            Organizer Requests
          </span>
        </NavLink>


        {/* MESSAGES */}
        <NavLink
          to="/admin-messages"
          className={({ isActive }) =>
            isActive
              ? "menu-item active"
              : "menu-item"
          }
        >
          <span className="menu-icon">
            <MessageSquareText aria-hidden="true" />
          </span>

          <span className="menu-text">
            Messages
          </span>
        </NavLink>


        {/* BOOKINGS */}
        <NavLink
          to="/bookings"
          className={({ isActive }) =>
            isActive
              ? "menu-item active"
              : "menu-item"
          }
        >
          <span className="menu-icon">
            <Ticket aria-hidden="true" />
          </span>

          <span className="menu-text">
            Bookings
          </span>
        </NavLink>

        <NavLink
          to="/ticket-management"
          className={({ isActive }) =>
            isActive
              ? "menu-item active"
              : "menu-item"
          }
        >
          <span className="menu-icon">
            <ChartNoAxesCombined aria-hidden="true" />
          </span>

          <span className="menu-text">
            Ticket Management
          </span>
        </NavLink>

      </nav>


      {/* =====================================================
          LOGOUT - BOTTOM
      ===================================================== */}

      <button
        type="button"
        className="logout"
        onClick={handleLogout}
      >

        <span className="logout-icon">
          <LogOut aria-hidden="true" />
        </span>

        <span>
          Logout
        </span>

      </button>

    </aside>
  );
};

export default AdminNavbar;
