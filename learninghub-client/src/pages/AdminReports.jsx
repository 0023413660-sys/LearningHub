
import { useEffect, useState, useCallback } from "react";

const API_URL = "https://localhost:7011/api/Reports";

// Lấy token đăng nhập từ localStorage
const getToken = () => {
    const keys = ["token", "accessToken", "authToken"];

    for (const key of keys) {
        const value = localStorage.getItem(key);

        if (!value) continue;

        try {
            const parsed = JSON.parse(value);

            if (typeof parsed === "string") {
                return parsed;
            }

            return parsed.token || parsed.accessToken || value;
        } catch {
            return value;
        }
    }

    return null;
};

// Tạo headers dùng chung cho các API
const getHeaders = () => {
    const token = getToken();

    return {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {})
    };
};

export default function AdminReports() {
    const [reports, setReports] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState("All");
    const [search, setSearch] = useState("");
    const [processing, setProcessing] = useState(null);
    const [error, setError] = useState("");

    // Lấy danh sách báo cáo từ Backend
    const fetchReports = useCallback(async (showLoading = false) => {
        if (showLoading) {
            setLoading(true);
        }

        try {
            const response = await fetch(API_URL, {
                method: "GET",
                headers: getHeaders()
            });

            if (!response.ok) {
                const result = await response.json().catch(() => ({}));
                throw new Error(
                    result.message ||
                    `Không thể tải báo cáo. Mã lỗi: ${response.status}`
                );
            }

            const data = await response.json();

            // Hỗ trợ API trả về mảng trực tiếp hoặc bọc trong data/items
            const reportList = Array.isArray(data)
                ? data
                : Array.isArray(data?.data)
                    ? data.data
                    : Array.isArray(data?.items)
                        ? data.items
                        : [];

            setReports(reportList);
            setError("");
        } catch (err) {
            console.error("Lỗi tải báo cáo:", err);
            setError(err.message || "Đã xảy ra lỗi khi tải báo cáo.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        // Tải dữ liệu lần đầu khi mở trang.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        void fetchReports();
    }, [fetchReports]);

    // Duyệt hoặc từ chối báo cáo
    const handleResolve = async (id, action) => {
        const actionName =
            action === "resolve" ? "duyệt" : "từ chối";

        if (!window.confirm(`Bạn có chắc chắn muốn ${actionName} báo cáo #${id}?`)) {
            return;
        }

        try {
            setProcessing(id);
            setError("");

            const response = await fetch(
                `${API_URL}/${id}/${action}`,
                {
                    method: "PUT",
                    headers: getHeaders()
                }
            );

            if (!response.ok) {
                const result = await response.json().catch(() => ({}));
                throw new Error(
                    result.message || `Không thể ${actionName} báo cáo.`
                );
            }

            alert(
                action === "resolve"
                    ? "Đã duyệt và xử lý báo cáo thành công!"
                    : "Đã từ chối báo cáo thành công!"
            );

            await fetchReports();
        } catch (err) {
            console.error("Lỗi xử lý báo cáo:", err);
            setError(err.message);
        } finally {
            setProcessing(null);
        }
    };

    // Lọc danh sách
    const filteredReports = reports.filter((report) => {
        const matchesStatus =
            filter === "All" || report.status === filter;

        const keyword = search.toLowerCase();

        const matchesSearch =
            String(report.reportId).includes(keyword) ||
            (report.fullName || "").toLowerCase().includes(keyword) ||
            (report.reason || "").toLowerCase().includes(keyword);

        return matchesStatus && matchesSearch;
    });

    const countStatus = (status) => {
        if (status === "All") return reports.length;

        return reports.filter(
            (report) => report.status === status
        ).length;
    };

    const getStatus = (status) => {
        switch (status) {
            case "Pending":
                return {
                    text: "Chờ xử lý",
                    color: "#fff3cd",
                    textColor: "#856404"
                };

            case "Resolved":
                return {
                    text: "Đã xử lý",
                    color: "#d1e7dd",
                    textColor: "#146c43"
                };

            case "Rejected":
                return {
                    text: "Đã từ chối",
                    color: "#f8d7da",
                    textColor: "#842029"
                };

            default:
                return {
                    text: status || "Không xác định",
                    color: "#e2e3e5",
                    textColor: "#41464b"
                };
        }
    };

    const formatDate = (date) => {
        if (!date) return "Không có dữ liệu";

        return new Date(date).toLocaleString("vi-VN");
    };

    return (
        <div style={styles.page}>
            {/* Tiêu đề */}
            <div style={styles.header}>
                <div>
                    <h2 style={styles.title}>
                        Quản lý báo cáo vi phạm
                    </h2>

                    <p style={styles.subtitle}>
                        Theo dõi, kiểm tra và xử lý các báo cáo
                        vi phạm trên hệ thống LearningHub.
                    </p>
                </div>

                <button
                    style={styles.refreshButton}
                    onClick={() => fetchReports(true)}
                    disabled={loading}
                >
                    ↻ Làm mới
                </button>
            </div>

            {/* Thống kê */}
            <div style={styles.stats}>
                {[
                    {
                        label: "Tổng báo cáo",
                        value: countStatus("All"),
                        icon: "📋"
                    },
                    {
                        label: "Chờ xử lý",
                        value: countStatus("Pending"),
                        icon: "⏳"
                    },
                    {
                        label: "Đã xử lý",
                        value: countStatus("Resolved"),
                        icon: "✅"
                    },
                    {
                        label: "Đã từ chối",
                        value: countStatus("Rejected"),
                        icon: "❌"
                    }
                ].map((item, index) => (
                    <div style={styles.statCard} key={index}>
                        <div style={styles.statIcon}>
                            {item.icon}
                        </div>

                        <div>
                            <div style={styles.statLabel}>
                                {item.label}
                            </div>

                            <div style={styles.statValue}>
                                {item.value}
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Danh sách báo cáo */}
            <div style={styles.content}>
                <div style={styles.contentHeader}>
                    <h3 style={styles.sectionTitle}>
                        Danh sách báo cáo
                    </h3>

                    <span style={styles.totalBadge}>
                        {filteredReports.length} báo cáo
                    </span>
                </div>

                {/* Tìm kiếm và lọc */}
                <div style={styles.toolbar}>
                    <input
                        type="text"
                        placeholder="Tìm theo tên người gửi, ID hoặc lý do..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        style={styles.searchInput}
                    />

                    <select
                        value={filter}
                        onChange={(e) => setFilter(e.target.value)}
                        style={styles.select}
                    >
                        <option value="All">Tất cả trạng thái</option>
                        <option value="Pending">Chờ xử lý</option>
                        <option value="Resolved">Đã xử lý</option>
                        <option value="Rejected">Đã từ chối</option>
                    </select>
                </div>

                {/* Thông báo lỗi */}
                {error && (
                    <div style={styles.error}>
                        {error}
                    </div>
                )}

                {/* Bảng dữ liệu */}
                {loading ? (
                    <div style={styles.message}>
                        Đang tải dữ liệu báo cáo...
                    </div>
                ) : (
                    <div style={styles.tableWrapper}>
                        <table style={styles.table}>
                            <thead>
                                <tr>
                                    <th style={styles.th}>ID</th>
                                    <th style={styles.th}>Người gửi</th>
                                    <th style={styles.th}>Đối tượng</th>
                                    <th style={styles.th}>Lý do báo cáo</th>
                                    <th style={styles.th}>Thời gian</th>
                                    <th style={styles.th}>Trạng thái</th>
                                    <th style={styles.th}>Thao tác</th>
                                </tr>
                            </thead>

                            <tbody>
                                {filteredReports.map((report) => {
                                    const status = getStatus(report.status);

                                    return (
                                        <tr key={report.reportId}>
                                            <td style={styles.td}>
                                                #{report.reportId}
                                            </td>

                                            <td style={styles.td}>
                                                <strong>
                                                    {report.fullName || `User ${report.userId}`}
                                                </strong>

                                                <div style={styles.smallText}>
                                                    User ID: {report.userId}
                                                </div>
                                            </td>

                                            <td style={styles.td}>
                                                {report.commentId
                                                    ? `Bình luận #${report.commentId}`
                                                    : report.documentId
                                                        ? `Tài liệu #${report.documentId}`
                                                        : report.courseId
                                                            ? `Khóa học #${report.courseId}`
                                                            : "Không xác định"}
                                            </td>

                                            <td style={styles.td}>
                                                <div style={styles.reason}>
                                                    {report.reason}
                                                </div>
                                            </td>

                                            <td style={styles.td}>
                                                {formatDate(report.createdAt)}
                                            </td>

                                            <td style={styles.td}>
                                                <span
                                                    style={{
                                                        ...styles.status,
                                                        background: status.color,
                                                        color: status.textColor
                                                    }}
                                                >
                                                    {status.text}
                                                </span>
                                            </td>

                                            <td style={styles.td}>
                                                {report.status === "Pending" ? (
                                                    <div style={styles.actions}>
                                                        <button
                                                            style={styles.approveButton}
                                                            disabled={processing === report.reportId}
                                                            onClick={() =>
                                                                handleResolve(
                                                                    report.reportId,
                                                                    "resolve"
                                                                )
                                                            }
                                                        >
                                                            Duyệt
                                                        </button>

                                                        <button
                                                            style={styles.rejectButton}
                                                            disabled={processing === report.reportId}
                                                            onClick={() =>
                                                                handleResolve(
                                                                    report.reportId,
                                                                    "reject"
                                                                )
                                                            }
                                                        >
                                                            Từ chối
                                                        </button>
                                                    </div>
                                                ) : (
                                                    <span style={styles.smallText}>
                                                        Đã hoàn tất
                                                    </span>
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })}

                                {filteredReports.length === 0 && (
                                    <tr>
                                        <td
                                            colSpan="7"
                                            style={styles.empty}
                                        >
                                            Không tìm thấy báo cáo nào.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}

const styles = {
    page: {
        padding: "24px",
        minHeight: "100vh",
        background: "#f1f5f9",
        color: "#1e293b"
    },

    header: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        gap: "12px",
        marginBottom: "24px"
    },

    title: {
        fontSize: "25px",
        fontWeight: "700",
        margin: 0
    },

    subtitle: {
        color: "#64748b",
        marginTop: "8px",
        fontSize: "14px"
    },

    refreshButton: {
        padding: "10px 18px",
        border: "none",
        borderRadius: "8px",
        background: "#e8f0ff",
        color: "#2563eb",
        cursor: "pointer",
        fontWeight: "600"
    },

    stats: {
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
        gap: "16px",
        marginBottom: "24px"
    },

    statCard: {
        display: "flex",
        alignItems: "center",
        gap: "15px",
        background: "#fff",
        padding: "22px",
        borderRadius: "12px",
        boxShadow: "0 2px 8px rgba(0,0,0,0.04)"
    },

    statIcon: {
        fontSize: "25px",
        background: "#eff6ff",
        padding: "12px",
        borderRadius: "10px"
    },

    statLabel: {
        color: "#64748b",
        fontSize: "13px"
    },

    statValue: {
        fontSize: "25px",
        fontWeight: "700",
        marginTop: "5px"
    },

    content: {
        background: "#fff",
        borderRadius: "12px",
        padding: "22px",
        boxShadow: "0 2px 8px rgba(0,0,0,0.04)"
    },

    contentHeader: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: "20px"
    },

    sectionTitle: {
        fontSize: "18px",
        margin: 0
    },

    totalBadge: {
        background: "#eff6ff",
        color: "#2563eb",
        padding: "7px 12px",
        borderRadius: "20px",
        fontSize: "12px"
    },

    toolbar: {
        display: "flex",
        gap: "12px",
        marginBottom: "20px",
        flexWrap: "wrap"
    },

    searchInput: {
        flex: 1,
        minWidth: "220px",
        padding: "11px 14px",
        border: "1px solid #dbe2ea",
        borderRadius: "8px",
        outline: "none"
    },

    select: {
        padding: "10px 14px",
        border: "1px solid #dbe2ea",
        borderRadius: "8px",
        background: "#fff"
    },

    tableWrapper: {
        width: "100%",
        overflowX: "auto"
    },

    table: {
        width: "100%",
        borderCollapse: "collapse",
        minWidth: "950px",
        fontSize: "13px"
    },

    th: {
        textAlign: "left",
        padding: "15px 12px",
        background: "#f1f5f9",
        color: "#475569",
        whiteSpace: "nowrap"
    },

    td: {
        padding: "15px 12px",
        borderBottom: "1px solid #e2e8f0",
        verticalAlign: "middle"
    },

    smallText: {
        color: "#94a3b8",
        fontSize: "11px",
        marginTop: "5px"
    },

    reason: {
        maxWidth: "250px",
        lineHeight: "1.5",
        overflowWrap: "anywhere"
    },

    status: {
        display: "inline-block",
        padding: "6px 10px",
        borderRadius: "20px",
        fontSize: "11px",
        fontWeight: "600",
        whiteSpace: "nowrap"
    },

    actions: {
        display: "flex",
        gap: "6px"
    },

    approveButton: {
        border: "none",
        background: "#d1fae5",
        color: "#047857",
        padding: "8px 11px",
        borderRadius: "6px",
        cursor: "pointer"
    },

    rejectButton: {
        border: "none",
        background: "#fee2e2",
        color: "#dc2626",
        padding: "8px 11px",
        borderRadius: "6px",
        cursor: "pointer"
    },

    empty: {
        textAlign: "center",
        padding: "35px",
        color: "#94a3b8"
    },

    message: {
        textAlign: "center",
        padding: "40px",
        color: "#64748b"
    },

    error: {
        background: "#fee2e2",
        color: "#b91c1c",
        padding: "12px",
        borderRadius: "8px",
        marginBottom: "15px"
    }
};
