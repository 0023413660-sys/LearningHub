import { useState, useEffect } from "react";
import { Link } from "react-router-dom";

export default function StudentNavbar({
    user,
    onLogout,
    onSearch,
    onToggleSidebar
}) {
    const avatarKey = `learninghub_avatar_${user?.userId ?? user?.id ?? user?.email}`;

    const [avatar, setAvatar] = useState(() =>
        localStorage.getItem(avatarKey) || ""
    );

    const [keyword, setKeyword] = useState("");

    useEffect(() => {

        function updateAvatar() {
            setAvatar(localStorage.getItem(avatarKey) || "");
        }

        window.addEventListener("avatarUpdated", updateAvatar);
        window.addEventListener("storage", updateAvatar);

        return () => {
            window.removeEventListener("avatarUpdated", updateAvatar);
            window.removeEventListener("storage", updateAvatar);
        };

    }, [avatarKey]);

    const handleSearch = (e) => {
        e.preventDefault();

        if (keyword.trim()) {
            onSearch?.(keyword.trim());
        }
    };

    return (
        <header className="student-navbar">

            {/* Logo và menu */}
            <div className="navbar-brand-area">

                <button
                    type="button"
                    className="navbar-icon-btn"
                    onClick={onToggleSidebar}
                    aria-label="Mở menu"
                >
                    <i className="bi bi-list"></i>
                </button>

                <Link
                    to="/student"
                    className="student-logo"
                >
                    <i className="bi bi-mortarboard-fill"></i>
                    LearningHub
                </Link>

            </div>

            {/* Thanh tìm kiếm */}
            <form
                className="student-search"
                onSubmit={handleSearch}
            >
                <i className="bi bi-search"></i>

                <input
                    type="text"
                    placeholder="Tìm kiếm tài liệu, khóa học..."
                    value={keyword}
                    onChange={(e) =>
                        setKeyword(e.target.value)
                    }
                />

                <button type="submit">
                    Tìm kiếm
                </button>

            </form>

            {/* Các chức năng bên phải */}
            <div className="navbar-actions">

                {/* Tin nhắn */}
                <Link
                    to="/student/messages"
                    className="navbar-icon-btn"
                    title="Tin nhắn"
                >
                    <i className="bi bi-chat-dots"></i>
                </Link>

                {/* Thông báo */}
                <Link
                    to="/student/notifications"
                    className="navbar-icon-btn"
                    title="Thông báo"
                >
                    <i className="bi bi-bell"></i>
                </Link>

                {/* Avatar và tài khoản cá nhân */}
                <Link
                    to="/student/profile"
                    className="student-user student-profile-link"
                    title="Xem tài khoản cá nhân"
                >

                    <div className="student-avatar">

                        {avatar ? (
                            <img
                                src={avatar}
                                alt="Ảnh đại diện"
                                className="navbar-avatar-image"
                            />
                        ) : (
                            <i className="bi bi-person-fill"></i>
                        )}

                    </div>

                    <div className="student-user-info">

                        <strong>
                            {user?.fullName || "Sinh viên"}
                        </strong>

                        <small>Sinh viên</small>

                    </div>

                </Link>

                {/* Đăng xuất */}
                <button
                    type="button"
                    className="navbar-icon-btn"
                    onClick={onLogout}
                    title="Đăng xuất"
                >
                    <i className="bi bi-box-arrow-right"></i>
                </button>

            </div>

        </header>
    );
}