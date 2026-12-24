import { useState } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import useAuth from "../contexts/useAuth";
import StudentNavbar from "../components/StudentNavbar";
import StudentSidebar from "../components/StudentSidebar";
import "../styles/student.css";

export default function StudentLayout() {

    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const [sidebarOpen, setSidebarOpen] = useState(true);

    // Xử lý đăng xuất
    const handleLogout = async () => {
        await logout();
        navigate("/login", { replace: true });
    };

    // Xử lý đóng mở Sidebar
    const handleToggleSidebar = () => {
        setSidebarOpen((prev) => !prev);
    };

    // Xử lý tìm kiếm
    const handleSearch = (keyword) => {
        if (!keyword.trim()) return;

        navigate(
            `/student/search?keyword=${encodeURIComponent(keyword)}`
        );
    };

    return (
        <div className="student-layout">

            {/* Thanh điều hướng */}
            <StudentNavbar
                user={user}
                onLogout={handleLogout}
                onSearch={handleSearch}
                onToggleSidebar={handleToggleSidebar}
            />

            <div className="student-layout-body">

                {/* Menu bên trái */}
                <StudentSidebar
                    isOpen={sidebarOpen}
                    onLogout={handleLogout}
                />

                {/* Nội dung chính */}
                <main className="student-main">

                    <Outlet />

                </main>

            </div>

        </div>
    );
}
