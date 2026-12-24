import { useEffect, useState } from "react";
import adminDownloadsApi from "../api/adminDownloadsApi";
import "../styles/admin-downloads.css";

const unwrap = (response) => response?.data ?? response;

const formatDate = (value) => {
    if (!value) return "---";
    return new Date(value).toLocaleString("vi-VN");
};

export default function AdminDownloads() {
    const [downloads, setDownloads] = useState([]);
    const [statistics, setStatistics] = useState({});
    const [topDocuments, setTopDocuments] = useState([]);

    const [keyword, setKeyword] = useState("");
    const [fromDate, setFromDate] = useState("");
    const [toDate, setToDate] = useState("");

    const [filters, setFilters] = useState({});
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [totalPages, setTotalPages] = useState(1);
    const [totalDownloads, setTotalDownloads] = useState(0);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [refresh, setRefresh] = useState(0);

    useEffect(() => {
        let active = true;

        Promise.all([
            adminDownloadsApi.getAll({
                ...filters,
                page,
                pageSize,
            }),
            adminDownloadsApi.getStatistics(),
            adminDownloadsApi.getTopDocuments(10),
        ])
            .then(([historyRes, statsRes, topRes]) => {
                if (!active) return;

                const history = unwrap(historyRes);
                const stats = unwrap(statsRes);
                const top = unwrap(topRes);

                setDownloads(history.downloads ?? []);
                setTotalPages(history.totalPages ?? 1);
                setTotalDownloads(history.totalDownloads ?? 0);
                setStatistics(stats ?? {});
                setTopDocuments(Array.isArray(top) ? top : []);
                setError("");
            })
            .catch((err) => {
                if (!active) return;

                setError(
                    err.response?.data?.message ||
                    "Không thể tải dữ liệu lịch sử tải xuống."
                );
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, [filters, page, pageSize, refresh]);

    const handleSearch = (e) => {
        e.preventDefault();

        if (fromDate && toDate && fromDate > toDate) {
            setError("Ngày bắt đầu không được lớn hơn ngày kết thúc.");
            return;
        }

        setLoading(true);
        setPage(1);

        setFilters({
            keyword: keyword.trim() || undefined,
            fromDate: fromDate || undefined,
            toDate: toDate
                ? `${toDate}T23:59:59.999`
                : undefined,
        });
    };

    const handleReset = () => {
        setKeyword("");
        setFromDate("");
        setToDate("");
        setLoading(true);
        setFilters({});
        setPage(1);
    };

    const handleRefresh = () => {
        setLoading(true);
        setRefresh((prev) => prev + 1);
    };

    const changePage = (newPage) => {
        if (newPage < 1 || newPage > totalPages) return;
        setLoading(true);
        setPage(newPage);
    };

    const cards = [
        {
            label: "Tổng lượt tải xuống",
            value: statistics.totalDownloads,
            icon: "bi-cloud-arrow-down-fill",
            color: "blue",
        },
        {
            label: "Người dùng đã tải",
            value: statistics.totalUsers,
            icon: "bi-people-fill",
            color: "purple",
        },
        {
            label: "Tài liệu đã được tải",
            value: statistics.totalDocuments,
            icon: "bi-file-earmark-text-fill",
            color: "green",
        },
        {
            label: "Lượt tải hôm nay",
            value: statistics.downloadsToday,
            icon: "bi-calendar-check",
            color: "orange",
        },
        {
            label: "Lượt tải tháng này",
            value: statistics.downloadsThisMonth,
            icon: "bi-bar-chart-fill",
            color: "pink",
        },
    ];

    const maxDownloads = Math.max(
        1,
        ...topDocuments.map((item) => item.totalDownloads ?? 0)
    );

    return (
        <div className="ad-downloads">
            <div className="ad-downloads-header">
                <div>
                    <h2>Quản lý lịch sử tải xuống</h2>
                    <p>
                        Theo dõi hoạt động tải tài liệu
                        trên hệ thống LearningHub.
                    </p>
                </div>

                <button
                    className="ad-refresh"
                    onClick={handleRefresh}
                >
                    <i className="bi bi-arrow-clockwise" />
                    {" "}Làm mới
                </button>
            </div>

            {/* Thống kê */}
            <div className="ad-stat-grid">
                {cards.map((card) => (
                    <div className="ad-stat-card" key={card.label}>
                        <div className={`ad-stat-icon ${card.color}`}>
                            <i className={`bi ${card.icon}`} />
                        </div>

                        <div>
                            <span>{card.label}</span>
                            <h3>{card.value ?? "—"}</h3>
                        </div>
                    </div>
                ))}
            </div>

            {error && (
                <div className="alert alert-danger">
                    {error}
                </div>
            )}

            {/* Danh sách lịch sử */}
            <section className="ad-panel">
                <div className="ad-panel-header">
                    <h4>
                        <i className="bi bi-clock-history" />
                        {" "}Lịch sử tải xuống
                    </h4>

                    <span className="ad-count">
                        {totalDownloads} lượt tải
                    </span>
                </div>

                <form
                    className="ad-filter"
                    onSubmit={handleSearch}
                >
                    <div className="ad-search">
                        <label>Tìm kiếm</label>

                        <input
                            type="text"
                            placeholder="Tên người dùng, email, tài liệu..."
                            value={keyword}
                            onChange={(e) =>
                                setKeyword(e.target.value)
                            }
                        />
                    </div>

                    <div>
                        <label>Từ ngày</label>
                        <input
                            type="date"
                            value={fromDate}
                            onChange={(e) =>
                                setFromDate(e.target.value)
                            }
                        />
                    </div>

                    <div>
                        <label>Đến ngày</label>
                        <input
                            type="date"
                            value={toDate}
                            onChange={(e) =>
                                setToDate(e.target.value)
                            }
                        />
                    </div>

                    <button
                        type="submit"
                        className="ad-btn-primary"
                    >
                        <i className="bi bi-search" />
                        {" "}Tìm kiếm
                    </button>

                    <button
                        type="button"
                        className="ad-btn-reset"
                        onClick={handleReset}
                    >
                        Đặt lại
                    </button>
                </form>

                <div className="ad-table-wrap">
                    <table className="ad-table">
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Người tải</th>
                                <th>Tài liệu</th>
                                <th>Định dạng</th>
                                <th>Thời gian tải</th>
                            </tr>
                        </thead>

                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan={5}>
                                        <div className="ad-empty">
                                            <div className="spinner-border text-primary" />
                                            <p>Đang tải dữ liệu...</p>
                                        </div>
                                    </td>
                                </tr>
                            ) : downloads.length === 0 ? (
                                <tr>
                                    <td colSpan={5}>
                                        <div className="ad-empty">
                                            <i className="bi bi-inbox" />
                                            <p>Không có dữ liệu tải xuống.</p>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                downloads.map((item) => (
                                    <tr key={item.downloadId}>
                                        <td>#{item.downloadId}</td>

                                        <td>
                                            <div className="ad-user">
                                                <div className="ad-avatar">
                                                    <i className="bi bi-person-fill" />
                                                </div>

                                                <div>
                                                    <strong>
                                                        {item.fullName}
                                                    </strong>

                                                    <small>
                                                        {item.email}
                                                    </small>
                                                </div>
                                            </div>
                                        </td>

                                        <td>
                                            <strong>{item.title}</strong>
                                            <small>
                                                ID: {item.documentId}
                                            </small>
                                        </td>

                                        <td>
                                            <span className="ad-file-type">
                                                {(item.fileType || "---")
                                                    .replace(".", "")
                                                    .toUpperCase()}
                                            </span>
                                        </td>

                                        <td>
                                            {formatDate(item.downloadedAt)}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Phân trang */}
                <div className="ad-pagination">
                    <div className="ad-page-size">
                        Hiển thị

                        <select
                            value={pageSize}
                            onChange={(e) => {
                                setLoading(true);
                                setPageSize(Number(e.target.value));
                                setPage(1);
                            }}
                        >
                            <option value={5}>5</option>
                            <option value={10}>10</option>
                            <option value={20}>20</option>
                            <option value={50}>50</option>
                        </select>

                        dòng
                    </div>

                    <div className="ad-page-buttons">
                        <button
                            disabled={page <= 1 || loading}
                            onClick={() => changePage(page - 1)}
                        >
                            <i className="bi bi-chevron-left" />
                        </button>

                        <span>
                            Trang {page}/{Math.max(totalPages, 1)}
                        </span>

                        <button
                            disabled={page >= totalPages || loading}
                            onClick={() => changePage(page + 1)}
                        >
                            <i className="bi bi-chevron-right" />
                        </button>
                    </div>
                </div>
            </section>

            {/* Tài liệu được tải nhiều nhất */}
            <section className="ad-panel">
                <div className="ad-panel-header">
                    <h4>
                        <i className="bi bi-trophy-fill" />
                        {" "}Top tài liệu được tải nhiều nhất
                    </h4>

                    <span className="ad-count">Top 10</span>
                </div>

                {topDocuments.length === 0 ? (
                    <div className="ad-empty">
                        Chưa có dữ liệu thống kê.
                    </div>
                ) : (
                    topDocuments.map((item, index) => (
                        <div
                            className="ad-ranking"
                            key={item.documentId}
                        >
                            <div className={`ad-rank rank-${index + 1}`}>
                                {index + 1}
                            </div>

                            <div className="ad-ranking-content">
                                <div className="ad-ranking-title">
                                    <strong>{item.title}</strong>

                                    <span>
                                        {item.totalDownloads} lượt tải
                                    </span>
                                </div>

                                <small>
                                    {item.subjectName || "Chưa phân loại"}
                                </small>

                                <div className="ad-progress">
                                    <div
                                        style={{
                                            width: `${
                                                item.totalDownloads /
                                                maxDownloads * 100
                                            }%`,
                                        }}
                                    />
                                </div>
                            </div>

                            <span
                                className={`ad-status ${
                                    item.status === "Approved"
                                        ? "approved"
                                        : item.status === "Deleted"
                                        ? "deleted"
                                        : "pending"
                                }`}
                            >
                                {item.status === "Approved"
                                    ? "Đã duyệt"
                                    : item.status === "Deleted"
                                    ? "Đã xóa"
                                    : item.status === "Pending"
                                    ? "Chờ duyệt"
                                    : item.status === "Rejected"
                                    ? "Từ chối"
                                    : item.status}
                            </span>
                        </div>
                    ))
                )}
            </section>
        </div>
    );
}