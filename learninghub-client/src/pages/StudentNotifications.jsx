import { useEffect, useState } from "react";
import notificationApi from "../api/notificationApi";
import "../styles/notifications.css";

function getNotificationIcon(type) {
    const value = String(type || "").toLowerCase();

    if (value.includes("message")) {
        return "bi-chat-dots";
    }

    if (value.includes("reject")) {
        return "bi-x-circle";
    }

    if (
        value.includes("approve") ||
        value.includes("document")
    ) {
        return "bi-file-earmark-check";
    }

    if (
        value.includes("complete") ||
        value.includes("progress")
    ) {
        return "bi-trophy";
    }

    if (
        value.includes("course") ||
        value.includes("enroll")
    ) {
        return "bi-mortarboard";
    }

    return "bi-bell";
}

function formatDate(value) {
    if (!value) return "";

    return new Date(value).toLocaleString("vi-VN");
}

export default function StudentNotifications() {

    const [notifications, setNotifications] = useState([]);
    const [filter, setFilter] = useState("all");
    const [keyword, setKeyword] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    async function loadNotifications() {
        const response = await notificationApi.getAll();

        const data = response?.data ?? response;

        const list = Array.isArray(data)
            ? data
            : data?.notifications ?? data?.items ?? data?.data ?? [];

        setNotifications(Array.isArray(list) ? list : []);
    }

    useEffect(() => {

        let active = true;

        async function fetchData() {
            try {
                const response = await notificationApi.getAll();

                const data = response?.data ?? response;

                const list = Array.isArray(data)
                    ? data
                    : data?.notifications ??
                      data?.items ??
                      data?.data ??
                      [];

                if (active) {
                    setNotifications(
                        Array.isArray(list) ? list : []
                    );
                    setError("");
                }

            } catch (err) {

                if (active) {
                    setError(
                        err.response?.data?.message ||
                        "Không thể tải danh sách thông báo."
                    );
                }

            } finally {

                if (active) {
                    setLoading(false);
                }
            }
        }

        fetchData();

        const timer = setInterval(fetchData, 10000);

        return () => {
            active = false;
            clearInterval(timer);
        };

    }, []);

    const unreadCount = notifications.filter(
        item => !item.isRead
    ).length;

    const readCount = notifications.filter(
        item => item.isRead
    ).length;

    const filteredNotifications = notifications
        .filter(item => {

            const text = `
                ${item.title || ""}
                ${item.message || item.content || ""}
            `.toLowerCase();

            const matchesKeyword = text.includes(
                keyword.toLowerCase().trim()
            );

            const matchesFilter =
                filter === "all" ||
                (filter === "unread" && !item.isRead) ||
                (filter === "read" && item.isRead);

            return matchesKeyword && matchesFilter;
        })
        .sort(
            (a, b) =>
                new Date(b.createdAt) -
                new Date(a.createdAt)
        );

    async function handleRead(id) {

        try {
            setError("");
            setSuccess("");

            await notificationApi.markAsRead(id);

            await loadNotifications();

            setSuccess("Đã đánh dấu thông báo là đã đọc.");

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Không thể cập nhật thông báo."
            );
        }
    }

    async function handleReadAll() {

        try {
            setError("");
            setSuccess("");

            await notificationApi.markAllAsRead();

            await loadNotifications();

            setSuccess("Đã đánh dấu tất cả thông báo là đã đọc.");

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Không thể cập nhật thông báo."
            );
        }
    }

    async function handleDelete(id) {

        if (!window.confirm(
            "Bạn có chắc muốn xóa thông báo này?"
        )) {
            return;
        }

        try {
            setError("");
            setSuccess("");

            await notificationApi.remove(id);

            await loadNotifications();

            setSuccess("Xóa thông báo thành công!");

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Không thể xóa thông báo."
            );
        }
    }

    return (
        <div className="notifications-page">

            {/* Banner */}
            <div className="notifications-banner">

                <div>
                    <i className="bi bi-bell notification-banner-icon"></i>

                    <h1>Thông báo</h1>

                    <p>
                        Cập nhật những hoạt động mới nhất
                        trên LearningHub.
                    </p>
                </div>

                <button
                    className="btn btn-light"
                    onClick={handleReadAll}
                    disabled={unreadCount === 0}
                >
                    <i className="bi bi-check2-all me-2"></i>
                    Đánh dấu tất cả đã đọc
                </button>

            </div>

            {/* Thông báo kết quả */}
            {error && (
                <div className="alert alert-danger">
                    {error}
                </div>
            )}

            {success && (
                <div className="alert alert-success">
                    {success}
                </div>
            )}

            {/* Thống kê */}
            <div className="notification-stats">

                <div className="notification-stat-card">
                    <div className="notification-stat-icon blue">
                        <i className="bi bi-bell"></i>
                    </div>
                    <div>
                        <h3>{notifications.length}</h3>
                        <span>Tổng thông báo</span>
                    </div>
                </div>

                <div className="notification-stat-card">
                    <div className="notification-stat-icon orange">
                        <i className="bi bi-envelope"></i>
                    </div>
                    <div>
                        <h3>{unreadCount}</h3>
                        <span>Chưa đọc</span>
                    </div>
                </div>

                <div className="notification-stat-card">
                    <div className="notification-stat-icon green">
                        <i className="bi bi-check-circle"></i>
                    </div>
                    <div>
                        <h3>{readCount}</h3>
                        <span>Đã đọc</span>
                    </div>
                </div>

            </div>

            {/* Tìm kiếm và bộ lọc */}
            <div className="notification-filter">

                <h5>
                    <i className="bi bi-funnel me-2"></i>
                    Tìm kiếm và bộ lọc
                </h5>

                <div className="notification-filter-row">

                    <input
                        className="form-control"
                        placeholder="Tìm kiếm thông báo..."
                        value={keyword}
                        onChange={e => setKeyword(e.target.value)}
                    />

                    <select
                        className="form-select"
                        value={filter}
                        onChange={e => setFilter(e.target.value)}
                    >
                        <option value="all">
                            Tất cả thông báo
                        </option>

                        <option value="unread">
                            Chưa đọc
                        </option>

                        <option value="read">
                            Đã đọc
                        </option>
                    </select>

                    <button
                        className="btn btn-outline-secondary"
                        onClick={() => {
                            setKeyword("");
                            setFilter("all");
                        }}
                    >
                        <i className="bi bi-arrow-counterclockwise me-1"></i>
                        Xóa bộ lọc
                    </button>

                </div>

            </div>

            {/* Danh sách thông báo */}
            <div className="notification-list">

                <div className="notification-list-header">

                    <h5>Danh sách thông báo</h5>

                    <small>
                        Tìm thấy {filteredNotifications.length} thông báo
                    </small>

                </div>

                {loading ? (

                    <div className="notification-empty">
                        <div className="spinner-border text-primary"></div>
                        <p>Đang tải thông báo...</p>
                    </div>

                ) : filteredNotifications.length === 0 ? (

                    <div className="notification-empty">

                        <i className="bi bi-bell-slash"></i>

                        <h5>Không có thông báo</h5>

                        <p>
                            Bạn chưa có thông báo phù hợp.
                        </p>

                    </div>

                ) : (

                    filteredNotifications.map(item => {

                        const id = item.notificationId ?? item.id;

                        return (
                            <div
                                key={id}
                                className={`notification-item ${
                                    !item.isRead ? "unread" : ""
                                }`}
                            >

                                <div className="notification-item-icon">
                                    <i className={`bi ${
                                        getNotificationIcon(item.type)
                                    }`}></i>
                                </div>

                                <div className="notification-content">

                                    <h5>
                                        {item.title || "Thông báo mới"}

                                        {!item.isRead && (
                                            <span className="notification-dot"></span>
                                        )}
                                    </h5>

                                    <p>
                                        {item.message || item.content}
                                    </p>

                                    <small>
                                        <i className="bi bi-clock me-1"></i>
                                        {formatDate(item.createdAt)}
                                    </small>

                                </div>

                                <div className="notification-actions">

                                    {!item.isRead && (
                                        <button
                                            className="btn btn-outline-primary btn-sm"
                                            title="Đánh dấu đã đọc"
                                            onClick={() => handleRead(id)}
                                        >
                                            <i className="bi bi-check2"></i>
                                        </button>
                                    )}

                                    <button
                                        className="btn btn-outline-danger btn-sm"
                                        title="Xóa thông báo"
                                        onClick={() => handleDelete(id)}
                                    >
                                        <i className="bi bi-trash"></i>
                                    </button>

                                </div>

                            </div>
                        );
                    })
                )}

            </div>

        </div>
    );
}