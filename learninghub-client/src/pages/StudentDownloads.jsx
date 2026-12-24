import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import downloadApi from "../api/downloadApi";

import "../styles/downloads.css";

function getData(response) {
    return response?.data ?? response;
}

function getList(response) {

    const data = getData(response);

    if (Array.isArray(data)) return data;

    if (Array.isArray(data?.downloads)) {
        return data.downloads;
    }

    if (Array.isArray(data?.items)) {
        return data.items;
    }

    if (Array.isArray(data?.history)) {
        return data.history;
    }

    return [];
}

function formatDate(value) {

    if (!value) return "Chưa cập nhật";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "Chưa cập nhật";
    }

    return date.toLocaleString("vi-VN");
}

function formatSize(bytes) {

    if (!bytes) return "—";

    if (bytes >= 1024 * 1024) {
        return (
            (bytes / (1024 * 1024)).toFixed(2)
            + " MB"
        );
    }

    return (bytes / 1024).toFixed(2) + " KB";
}

export default function StudentDownloads() {

    const [downloads, setDownloads] = useState([]);

    const [statistics, setStatistics] = useState({
        totalDownloads: 0,
        uniqueDocuments: 0,
        downloadsToday: 0,
        downloadsThisMonth: 0
    });

    const [keyword, setKeyword] = useState("");
    const [sortBy, setSortBy] = useState("newest");
    const [fileType, setFileType] = useState("");

    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(false);

    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    // Lấy dữ liệu từ Backend

    useEffect(() => {

        let active = true;

        const loadData = async () => {

            try {

                const [historyResponse, statsResponse] =
                    await Promise.all([
                        downloadApi.getMyHistory(),
                        downloadApi.getMyStatistics()
                    ]);

                if (active) {

                    setDownloads(
                        getList(historyResponse)
                    );

                    setStatistics(
                        getData(statsResponse) || {}
                    );
                }

            } catch (err) {

                console.error(err);

                if (active) {
                    setError(
                        "Không thể tải lịch sử tải xuống."
                    );
                }

            } finally {

                if (active) {
                    setLoading(false);
                }
            }
        };

        loadData();

        return () => {
            active = false;
        };

    }, []);

    // Chuẩn hóa dữ liệu

    const documents = downloads.map((item) => ({

        ...item,

        ...(item.document || {}),

        downloadId: item.downloadId,

        documentId:
            item.document?.documentId ??
            item.documentId,

        title:
            item.document?.title ||
            item.documentTitle ||
            item.title ||
            "Tài liệu học tập",

        downloadDate:
            item.downloadDate ||
            item.downloadedAt ||
            item.downloadTime ||
            item.createdAt

    }));

    // Tìm kiếm, lọc và sắp xếp

    const filteredDownloads = documents
        .filter((item) => {

            const text = keyword.trim().toLowerCase();

            const matchesKeyword =
                !text ||
                item.title.toLowerCase().includes(text);

            const extension = (item.fileType || "")
                .replace(/^\./, "")
                .toLowerCase();

            const matchesType =
                !fileType ||
                extension === fileType;

            return matchesKeyword && matchesType;

        })
        .sort((a, b) => {

            if (sortBy === "name") {

                return a.title.localeCompare(
                    b.title,
                    "vi"
                );
            }

            if (sortBy === "oldest") {

                return (
                    new Date(a.downloadDate || 0) -
                    new Date(b.downloadDate || 0)
                );
            }

            return (
                new Date(b.downloadDate || 0) -
                new Date(a.downloadDate || 0)
            );

        });

    // Làm mới dữ liệu

    const refreshData = async () => {

        const [historyResponse, statsResponse] =
            await Promise.all([
                downloadApi.getMyHistory(),
                downloadApi.getMyStatistics()
            ]);

        setDownloads(getList(historyResponse));

        setStatistics(
            getData(statsResponse) || {}
        );
    };

    // Tải lại tài liệu

    const handleDownload = async (item) => {

        if (busy) return;

        setBusy(true);
        setError("");
        setMessage("");

        try {

            const response =
                await downloadApi.downloadDocument(
                    item.documentId
                );

            const data = getData(response);

            const blob = data instanceof Blob
                ? data
                : new Blob([data]);

            const url =
                window.URL.createObjectURL(blob);

            const link =
                document.createElement("a");

            const extension = (item.fileType || "")
                .replace(/^\./, "");

            link.href = url;

            link.download = extension
                ? `${item.title}.${extension}`
                : item.title;

            document.body.appendChild(link);

            link.click();

            link.remove();

            setTimeout(() => {
                window.URL.revokeObjectURL(url);
            }, 1000);

            setMessage(
                "Tải xuống tài liệu thành công!"
            );

            try {

                await refreshData();

            } catch (refreshError) {

                console.error(refreshError);

                setError(
                    "Đã tải tài liệu nhưng chưa thể cập nhật thống kê."
                );
            }

        } catch (err) {

            console.error(err);

            setError(
                "Không thể tải lại tài liệu. Tài liệu có thể không còn khả dụng."
            );

        } finally {

            setBusy(false);
        }
    };

    // Các thẻ thống kê

    const statCards = [
        {
            label: "Tổng lượt tải",
            value: statistics.totalDownloads ?? 0,
            icon: "bi-download",
            color: "blue"
        },
        {
            label: "Tài liệu đã tải",
            value: statistics.uniqueDocuments ?? 0,
            icon: "bi-files",
            color: "green"
        },
        {
            label: "Tải hôm nay",
            value: statistics.downloadsToday ?? 0,
            icon: "bi-calendar-day",
            color: "orange"
        },
        {
            label: "Tải trong tháng",
            value: statistics.downloadsThisMonth ?? 0,
            icon: "bi-calendar-month",
            color: "purple"
        }
    ];

    if (loading) {

        return (

            <div className="downloads-loading">

                <div className="spinner-border text-primary">
                </div>

                <p>Đang tải lịch sử tải xuống...</p>

            </div>
        );
    }

    return (

        <div className="downloads-page">

            {/* Banner */}

            <div className="downloads-banner">

                <div>

                    <i className="bi bi-clock-history"></i>

                    <h1>Lịch sử tải xuống</h1>

                    <p>
                        Theo dõi và quản lý các tài liệu
                        bạn đã tải xuống trên LearningHub.
                    </p>

                </div>

                <Link
                    to="/student/documents"
                    className="btn btn-light"
                >

                    <i className="bi bi-folder2-open me-2"></i>

                    Khám phá tài liệu

                </Link>

            </div>

            {/* Thông báo */}

            {message && (

                <div className="alert alert-success">

                    <i className="bi bi-check-circle me-2"></i>

                    {message}

                </div>

            )}

            {error && (

                <div className="alert alert-danger">

                    {error}

                </div>

            )}

            {/* Thống kê */}

            <div className="downloads-stats">

                {statCards.map((item) => (

                    <div
                        className="downloads-stat-card"
                        key={item.label}
                    >

                        <div
                            className={
                                `downloads-stat-icon ${item.color}`
                            }
                        >

                            <i className={`bi ${item.icon}`}></i>

                        </div>

                        <div>

                            <h3>{item.value}</h3>

                            <p>{item.label}</p>

                        </div>

                    </div>

                ))}

            </div>

            {/* Bộ lọc */}

            <div className="downloads-filter">

                <h5>

                    <i className="bi bi-funnel me-2"></i>

                    Tìm kiếm và bộ lọc

                </h5>

                <div className="downloads-filter-row">

                    <div className="downloads-search">

                        <i className="bi bi-search"></i>

                        <input
                            type="text"
                            placeholder="Nhập tên tài liệu..."
                            value={keyword}
                            onChange={(e) =>
                                setKeyword(e.target.value)
                            }
                        />

                    </div>

                    <select
                        className="form-select"
                        value={fileType}
                        onChange={(e) =>
                            setFileType(e.target.value)
                        }
                    >

                        <option value="">
                            Tất cả định dạng
                        </option>

                        <option value="pdf">PDF</option>
                        <option value="doc">DOC</option>
                        <option value="docx">DOCX</option>
                        <option value="xls">XLS</option>
                        <option value="xlsx">XLSX</option>
                        <option value="ppt">PPT</option>
                        <option value="pptx">PPTX</option>
                        <option value="txt">TXT</option>

                    </select>

                    <select
                        className="form-select"
                        value={sortBy}
                        onChange={(e) =>
                            setSortBy(e.target.value)
                        }
                    >

                        <option value="newest">
                            Mới nhất
                        </option>

                        <option value="oldest">
                            Cũ nhất
                        </option>

                        <option value="name">
                            Tên A - Z
                        </option>

                    </select>

                    <button
                        className="btn btn-outline-secondary"
                        onClick={() => {

                            setKeyword("");
                            setFileType("");
                            setSortBy("newest");

                        }}
                    >

                        <i className="bi bi-arrow-counterclockwise me-2"></i>

                        Xóa bộ lọc

                    </button>

                </div>

            </div>

            {/* Danh sách lịch sử */}

            <div className="downloads-table-card">

                <div className="downloads-table-heading">

                    <h5>

                        <i className="bi bi-list-ul me-2"></i>

                        Lịch sử tải xuống

                    </h5>

                    <small>

                        Tìm thấy {filteredDownloads.length} lượt tải

                    </small>

                </div>

                {filteredDownloads.length === 0 ? (

                    <div className="downloads-empty">

                        <i className="bi bi-cloud-download"></i>

                        <h4>Không tìm thấy lịch sử tải xuống</h4>

                        <p>
                            Hãy khám phá và tải xuống
                            những tài liệu bạn quan tâm.
                        </p>

                        <Link
                            to="/student/documents"
                            className="btn btn-primary"
                        >

                            Khám phá kho tài liệu

                        </Link>

                    </div>

                ) : (

                    <div className="table-responsive">

                        <table className="table downloads-table">

                            <thead>

                                <tr>

                                    <th>STT</th>

                                    <th>Tên tài liệu</th>

                                    <th>Định dạng</th>

                                    <th>Dung lượng</th>

                                    <th>Thời gian tải</th>

                                    <th>Thao tác</th>

                                </tr>

                            </thead>

                            <tbody>

                                {filteredDownloads.map(
                                    (item, index) => (

                                    <tr
                                        key={
                                            item.downloadId ??
                                            `${item.documentId}-${index}`
                                        }
                                    >

                                        <td>{index + 1}</td>

                                        <td>

                                            <div className="downloads-document">

                                                <div className="downloads-file-icon">

                                                    <i className="bi bi-file-earmark-text-fill"></i>

                                                </div>

                                                <div>

                                                    <strong>

                                                        {item.title}

                                                    </strong>

                                                    <small>

                                                        {item.subjectName ||
                                                            item.subject?.subjectName ||
                                                            "Tài liệu học tập"}

                                                    </small>

                                                </div>

                                            </div>

                                        </td>

                                        <td>

                                            <span className="downloads-file-type">

                                                {(item.fileType || "FILE")
                                                    .replace(/^\./, "")
                                                    .toUpperCase()}

                                            </span>

                                        </td>

                                        <td>

                                            {formatSize(item.fileSize)}

                                        </td>

                                        <td>

                                            {formatDate(item.downloadDate)}

                                        </td>

                                        <td>

                                            <div className="downloads-actions">

                                                <Link
                                                    to={`/student/documents/${item.documentId}`}
                                                    className="downloads-view-btn"
                                                    title="Xem chi tiết"
                                                    aria-label="Xem chi tiết"
                                                >

                                                    <i className="bi bi-eye"></i>

                                                </Link>

                                                <button
                                                    type="button"
                                                    className="downloads-download-btn"
                                                    title="Tải lại"
                                                    aria-label="Tải lại"
                                                    disabled={busy}
                                                    onClick={() =>
                                                        handleDownload(item)
                                                    }
                                                >

                                                    <i className="bi bi-download"></i>

                                                </button>

                                            </div>

                                        </td>

                                    </tr>

                                ))}

                            </tbody>

                        </table>

                    </div>

                )}

            </div>

        </div>
    );
}