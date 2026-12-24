import "../styles/admin-users.css";
import { useEffect, useState, useCallback } from "react";
import Swal from "sweetalert2";
import usersApi from "../api/usersApi";
import useAuth from "../contexts/useAuth";


const getData = (response) =>
  response?.data?.data ??
  response?.data ??
  response ??
  {};

const getRole = (user) => {
  const roleId = Number(user.roleId ?? user.roleID);

  if (roleId === 1) return "Admin";
  if (roleId === 3) return "Student";

  return (
    user.roleName ??
    user.role?.roleName ??
    (typeof user.role === "string"
      ? user.role
      : "Chưa xác định")
  );
};

export default function AdminUsers() {
  const { user: currentUser } = useAuth();

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [keyword, setKeyword] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [selectedUser, setSelectedUser] = useState(null);

  const pageSize = 10;

  const loadUsers = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const allUsers = [];
      const seen = new Set();
      let apiPage = 1;

      while (true) {
        const response = await usersApi.getAll({
          page: apiPage,
          pageSize: 10,
        });
        const data = getData(response);
        const list = Array.isArray(data)
          ? data
          : data.items ?? data.users ?? data.data ?? [];

        if (!Array.isArray(list)) {
          throw new Error("Dữ liệu người dùng không hợp lệ.");
        }
        const newUsers = list.filter((item) => {
          if (seen.has(item.userId)) return false;
          seen.add(item.userId);
          return true;
        });
        allUsers.push(...newUsers);
        if (list.length < 10 || newUsers.length === 0) break;
        apiPage += 1;
      }

      setUsers(allUsers);
    } catch (err) {
      console.error(err);
      setError(
        err.response?.data?.message ??
          "Không thể tải danh sách người dùng."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(loadUsers, 0);
    return () => clearTimeout(timer);
  }, [loadUsers]);

  const filteredUsers = users.filter((item) => {
    const search = keyword.trim().toLowerCase();

    const matchKeyword =
      (item.fullName ?? "").toLowerCase().includes(search) ||
      (item.email ?? "").toLowerCase().includes(search);

    const matchRole =
      !roleFilter || getRole(item) === roleFilter;

    const matchStatus =
      !statusFilter ||
      (statusFilter === "active" && item.isActive) ||
      (statusFilter === "inactive" && !item.isActive);

    return matchKeyword && matchRole && matchStatus;
  });

  const totalPages = Math.max(
    1,
    Math.ceil(filteredUsers.length / pageSize)
  );

  const currentPage = Math.min(page, totalPages);

  const displayedUsers = filteredUsers.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  const stats = [
    {
      label: "Tổng người dùng",
      value: users.length,
      icon: "bi-people-fill",
      color: "blue",
    },
    {
      label: "Sinh viên",
      value: users.filter(
        (u) => getRole(u) === "Student"
      ).length,
      icon: "bi-mortarboard-fill",
      color: "purple",
    },
    {
      label: "Đang hoạt động",
      value: users.filter((u) => u.isActive).length,
      icon: "bi-person-check-fill",
      color: "green",
    },
    {
      label: "Đã khóa",
      value: users.filter((u) => !u.isActive).length,
      icon: "bi-person-lock",
      color: "red",
    },
  ];

  const isCurrentUser = (item) =>
    (currentUser?.userId != null &&
      String(item.userId) === String(currentUser.userId)) ||
    (Boolean(currentUser?.email) &&
      String(item.email).toLowerCase() ===
        String(currentUser.email).toLowerCase());

  const handleStatus = async (item) => {
    if (isCurrentUser(item)) return;
    const nextStatus = !item.isActive;

    const result = await Swal.fire({
      title: nextStatus
        ? "Mở khóa tài khoản?"
        : "Khóa tài khoản?",
      text: `Tài khoản: ${item.fullName}`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: nextStatus
        ? "#16a34a"
        : "#dc2626",
      cancelButtonColor: "#64748b",
      confirmButtonText: "Xác nhận",
      cancelButtonText: "Hủy bỏ",
    });

    if (!result.isConfirmed) return;

    try {
      await usersApi.updateStatus(
        item.userId,
        nextStatus
      );

      await Swal.fire({
        icon: "success",
        title: "Thành công!",
        text: nextStatus
          ? "Đã mở khóa tài khoản."
          : "Đã khóa tài khoản.",
        timer: 1600,
        showConfirmButton: false,
      });

      await loadUsers();
    } catch (err) {
      Swal.fire(
        "Thất bại",
        err.response?.data?.message ??
          "Không thể cập nhật tài khoản.",
        "error"
      );
    }
  };

  const handleRole = async (item) => {
    if (isCurrentUser(item)) return;
    const result = await Swal.fire({
      title: "Thay đổi vai trò",
      text: item.fullName,
      input: "select",
      inputOptions: {
        1: "Admin",
        3: "Student",
      },
      inputValue:
        item.roleId ??
        (getRole(item) === "Admin" ? 1 : 3),
      showCancelButton: true,
      confirmButtonText: "Lưu thay đổi",
      cancelButtonText: "Hủy bỏ",
      confirmButtonColor: "#2563eb",
      inputValidator: (value) =>
        !value ? "Vui lòng chọn vai trò!" : undefined,
    });

    if (!result.isConfirmed) return;

    try {
      await usersApi.updateRole(
        item.userId,
        Number(result.value)
      );

      await Swal.fire(
        "Thành công!",
        "Đã cập nhật vai trò người dùng.",
        "success"
      );

      await loadUsers();
    } catch (err) {
      Swal.fire(
        "Thất bại",
        err.response?.data?.message ??
          "Không thể cập nhật vai trò.",
        "error"
      );
    }
  };

  const handleDetail = async (item) => {
    try {
      const response = await usersApi.getById(
        item.userId
      );

      setSelectedUser({
        ...item,
        ...getData(response),
      });
    } catch (err) {
      console.error(err);
      Swal.fire(
        "Không thể tải chi tiết",
        "Đang hiển thị thông tin từ danh sách.",
        "warning"
      );
      setSelectedUser(item);
    }
  };

  const formatDate = (value) => {
    if (!value) return "Chưa cập nhật";

    const date = new Date(value);

    return Number.isNaN(date.getTime())
      ? "Chưa cập nhật"
      : date.toLocaleDateString("vi-VN");
  };

  return (
    <div className="au-page">
      <div className="au-heading">
        <div>
          <h2>Quản lý người dùng</h2>
          <p>
            Quản lý tài khoản và phân quyền hệ thống
            LearningHub.
          </p>
        </div>

        <button
          className="au-refresh"
          onClick={loadUsers}
          disabled={loading}
        >
          <i className="bi bi-arrow-clockwise" />
          Làm mới
        </button>
      </div>

      <div className="au-stats">
        {stats.map((item) => (
          <div className="au-stat-card" key={item.label}>
            <div className={`au-stat-icon ${item.color}`}>
              <i className={`bi ${item.icon}`} />
            </div>

            <div>
              <p>{item.label}</p>
              <h3>{item.value}</h3>
            </div>
          </div>
        ))}
      </div>

      <div className="au-panel">
        <div className="au-panel-title">
          <h5>
            <i className="bi bi-people" />
            Danh sách người dùng
          </h5>

          <span>{filteredUsers.length} tài khoản</span>
        </div>

        <div className="au-filters">
          <div className="au-search">
            <i className="bi bi-search" />

            <input
              placeholder="Tìm theo họ tên hoặc email..."
              value={keyword}
              onChange={(e) => {
                setKeyword(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <select
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Tất cả vai trò</option>
            <option value="Admin">Admin</option>
            <option value="Student">Sinh viên</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Tất cả trạng thái</option>
            <option value="active">Hoạt động</option>
            <option value="inactive">Đã khóa</option>
          </select>

          <button
            className="au-reset"
            onClick={() => {
              setKeyword("");
              setRoleFilter("");
              setStatusFilter("");
              setPage(1);
            }}
          >
            <i className="bi bi-funnel" />
            Đặt lại
          </button>
        </div>

        {error && (
          <div className="alert alert-danger">
            {error}
          </div>
        )}

        {loading ? (
          <div className="au-empty">
            <div className="spinner-border text-primary" />
            <p>Đang tải dữ liệu...</p>
          </div>
        ) : displayedUsers.length === 0 ? (
          <div className="au-empty">
            <i className="bi bi-person-x" />
            <p>Không tìm thấy người dùng.</p>
          </div>
        ) : (
          <div className="au-table-wrap">
            <table className="au-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Người dùng</th>
                  <th>Vai trò</th>
                  <th>Ngày đăng ký</th>
                  <th>Trạng thái</th>
                  <th>Thao tác</th>
                </tr>
              </thead>

              <tbody>
                {displayedUsers.map((item) => (
                  <tr key={item.userId}>
                    <td>#{item.userId}</td>

                    <td>
                      <div className="au-user">
                        <div className="au-avatar">
                          {(item.fullName || "U")
                            .charAt(0)
                            .toUpperCase()}
                        </div>

                        <div>
                          <strong>{item.fullName}</strong>
                          <small>{item.email}</small>
                        </div>
                      </div>
                    </td>

                    <td>
                      <span
                        className={`au-badge ${
                          getRole(item) === "Admin"
                            ? "role-admin"
                            : "role-student"
                        }`}
                      >
                        {getRole(item)}
                      </span>
                    </td>

                    <td>{formatDate(item.createdAt)}</td>

                    <td>
                      <span
                        className={`au-badge ${
                          item.isActive
                            ? "status-active"
                            : "status-inactive"
                        }`}
                      >
                        {item.isActive
                          ? "Hoạt động"
                          : "Đã khóa"}
                      </span>
                    </td>

                    <td>
                      <div className="au-actions">
                        <button
                          className="au-action view"
                          title="Xem chi tiết"
                          onClick={() => handleDetail(item)}
                        >
                          <i className="bi bi-eye" />
                        </button>

                        <button
                          className="au-action edit"
                          title="Thay đổi vai trò"
                          disabled={isCurrentUser(item)}
                          onClick={() => handleRole(item)}
                        >
                          <i className="bi bi-pencil-square" />
                        </button>

                        <button
                          className={`au-action ${
                            item.isActive ? "lock" : "unlock"
                          }`}
                          title={
                            item.isActive
                              ? "Khóa tài khoản"
                              : "Mở khóa tài khoản"
                          }
                          disabled={isCurrentUser(item)}
                          onClick={() => handleStatus(item)}
                        >
                          <i
                            className={`bi ${
                              item.isActive
                                ? "bi-lock"
                                : "bi-unlock"
                            }`}
                          />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="au-pagination">
          <span>
            Tổng cộng {filteredUsers.length} người dùng
          </span>

          <div>
            <button
              disabled={currentPage === 1}
              onClick={() => setPage(currentPage - 1)}
            >
              <i className="bi bi-chevron-left" />
            </button>

            <button className="current">
              {currentPage} / {totalPages}
            </button>

            <button
              disabled={currentPage >= totalPages}
              onClick={() => setPage(currentPage + 1)}
            >
              <i className="bi bi-chevron-right" />
            </button>
          </div>
        </div>
      </div>

      {selectedUser && (
        <div
          className="au-modal-overlay"
          onClick={() => setSelectedUser(null)}
        >
          <div
            className="au-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Thông tin người dùng"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="au-modal-header">
              <h5>Thông tin người dùng</h5>

              <button
                onClick={() => setSelectedUser(null)}
              >
                <i className="bi bi-x-lg" />
              </button>
            </div>

            <div className="au-modal-profile">
              <div className="au-large-avatar">
                {(selectedUser.fullName || "U")
                  .charAt(0)
                  .toUpperCase()}
              </div>

              <h4>{selectedUser.fullName}</h4>
              <p>{selectedUser.email}</p>
            </div>

            <div className="au-detail-row">
              <span>Mã người dùng</span>
              <strong>#{selectedUser.userId}</strong>
            </div>

            <div className="au-detail-row">
              <span>Vai trò</span>
              <strong>{getRole(selectedUser)}</strong>
            </div>

            <div className="au-detail-row">
              <span>Trạng thái</span>
              <strong>
                {selectedUser.isActive
                  ? "Hoạt động"
                  : "Đã khóa"}
              </strong>
            </div>

            <div className="au-detail-row">
              <span>Ngày đăng ký</span>
              <strong>
                {formatDate(selectedUser.createdAt)}
              </strong>
            </div>

            <button
              className="au-close"
              onClick={() => setSelectedUser(null)}
            >
              Đóng
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
