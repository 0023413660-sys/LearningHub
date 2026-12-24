import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import favoriteApi from "../api/favoriteApi";
import axiosClient from "../api/axiosClient";

import "../styles/favorites.css";

function getList(response) {
    const data = response?.data ?? response;

    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.favorites)) return data.favorites;
    if (Array.isArray(data?.items)) return data.items;

    return [];
}

function formatSize(bytes) {
    if (!bytes) return "0 KB";

    if (bytes >= 1024 * 1024) {
        return (bytes / (1024 * 1024)).toFixed(2) + " MB";
    }

    return (bytes / 1024).toFixed(2) + " KB";
}

export default function StudentFavorites() {

    const [favorites, setFavorites] = useState([]);
    const [keyword, setKeyword] = useState("");
    const [sortBy, setSortBy] = useState("newest");

    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(false);

    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    // Lấy danh sách yêu thích
    useEffect(() => {

        let active = true;

        const loadFavorites = async () => {

            try {

                const response = await favoriteApi.getAll();

                if (active) {
                    setFavorites(getList(response));
                }

            } catch (err) {

                console.error(err);

                if (active) {
                    setError(
                        "Không thể tải danh sách yêu thích."
                    );
                }

            } finally {

                if (active) {
                    setLoading(false);
                }
            }
        };

        loadFavorites();

        return () => {
            active = false;
        };

    }, []);

    // Chuẩn hóa dữ liệu
    const documents = favorites.map((item) => ({

        ...item,

        ...(item.document || {}),

        documentId:
            item.document?.documentId ??
            item.documentId,

        favoriteDate:
            item.createdAt ||
            item.addedAt ||
            item.favoriteDate

    }));

    // Tìm kiếm và sắp xếp
    const filteredDocuments = documents
        .filter((item) => {

            const text = keyword.trim().toLowerCase();

            return (
                !text ||
                (item.title || "")
                    .toLowerCase()
                    .includes(text) ||
                (item.description || "")
                    .toLowerCase()
                    .includes(text)
            );

        })
        .sort((a, b) => {

            if (sortBy === "name") {
                return (a.title || "").localeCompare(
                    b.title || "",
                    "vi"
                );
            }

            if (sortBy === "downloads") {
                return (
                    (b.downloadCount || 0) -
                    (a.downloadCount || 0)
                );
            }

            return (
                new Date(b.favoriteDate || 0) -
                new Date(a.favoriteDate || 0)
            );

        });

    // Bỏ yêu thích
    const handleRemove = async (item) => {

        if (busy) return;

        const confirmed = window.confirm(
            `Bạn muốn bỏ yêu thích "${item.title}"?`
        );

        if (!confirmed) return;

        setBusy(true);
        setError("");
        setMessage("");

        try {

            await favoriteApi.remove(item.documentId);

            setFavorites((prev) =>
                prev.filter((favorite) =>
                    Number(
                        favorite.document?.documentId ??
                        favorite.documentId
                    ) !== Number(item.documentId)
                )
            );

            setMessage(
                "Đã bỏ tài liệu khỏi danh sách yêu thích!"
            );

        } catch (err) {

            console.error(err);

            setError(
                err.response?.data?.message ||
                "Không thể bỏ yêu thích tài liệu."
            );

        } finally {

            setBusy(false);
        }
    };

    // Tải xuống tài liệu
    const handleDownload = async (item) => {

        if (busy) return;

        setBusy(true);
        setError("");
        setMessage("");

        try {

            const response = await axiosClient.get(
                `/Documents/download/${item.documentId}`,
                {
                    responseType: "blob"
                }
            );

            const blob = new Blob(
                [response.data],
                {
                    type:
                        response.headers["content-type"] ||
                        "application/octet-stream"
                }
            );

            const url = window.URL.createObjectURL(blob);

            const link = document.createElement("a");

            const extension = (item.fileType || "")
                .replace(/^\./, "");

            const fileName =
                item.title || "TaiLieu";

            link.href = url;

            link.download = extension
                ? `${fileName}.${extension}`
                : fileName;

            document.body.appendChild(link);

            link.click();

            link.remove();

            setTimeout(() => {
                window.URL.revokeObjectURL(url);
            }, 1000);

            setMessage("Tải xuống tài liệu thành công!");

            try {

                const updated = await favoriteApi.getAll();

                setFavorites(getList(updated));

            } catch (refreshError) {

                console.error(refreshError);
            }

        } catch (err) {

            console.error(err);

            setError("Không thể tải xuống tài liệu.");

        } finally {

            setBusy(false);
        }
    };

    if (loading) {

        return (
            <div className="favorites-loading">

                <div className="spinner-border text-primary">
                </div>

                <p>Đang tải tài liệu yêu thích...</p>

            </div>
        );
    }

    return (

        <div className="favorites-page">

            {/* Banner */}

            <div className="favorites-banner">

                <i className="bi bi-heart-fill"></i>

                <h1>Tài liệu yêu thích</h1>

                <p>
                    Lưu trữ và quản lý những tài liệu
                    học tập mà bạn quan tâm.
                </p>

                <span className="favorites-total">

                    <i className="bi bi-heart me-2"></i>

                    {documents.length} tài liệu yêu thích

                </span>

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

            {/* Bộ lọc */}

            <div className="favorites-filter">

                <h5>

                    <i className="bi bi-funnel me-2"></i>

                    Tìm kiếm và sắp xếp

                </h5>

                <div className="favorites-filter-row">

                    <div className="favorites-search">

                        <i className="bi bi-search"></i>

                        <input
                            type="text"
                            placeholder="Tìm tài liệu yêu thích..."
                            value={keyword}
                            onChange={(e) =>
                                setKeyword(e.target.value)
                            }
                        />

                    </div>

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

                        <option value="name">
                            Tên A - Z
                        </option>

                        <option value="downloads">
                            Lượt tải nhiều nhất
                        </option>

                    </select>

                    <button
                        className="btn btn-outline-secondary"
                        onClick={() => {
                            setKeyword("");
                            setSortBy("newest");
                        }}
                    >

                        <i className="bi bi-arrow-counterclockwise me-2"></i>

                        Xóa bộ lọc

                    </button>

                </div>

            </div>

            {/* Tiêu đề danh sách */}

            <div className="favorites-heading">

                <h5>Danh sách tài liệu yêu thích</h5>

                <small>

                    Tìm thấy {filteredDocuments.length} tài liệu

                </small>

            </div>

            {/* Không có tài liệu */}

            {filteredDocuments.length === 0 ? (

                <div className="favorites-empty">

                    <i className="bi bi-heart"></i>

                    <h4>Không tìm thấy tài liệu yêu thích</h4>

                    <p>

                        Khám phá kho tài liệu và lưu lại
                        những tài liệu bạn quan tâm.

                    </p>

                    <Link
                        to="/student/documents"
                        className="btn btn-primary"
                    >

                        <i className="bi bi-folder2-open me-2"></i>

                        Khám phá kho tài liệu

                    </Link>

                </div>

            ) : (

                <div className="favorites-grid">

                    {filteredDocuments.map((item) => (

                        <div
                            className="favorite-card"
                            key={item.documentId}
                        >

                            <div className="favorite-card-top">

                                <div className="favorite-file-icon">

                                    <i className="bi bi-file-earmark-text-fill"></i>

                                </div>

                                <span className="favorite-file-type">

                                    {item.fileType?.toUpperCase() ||
                                        "FILE"}

                                </span>

                                <button
                                    type="button"
                                    className="favorite-heart"
                                    title="Bỏ yêu thích"
                                    aria-label="Bỏ yêu thích"
                                    disabled={busy}
                                    onClick={() =>
                                        handleRemove(item)
                                    }
                                >

                                    <i className="bi bi-heart-fill"></i>

                                </button>

                            </div>

                            <div className="favorite-card-body">

                                <small className="favorite-subject">

                                    {item.subjectName ||
                                        item.subject?.subjectName ||
                                        "Tài liệu học tập"}

                                </small>

                                <h5>

                                    {item.title}

                                </h5>

                                <p className="favorite-description">

                                    {item.description ||
                                        "Chưa có mô tả tài liệu."}

                                </p>

                                <div className="favorite-author">

                                    <i className="bi bi-person-circle"></i>

                                    {item.userName ||
                                        item.fullName ||
                                        item.user?.fullName ||
                                        "Thành viên LearningHub"}

                                </div>

                            </div>

                            <div className="favorite-card-stats">

                                <span>

                                    <i className="bi bi-eye"></i>

                                    {item.viewCount || 0}

                                </span>

                                <span>

                                    <i className="bi bi-download"></i>

                                    {item.downloadCount || 0}

                                </span>

                                <span>

                                    <i className="bi bi-hdd"></i>

                                    {formatSize(item.fileSize)}

                                </span>

                            </div>

                            <div className="favorite-card-actions">

                                <Link
                                    to={`/student/documents/${item.documentId}`}
                                    className="btn btn-outline-primary"
                                >

                                    <i className="bi bi-eye me-2"></i>

                                    Xem chi tiết

                                </Link>

                                <button
                                    type="button"
                                    className="btn btn-primary"
                                    disabled={busy}
                                    onClick={() =>
                                        handleDownload(item)
                                    }
                                >

                                    <i className="bi bi-download me-2"></i>

                                    Tải xuống

                                </button>

                            </div>

                        </div>

                    ))}

                </div>

            )}

        </div>
    );
}