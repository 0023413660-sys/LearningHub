
import { useState } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import Swal from "sweetalert2";

import useAuth from "../contexts/useAuth";
import AdminNavbar from "../components/AdminNavbar";
import AdminSidebar from "../components/AdminSidebar";

import "../styles/admin.css";

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [isOpen, setIsOpen] = useState(true);

  const handleLogout = async () => {
    const result = await Swal.fire({
      title: "Xác nhận đăng xuất",
      text: "Bạn có muốn đăng xuất khỏi hệ thống không?",
      icon: "question",
      showCancelButton: true,
      confirmButtonColor: "#2563eb",
      cancelButtonColor: "#64748b",
      confirmButtonText: "Đăng xuất",
      cancelButtonText: "Hủy",
      reverseButtons: true,
    });

    if (result.isConfirmed) {
      await logout();
      navigate("/login", { replace: true });
    }
  };

  return (
    <div className="admin-layout">
      <AdminNavbar
        user={user}
        onToggleSidebar={() => setIsOpen(!isOpen)}
        onLogout={handleLogout}
      />

      <div className="admin-body">
        <AdminSidebar
          isOpen={isOpen}
          onLogout={handleLogout}
        />

        <main className="admin-main">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
