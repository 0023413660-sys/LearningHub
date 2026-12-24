import "../styles/dashboard.css";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";

import dashboardApi from "../api/dashboardApi";
import useAuth from "../contexts/useAuth";
import "../styles/dashboard.css";



const formatNumber = (value) =>
  value == null ? "—" : Number(value).toLocaleString("vi-VN");

const getData = (response) =>
  response?.data?.data ??
  response?.data ??
  response ??
  {};

const getList = (response) => {
  const data = getData(response);
  if (Array.isArray(data)) return data;
  return data.items ?? data.results ?? [];
};

export default function AdminHome() {
  const { user } = useAuth();

  const [overview, setOverview] = useState({});
  const [monthly, setMonthly] = useState([]);
  const [documentStatus, setDocumentStatus] = useState([]);
  const [recentUsers, setRecentUsers] = useState([]);
  const [pendingDocuments, setPendingDocuments] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = async () => {
    setLoading(true);
    setError("");

    try {
      const results = await Promise.allSettled([
        dashboardApi.getOverview(),
        dashboardApi.getMonthlyStatistics(),
        dashboardApi.getDocumentStatus(),
        dashboardApi.getRecentUsers(),
        dashboardApi.getPendingDocuments(),
      ]);

      if (results[0].status === "fulfilled") {
        setOverview(getData(results[0].value));
      }

      if (results[1].status === "fulfilled") {
        setMonthly(getList(results[1].value));
      }

      if (results[2].status === "fulfilled") {
        setDocumentStatus(getList(results[2].value));
      }

      if (results[3].status === "fulfilled") {
        setRecentUsers(getList(results[3].value));
      }

      if (results[4].status === "fulfilled") {
        setPendingDocuments(getList(results[4].value));
      }

      if (results.some((item) => item.status === "rejected")) {
        setError("Một số dữ liệu thống kê chưa tải được.");
        console.error("Dashboard API:", results);
      }
    } catch (err) {
      console.error(err);
      setError("Không thể tải dữ liệu Dashboard.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
  const timer = setTimeout(() => {
    loadDashboard();
  }, 0);

  return () => clearTimeout(timer);
}, []);

  const stats = [
    {
      title: "Tổng người dùng",
      value: overview.totalUsers,
      icon: "bi-people-fill",
      color: "#2563eb",
      path: "/admin/users",
    },
    {
      title: "Tổng sinh viên",
      value: overview.totalStudents,
      icon: "bi-person-badge-fill",
      color: "#0891b2",
      path: "/admin/users",
    },
    {
      title: "Tổng tài liệu",
      value: overview.totalDocuments,
      icon: "bi-file-earmark-text-fill",
      color: "#16a34a",
      path: "/admin/documents",
    },
    {
      title: "Tài liệu chờ duyệt",
      value: overview.pendingDocuments ?? overview.totalPendingDocuments,
      icon: "bi-hourglass-split",
      color: "#d97706",
      path: "/admin/pending-documents",
    },
    {
      title: "Tổng khóa học",
      value: overview.totalCourses,
      icon: "bi-mortarboard-fill",
      color: "#9333ea",
      path: "/admin/courses",
    },
    {
      title: "Tổng bài giảng",
      value: overview.totalLessons,
      icon: "bi-play-circle-fill",
      color: "#db2777",
      path: "/admin/lessons",
    },
    {
      title: "Lượt tải xuống",
      value: overview.totalDownloads,
      icon: "bi-cloud-arrow-down-fill",
      color: "#ea580c",
      path: "/admin/downloads",
    },
    {
      title: "Tổng môn học",
      value: overview.totalSubjects,
      icon: "bi-book-fill",
      color: "#0d9488",
      path: "/admin/subjects",
    },
  ];

  const monthlyData = monthly.map((item) => ({
    month: item.monthName ?? `T${item.month}`,
    users: item.users ?? item.totalUsers ?? item.newUsers,
    documents: item.documents ?? item.totalDocuments ?? item.newDocuments,
    downloads: item.downloads ?? item.totalDownloads,
  }));

  const statusNames = {
    Approved: "Đã duyệt",
    Pending: "Chờ duyệt",
    Rejected: "Từ chối",
    Deleted: "Đã xóa",
  };

  const pieData = documentStatus
    .map((item) => ({
      name: statusNames[item.status] ?? item.status ?? item.name,
      value: Number(item.count ?? item.total ?? item.value ?? 0),
    }))
    .filter((item) => item.value > 0);

  const today = new Date().toLocaleDateString("vi-VN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="dashboard-page">
      <div className="dashboard-heading">
        <div>
          <h2>Tổng quan hệ thống</h2>
          <p>Quản lý và theo dõi hoạt động LearningHub</p>
        </div>

        <button
          className="dashboard-refresh"
          onClick={loadDashboard}
          disabled={loading}
        >
          <i className="bi bi-arrow-clockwise"></i>
          {loading ? "Đang tải..." : "Làm mới"}
        </button>
      </div>

      <div className="dashboard-welcome">
        <div>
          <span className="dashboard-date">
            <i className="bi bi-calendar3"></i> {today}
          </span>

          <h2>Xin chào, {user?.fullName || "Admin"}!</h2>

          <p>
            Chào mừng bạn đến với hệ thống quản trị LearningHub.
            Theo dõi tài liệu, khóa học và hoạt động của người dùng.
          </p>
        </div>

        <i className="bi bi-mortarboard-fill welcome-icon"></i>
      </div>

      {error && (
        <div className="alert alert-warning mt-3">
          <i className="bi bi-exclamation-triangle me-2"></i>
          {error}
        </div>
      )}

      {loading ? (
        <div className="dashboard-loading">
          <div className="spinner-border text-primary"></div>
          <p>Đang tải dữ liệu thống kê...</p>
        </div>
      ) : (
        <>
          <div className="dashboard-stats">
            {stats.map((item) => (
              <div className="dashboard-stat-card" key={item.title}>
                <div
                  className="dashboard-stat-icon"
                  style={{
                    color: item.color,
                    backgroundColor: `${item.color}15`,
                  }}
                >
                  <i className={`bi ${item.icon}`}></i>
                </div>

                <div className="dashboard-stat-info">
                  <p>{item.title}</p>
                  <h3>{formatNumber(item.value)}</h3>
                </div>
              </div>
            ))}
          </div>

          <div className="dashboard-charts">
            <section className="dashboard-panel">
              <div className="dashboard-panel-heading">
                <h5>
                  <i className="bi bi-bar-chart-fill"></i>
                  Thống kê hoạt động
                </h5>
                <small>Theo tháng</small>
              </div>

              {monthlyData.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={monthlyData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="month" />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Legend />

                    <Bar
                      dataKey="users"
                      name="Người dùng"
                      fill="#2563eb"
                      radius={[5, 5, 0, 0]}
                    />

                    <Bar
                      dataKey="documents"
                      name="Tài liệu"
                      fill="#22c55e"
                      radius={[5, 5, 0, 0]}
                    />

                    <Bar
                      dataKey="downloads"
                      name="Lượt tải"
                      fill="#f59e0b"
                      radius={[5, 5, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="dashboard-empty">
                  Chưa có dữ liệu thống kê theo tháng
                </div>
              )}
            </section>

            <section className="dashboard-panel">
              <div className="dashboard-panel-heading">
                <h5>
                  <i className="bi bi-pie-chart-fill"></i>
                  Trạng thái tài liệu
                </h5>
              </div>

              {pieData.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={pieData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="45%"
                      innerRadius={60}
                      outerRadius={95}
                      paddingAngle={3}
                    >
                      {pieData.map((item, index) => (
                        <Cell
                          key={index}
                          fill={
  item.name === "Đã duyệt"
    ? "#22c55e"
    : item.name === "Chờ duyệt"
    ? "#f59e0b"
    : item.name === "Từ chối"
    ? "#ef4444"
    : "#94a3b8"
}
                        />
                      ))}
                    </Pie>

                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="dashboard-empty">
                  Chưa có dữ liệu trạng thái tài liệu
                </div>
              )}
            </section>
          </div>

          <div className="dashboard-tables">
            <section className="dashboard-panel">
              <div className="dashboard-panel-heading">
                <h5>
                  <i className="bi bi-people-fill"></i>
                  Người dùng mới
                </h5>

                <Link to="/admin/users">Xem tất cả</Link>
              </div>

              <div className="table-responsive">
                <table className="dashboard-table">
                  <thead>
                    <tr>
                      <th>Người dùng</th>
                      <th>Vai trò</th>
                      <th>Trạng thái</th>
                    </tr>
                  </thead>

                  <tbody>
                    {recentUsers.length === 0 ? (
                      <tr>
                        <td colSpan="3" className="text-center">
                          Chưa có dữ liệu
                        </td>
                      </tr>
                    ) : (
                      recentUsers.map((item, index) => (
                        <tr key={item.userId ?? index}>
                          <td>
                            <div className="dashboard-user-cell">
                              <div className="dashboard-user-avatar">
                                <i className="bi bi-person-fill"></i>
                              </div>

                              <div>
                                <strong>{item.fullName}</strong>
                                <small>{item.email}</small>
                              </div>
                            </div>
                          </td>

                          <td>{item.roleName ?? item.role ?? "—"}</td>

                          <td>
                            <span
                              className={`dashboard-status ${
                                item.isActive === false
                                  ? "inactive"
                                  : item.isActive === true
                                  ? "active"
                                  : "unknown"
                              }`}
                            >
                              {item.isActive === false
                                ? "Đã khóa"
                                : item.isActive === true
                                ? "Hoạt động"
                                : "Chưa rõ"}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="dashboard-panel">
              <div className="dashboard-panel-heading">
                <h5>
                  <i className="bi bi-file-earmark-check-fill"></i>
                  Tài liệu chờ duyệt
                </h5>

                <Link to="/admin/pending-documents">Xem tất cả</Link>
              </div>

              {pendingDocuments.length === 0 ? (
                <div className="dashboard-empty">
                  <i className="bi bi-inbox"></i>
                  <p>Không có dữ liệu tài liệu chờ duyệt</p>
                </div>
              ) : (
                pendingDocuments.map((item, index) => (
                  <div
                    className="dashboard-document-row"
                    key={item.documentId ?? index}
                  >
                    <div className="dashboard-document-icon">
                      <i className="bi bi-file-earmark-text-fill"></i>
                    </div>

                    <div className="dashboard-document-info">
                      <strong>{item.title}</strong>
                      <small>
                        {item.uploaderName ??
                          item.fullName ??
                          item.userName ??
                          "Người dùng LearningHub"}
                      </small>
                    </div>

                    <span className="dashboard-status pending">
                      Chờ duyệt
                    </span>
                  </div>
                ))
              )}
            </section>
          </div>
        </>
      )}

      <div className="dashboard-footer">
        © 2026 LearningHub — Hệ thống quản lý tài liệu và học tập trực tuyến
      </div>
    </div>
  );
}
