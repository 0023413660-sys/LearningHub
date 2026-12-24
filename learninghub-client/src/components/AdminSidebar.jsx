
import { NavLink } from "react-router-dom";

const menuItems = [
  {
    name: "Tổng quan",
    path: "/admin",
    icon: "bi-speedometer2",
  },
  {
    name: "Quản lý người dùng",
    path: "/admin/users",
    icon: "bi-people",
  },
  {
    name: "Quản lý tài liệu",
    path: "/admin/documents",
    icon: "bi-file-earmark-text",
  },
  {
    name: "Xét duyệt tài liệu",
    path: "/admin/pending-documents",
    icon: "bi-file-earmark-check",
  },
  {
    name: "Quản lý môn học",
    path: "/admin/subjects",
    icon: "bi-book",
  },
  {
    name: "Quản lý danh mục",
    path: "/admin/categories",
    icon: "bi-folder",
  },
  {
    name: "Quản lý khóa học",
    path: "/admin/courses",
    icon: "bi-mortarboard",
  },
  {
    name: "Quản lý bài giảng",
    path: "/admin/lessons",
    icon: "bi-play-circle",
  },
  {
    name: "Quản lý bình luận",
    path: "/admin/comments",
    icon: "bi-chat-dots",
  },
  {
    name: "Báo cáo vi phạm",
    path: "/admin/reports",
    icon: "bi-flag",
  },
  {
    name: "Lịch sử tải xuống",
    path: "/admin/downloads",
    icon: "bi-download",
  },
  {
    name: "Tin nhắn",
    path: "/admin/messages",
    icon: "bi-envelope",
  },
  {
    name: "Thông báo",
    path: "/admin/notifications",
    icon: "bi-bell",
  },
  {
    name: "Nhập xuất Excel",
    path: "/admin/excel",
    icon: "bi-file-earmark-excel",
  },
  {
    name: "Tài khoản cá nhân",
    path: "/admin/profile",
    icon: "bi-person-circle",
  },
  {
    title: "Quản lý bình luận",
    path: "/admin/comments",
    icon: "💬"
}
];

export default function AdminSidebar({ isOpen, onLogout }) {
  return (
    <aside
      className={`admin-sidebar ${isOpen ? "" : "collapsed"}`}
    >
      <div className="admin-sidebar-heading">
        QUẢN TRỊ HỆ THỐNG
      </div>

      <nav className="admin-menu">
        {menuItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === "/admin"}
            className={({ isActive }) =>
              `admin-menu-link ${isActive ? "active" : ""}`
            }
            title={item.name}
          >
            <i className={`bi ${item.icon}`}></i>
            <span>{item.name}</span>
          </NavLink>
        ))}
      </nav>

      <div className="admin-sidebar-footer">
        <button
          className="admin-logout"
          onClick={onLogout}
        >
          <i className="bi bi-box-arrow-right"></i>
          <span>Đăng xuất</span>
        </button>

        <small>© 2026 LearningHub</small>
      </div>
    </aside>
  );
}
