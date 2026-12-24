import { NavLink } from "react-router-dom";

const menuItems = [
    {
        name: "Trang chủ",
        icon: "bi-house-door",
        path: "/student"
    },
    {
        name: "Kho tài liệu",
        icon: "bi-folder2-open",
        path: "/student/documents"
    },
    {
        name: "Tải lên tài liệu",
        icon: "bi-cloud-arrow-up",
        path: "/student/upload"
    },
    {
        name: "Khóa học trực tuyến",
        icon: "bi-mortarboard",
        path: "/student/courses"
    },
    {
        name: "Khóa học của tôi",
        icon: "bi-book",
        path: "/student/my-courses"
    },
    {
        name: "Tài liệu yêu thích",
        icon: "bi-heart",
        path: "/student/favorites"
    },
    {
        name: "Lịch sử tải xuống",
        icon: "bi-clock-history",
        path: "/student/downloads"
    },
    {
        name: "Tài liệu của tôi",
        icon: "bi-file-earmark-text",
        path: "/student/my-documents"
    },
    {
        name: "Tin nhắn",
        icon: "bi-chat-dots",
        path: "/student/messages"
    },
    {
        name: "Thông báo",
        icon: "bi-bell",
        path: "/student/notifications"
    },
    {
        name: "Tài khoản cá nhân",
        icon: "bi-person-gear",
        path: "/student/profile"
    }
];

export default function StudentSidebar({
    onLogout,
    isOpen = true
}) {
    return (
        <aside
            className={`student-sidebar ${
                isOpen ? "" : "sidebar-hidden"
            }`}
        >

            <div className="sidebar-heading">
                KHÔNG GIAN HỌC TẬP
            </div>

            <nav className="sidebar-menu">

                {menuItems.map((item) => (
                    <NavLink
                        key={item.path}
                        to={item.path}
                        end={item.path === "/student"}
                        className={({ isActive }) =>
                            `sidebar-link ${
                                isActive ? "active" : ""
                            }`
                        }
                    >
                        <i className={`bi ${item.icon}`}></i>

                        <span>{item.name}</span>

                    </NavLink>
                ))}

            </nav>

            <div className="sidebar-bottom">

                <button
                    type="button"
                    className="sidebar-logout"
                    onClick={onLogout}
                >
                    <i className="bi bi-box-arrow-right"></i>
                    Đăng xuất
                </button>

                <small>© LearningHub 2026</small>

            </div>

        </aside>
    );
}