
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

const API_ORIGIN = (
    import.meta.env.VITE_API_BASE_URL || "https://localhost:7011/api"
).replace(/\/api\/?$/, "").replace(/\/$/, "");

const ADMIN_AVATAR_KEY = "learninghub_avatar_admin";

function getAvatarUrl(path) {
    if (!path) return "";

    const value = String(path).trim();

    if (!value) return "";

    if (/^(https?:|data:|blob:)/i.test(value)) {
        return value;
    }

    const cleanPath = value
        .replace(/\\/g, "/")
        .replace(/^\/+/, "")
        .replace(/^wwwroot\//i, "");

    return `${API_ORIGIN}/${cleanPath}`;
}

function getUserId(user) {
    return (
        user?.userId ??
        user?.UserId ??
        user?.id ??
        user?.Id ??
        user?.email ??
        user?.Email ??
        "admin"
    );
}

function getSavedAvatar(user) {
    try {
        const userId = getUserId(user);
        const accountKey = `learninghub_avatar_${userId}`;

        // Ưu tiên ảnh đã lưu theo tài khoản Admin
        const savedAvatar =
            localStorage.getItem(accountKey) ||
            localStorage.getItem(ADMIN_AVATAR_KEY);

        if (savedAvatar) {
            return getAvatarUrl(savedAvatar);
        }

        // Lấy ảnh từ thông tin đăng nhập
        const savedUser = JSON.parse(
            localStorage.getItem("user") || "{}"
        );

        return getAvatarUrl(
            user?.avatar ||
            user?.Avatar ||
            savedUser?.avatar ||
            savedUser?.Avatar ||
            ""
        );
    } catch (error) {
        console.error("Lỗi lấy avatar Admin:", error);
        return "";
    }
}

export default function AdminNavbar({
    user,
    onToggleSidebar,
    onLogout
}) {
    const avatarKey = `learninghub_avatar_${getUserId(user)}`;

    const [avatarVersion, setAvatarVersion] = useState(0);
    const [imageError, setImageError] = useState(false);

    // Lấy avatar từ localStorage hoặc tài khoản
    const avatar = getSavedAvatar(user);

    // Lắng nghe khi đổi avatar
    useEffect(() => {
        const updateAvatar = (event) => {
            const newAvatar = event?.detail?.avatar;

            if (newAvatar !== undefined) {
                if (newAvatar) {
                    const avatarUrl = getAvatarUrl(newAvatar);

                    localStorage.setItem(
                        ADMIN_AVATAR_KEY,
                        avatarUrl
                    );

                    localStorage.setItem(
                        avatarKey,
                        avatarUrl
                    );
                } else {
                    localStorage.removeItem(ADMIN_AVATAR_KEY);
                    localStorage.removeItem(avatarKey);
                }
            }

            setImageError(false);
            setAvatarVersion(prev => prev + 1);
        };

        window.addEventListener(
            "avatarUpdated",
            updateAvatar
        );

        window.addEventListener(
            "storage",
            updateAvatar
        );

        return () => {
            window.removeEventListener(
                "avatarUpdated",
                updateAvatar
            );

            window.removeEventListener(
                "storage",
                updateAvatar
            );
        };
    }, [avatarKey]);

    return (
        <header className="admin-navbar">

            {/* Logo và menu */}
            <div className="admin-brand">

                <button
                    type="button"
                    className="admin-icon-button"
                    onClick={onToggleSidebar}
                    title="Ẩn/hiện menu"
                >
                    <i className="bi bi-list"></i>
                </button>

                <Link
                    to="/admin"
                    className="admin-logo"
                >
                    <i className="bi bi-mortarboard-fill"></i>
                    <span>LearningHub</span>
                    <small>ADMIN</small>
                </Link>

            </div>

            {/* Chức năng bên phải */}
            <div className="admin-navbar-actions">

                {/* Tin nhắn */}
                <Link
                    to="/admin/messages"
                    className="admin-icon-button"
                    title="Tin nhắn"
                >
                    <i className="bi bi-envelope"></i>
                </Link>

                {/* Thông báo */}
                <Link
                    to="/admin/notifications"
                    className="admin-icon-button"
                    title="Thông báo"
                >
                    <i className="bi bi-bell"></i>
                </Link>

                {/* Tài khoản Admin */}
                <Link
                    to="/admin/profile"
                    className="admin-user"
                    title="Tài khoản cá nhân"
                >

                    <div className="admin-avatar">

                        {avatar && !imageError ? (
                            <img
                                key={`${avatar}-${avatarVersion}`}
                                src={avatar}
                                alt="Avatar Admin"
                                className="admin-navbar-avatar-image"
                                onError={() => {
                                    setImageError(true);
                                }}
                            />
                        ) : (
                            <i className="bi bi-person-fill"></i>
                        )}

                    </div>

                    <div className="admin-user-info">

                        <strong>
                            {user?.fullName ||
                             user?.FullName ||
                             "Quản trị viên"}
                        </strong>

                        <small>Administrator</small>

                    </div>

                </Link>

                {/* Đăng xuất */}
                <button
                    type="button"
                    className="admin-icon-button"
                    onClick={onLogout}
                    title="Đăng xuất"
                >
                    <i className="bi bi-box-arrow-right"></i>
                </button>

            </div>

        </header>
    );
}
