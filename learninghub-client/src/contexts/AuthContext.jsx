
import { createContext, useEffect, useState } from "react";
import authApi from "../api/authApi";

const AuthContext = createContext(null);

// Chuẩn hóa thông tin người dùng
const normalizeUser = (data) => {
    const u = data?.user ?? data?.data ?? data;

    if (!u) return null;

    return {
        userId: u.userId ?? u.id ?? u.UserId,
        fullName: u.fullName ?? u.name ?? u.FullName ?? "",
        email: u.email ?? u.Email ?? "",
        role: u.role ?? u.roleName ?? u.Role ?? ""
    };
};

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    // Kiểm tra phiên đăng nhập khi mở website
    useEffect(() => {
        let active = true;

        const checkAuth = async () => {
            const token = localStorage.getItem("token");

            try {
                if (token) {
                    const response = await authApi.getCurrentUser();

                    const userInfo = normalizeUser(response);

                    if (!userInfo || !userInfo.role) {
                        throw new Error("Thông tin tài khoản không hợp lệ");
                    }

                    if (active) {
                        setUser(userInfo);

                        localStorage.setItem(
                            "user",
                            JSON.stringify(userInfo)
                        );
                    }
                } else {
                    if (active) {
                        setUser(null);
                    }
                }
            } catch (error) {
                console.error("Lỗi kiểm tra đăng nhập:", error);

                localStorage.removeItem("token");
                localStorage.removeItem("user");

                if (active) {
                    setUser(null);
                }
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        };

        checkAuth();

        return () => {
            active = false;
        };
    }, []);

    // Đăng nhập
    const login = async (email, password) => {
        const response = await authApi.login({
            email: email.trim(),
            password
        });

        const data = response?.data ?? response;

        if (!data?.token) {
            throw new Error(
                data?.message || "Backend không trả về JWT Token"
            );
        }

        const userInfo = normalizeUser(data);

        if (!userInfo || !userInfo.userId || !userInfo.role) {
            throw new Error("Thông tin tài khoản không đầy đủ");
        }

        // Lưu JWT Token
        localStorage.setItem("token", data.token);

        // Lưu thông tin người dùng
        localStorage.setItem(
            "user",
            JSON.stringify(userInfo)
        );

        setUser(userInfo);

        return userInfo;
    };

    // Đăng ký tài khoản
    const register = async (data) => {
        return await authApi.register(data);
    };

    // Đăng xuất
    const logout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");

        setUser(null);
    };

    // Chuẩn hóa quyền người dùng
    const normalizedRole = String(user?.role || "")
        .trim()
        .toLowerCase();

    // Dữ liệu cung cấp cho toàn ứng dụng
    const value = {
        user,
        loading,
        login,
        register,
        logout,

        isAuthenticated: !!user,
        isAdmin: normalizedRole === "admin",
        isStudent: normalizedRole === "student"
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
}

export default AuthContext;
