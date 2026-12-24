
import { Navigate, Outlet } from "react-router-dom";
import useAuth from "../contexts/useAuth";

export default function ProtectedRoute({ roles }) {
    const { user, loading, isAuthenticated } = useAuth();

    if (loading) {
        return <div>Đang tải...</div>;
    }

    if (!isAuthenticated || !user) {
        return <Navigate to="/login" replace />;
    }

    // Lấy quyền người dùng
    const userRole = String(
        user.role ?? user.roleName ?? ""
    ).trim().toLowerCase();

    // Kiểm tra quyền truy cập
    if (
        roles &&
        !roles.some(
            role => role.trim().toLowerCase() === userRole
        )
    ) {
        return <Navigate to="/403" replace />;
    }

    return <Outlet />;
}
