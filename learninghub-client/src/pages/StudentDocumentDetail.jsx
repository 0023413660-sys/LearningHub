import { useEffect, useState, useCallback } from "react";
import { useParams, Link } from "react-router-dom";

import useAuth from "../contexts/useAuth";
import documentApi from "../api/documentApi";
import commentApi from "../api/commentApi";
import ratingApi from "../api/ratingApi";

import "../styles/document-detail.css";

function getData(response) {
    return response?.data ?? response;
}

function getList(response, key) {
    const data = getData(response);

    return Array.isArray(data)
        ? data
        : data?.[key] || [];
}

export default function StudentDocumentDetail() {

    const { id } = useParams();
    const { user } = useAuth();

    const documentId = Number(id);

    const [document, setDocument] = useState(null);
    const [comments, setComments] = useState([]);
    const [ratingInfo, setRatingInfo] = useState({});
    const [favorite, setFavorite] = useState(false);

    const [content, setContent] = useState("");
    const [editingId, setEditingId] = useState(null);
    const [stars, setStars] = useState(0);

    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    // Hiển thị thông báo lỗi
    const showError = (err) => {
        const data = err.response?.data;

        setError(
            typeof data === "string"
                ? data
                : data?.message ||
                  "Thao tác thất bại. Vui lòng thử lại."
        );

        setMessage("");
    };

    // Lấy danh sách bình luận
    const loadComments = useCallback(async () => {
        const response =
            await commentApi.getByDocument(documentId);

        setComments(
            getList(response, "comments")
        );
    }, [documentId]);

    // Lấy thông tin đánh giá
    const loadRatings = useCallback(async () => {
        const response =
            await ratingApi.getByDocument(documentId);

        setRatingInfo(getData(response) || {});
    }, [documentId]);

    // Lấy dữ liệu chi tiết
    useEffect(() => {

        let active = true;

        const loadData = async () => {
            setLoading(true);
            setError("");

            try {
                const response =
                    await documentApi.getById(documentId);

                if (!active) return;

                const data = getData(response);

                setDocument(data.document ?? data);

                const results = await Promise.allSettled([
                    commentApi.getByDocument(documentId),
                    ratingApi.getByDocument(documentId),
                    documentApi.getFavorites()
                ]);

                if (!active) return;

                if (results[0].status === "fulfilled") {
                    setComments(
                        getList(results[0].value, "comments")
                    );
                }

                if (results[1].status === "fulfilled") {
                    setRatingInfo(
                        getData(results[1].value) || {}
                    );
                }

                if (results[2].status === "fulfilled") {
                    const favorites = getList(
                        results[2].value,
                        "favorites"
                    );

                    setFavorite(
                        favorites.some(
                            (item) =>
                                Number(
                                    item.documentId ??
                                    item.document?.documentId
                                ) === documentId
                        )
                    );
                }

                if (
                    results.some(
                        (item) => item.status === "rejected"
                    )
                ) {
                    setError(
                        "Một số dữ liệu phụ chưa tải được."
                    );
                }

            } catch (err) {
                if (active) {
                    showError(err);
                    setDocument(null);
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

    }, [documentId]);

    // Tải xuống tài liệu
    const handleDownload = async () => {

        setBusy(true);
        setError("");
        setMessage("");

        try {
            const response =
                await documentApi.download(documentId);

            const blob = response.data ?? response;

            if (!(blob instanceof Blob)) {
                throw new Error("Dữ liệu file không hợp lệ");
            }

            const url = URL.createObjectURL(blob);

            const link =
                window.document.createElement("a");

            const extension = (
                document.fileType || ""
            ).replace(/^\./, "");

            link.href = url;

            link.download = extension
                ? `${document.title}.${extension}`
                : document.title;

            window.document.body.appendChild(link);

            link.click();
            link.remove();

            setTimeout(() => {
                URL.revokeObjectURL(url);
            }, 1000);

            setDocument((prev) => ({
                ...prev,
                downloadCount:
                    (prev.downloadCount || 0) + 1
            }));

            setMessage("Tải xuống tài liệu thành công!");

        } catch (err) {
            showError(err);
        } finally {
            setBusy(false);
        }
    };

    // Thêm hoặc xóa yêu thích
    const handleFavorite = async () => {

        setBusy(true);
        setError("");
        setMessage("");

        try {
            if (favorite) {
                await documentApi.removeFavorite(documentId);

                setFavorite(false);

                setMessage(
                    "Đã xóa khỏi danh sách yêu thích."
                );

            } else {
                await documentApi.addFavorite(documentId);

                setFavorite(true);

                setMessage(
                    "Đã thêm tài liệu vào danh sách yêu thích."
                );
            }

        } catch (err) {
            showError(err);
        } finally {
            setBusy(false);
        }
    };

    // Gửi hoặc sửa bình luận
    const handleComment = async (e) => {

        e.preventDefault();

        if (!content.trim()) {
            setError("Vui lòng nhập nội dung bình luận.");
            return;
        }

        setBusy(true);
        setError("");
        setMessage("");

        try {
            if (editingId) {
                await commentApi.update(editingId, {
                    content: content.trim()
                });

                setMessage(
                    "Cập nhật bình luận thành công."
                );

            } else {
                await commentApi.create({
                    documentId,
                    content: content.trim()
                });

                setMessage("Gửi bình luận thành công.");
            }

            setContent("");
            setEditingId(null);

            await loadComments();

        } catch (err) {
            showError(err);
        } finally {
            setBusy(false);
        }
    };

    // Chọn bình luận cần sửa
    const handleEditComment = (comment) => {
        setEditingId(comment.commentId);
        setContent(comment.content || "");
    };

    // Hủy chỉnh sửa
    const handleCancelEdit = () => {
        setEditingId(null);
        setContent("");
    };

    // Xóa bình luận
    const handleDeleteComment = async (commentId) => {

        if (!window.confirm(
            "Bạn có chắc muốn xóa bình luận này?"
        )) {
            return;
        }

        setBusy(true);
        setError("");

        try {
            await commentApi.remove(commentId);

            if (editingId === commentId) {
                handleCancelEdit();
            }

            await loadComments();

            setMessage("Xóa bình luận thành công.");

        } catch (err) {
            showError(err);
        } finally {
            setBusy(false);
        }
    };

    // Báo cáo bình luận vi phạm
    const handleReportComment = async (commentId) => {
        const reason = window.prompt(
            "Nhập lý do báo cáo bình luận này:"
        );

        // Người dùng nhấn Cancel
        if (reason === null) return;

        if (!reason.trim()) {
            setError("Vui lòng nhập lý do báo cáo.");
            setMessage("");
            return;
        }

        setBusy(true);
        setError("");
        setMessage("");

        try {
            // Lấy token theo cách lưu token của ứng dụng
            const tokenKeys = ["token", "accessToken", "authToken"];
            let token = null;

            for (const key of tokenKeys) {
                const storedValue = localStorage.getItem(key);
                if (!storedValue) continue;

                try {
                    const parsed = JSON.parse(storedValue);
                    token = typeof parsed === "string"
                        ? parsed
                        : parsed.token || parsed.accessToken || storedValue;
                } catch {
                    token = storedValue;
                }

                if (token) break;
            }

            if (!token) {
                throw new Error(
                    "Không tìm thấy token đăng nhập. Vui lòng đăng nhập lại."
                );
            }

            // API này dùng cùng cấu trúc request đã kiểm tra trên Swagger
            const response = await fetch(
                "https://localhost:7011/api/Reports",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "Accept": "application/json",
                        "Authorization": `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        documentId: null,
                        commentId: Number(commentId),
                        reason: reason.trim()
                    })
                }
            );

            const data = await response.json().catch(() => ({}));

            if (!response.ok) {
                throw new Error(
                    data?.message ||
                    data?.title ||
                    `Gửi báo cáo thất bại (HTTP ${response.status}).`
                );
            }

            setMessage(
                data?.message || "Gửi báo cáo vi phạm thành công."
            );
        } catch (err) {
            showError(err);
        } finally {
            setBusy(false);
        }
    };

    // Gửi đánh giá
    const handleRating = async () => {

        if (stars < 1 || stars > 5) {
            setError("Vui lòng chọn từ 1 đến 5 sao.");
            return;
        }

        setBusy(true);
        setError("");
        setMessage("");

        try {
            await ratingApi.create({
                documentId,
                stars
            });

            await loadRatings();

            setMessage("Đánh giá tài liệu thành công!");

        } catch (err) {
            if (err.response?.status === 409) {
                setError(
                    "Bạn đã đánh giá tài liệu này trước đó."
                );
            } else {
                showError(err);
            }
        } finally {
            setBusy(false);
        }
    };

    // Định dạng ngày
    const formatDate = (value) => {
        if (!value) return "Chưa cập nhật";

        return new Date(value).toLocaleString("vi-VN");
    };

    // Định dạng dung lượng
    const formatSize = (bytes) => {
        if (!bytes) return "0 KB";

        if (bytes >= 1024 * 1024) {
            return (
                (bytes / (1024 * 1024)).toFixed(2) +
                " MB"
            );
        }

        return (bytes / 1024).toFixed(2) + " KB";
    };

    const averageRating = Number(
        ratingInfo.averageRating ??
        ratingInfo.averageStars ??
        0
    );

    const totalRatings =
        ratingInfo.totalRatings ??
        ratingInfo.ratingCount ??
        0;

    if (loading) {
        return (
            <div className="detail-loading">
                <div className="spinner-border text-primary"></div>
                <p>Đang tải chi tiết tài liệu...</p>
            </div>
        );
    }

    if (!document) {
        return (
            <div className="detail-empty">

                <i className="bi bi-folder-x"></i>

                <h3>Không tìm thấy tài liệu</h3>

                <p>{error}</p>

                <Link
                    to="/student/documents"
                    className="btn btn-primary"
                >
                    Quay lại kho tài liệu
                </Link>

            </div>
        );
    }

    return (
        <div className="document-detail-page">

            {/* Quay lại */}
            <Link
                to="/student/documents"
                className="detail-back"
            >
                <i className="bi bi-arrow-left"></i>
                Quay lại kho tài liệu
            </Link>

            {/* Thông báo */}
            {message && (
                <div className="alert alert-success">
                    {message}
                </div>
            )}

            {error && (
                <div className="alert alert-danger">
                    {error}
                </div>
            )}

            {/* Thông tin tài liệu */}
            <div className="detail-banner">

                <div className="detail-file-icon">
                    <i className="bi bi-file-earmark-text-fill"></i>
                </div>

                <div className="detail-banner-content">

                    <span className="detail-file-type">
                        {document.fileType?.toUpperCase()}
                    </span>

                    <h1>{document.title}</h1>

                    <p>
                        {document.description ||
                            "Chưa có mô tả tài liệu."}
                    </p>

                    <div className="detail-banner-stats">

                        <span>
                            <i className="bi bi-eye"></i>
                            {document.viewCount || 0} lượt xem
                        </span>

                        <span>
                            <i className="bi bi-download"></i>
                            {document.downloadCount || 0} lượt tải
                        </span>

                        <span>
                            <i className="bi bi-star-fill"></i>
                            {averageRating.toFixed(1)} / 5
                        </span>

                    </div>

                </div>

            </div>

            <div className="detail-layout">

                <div className="detail-left">

                    {/* Thông tin chi tiết */}
                    <section className="detail-card">

                        <h4>
                            <i className="bi bi-info-circle"></i>
                            Thông tin tài liệu
                        </h4>

                        <div className="detail-info-grid">

                            <div>
                                <small>Môn học</small>
                                <strong>
                                    {document.subjectName ||
                                     document.subject?.subjectName ||
                                     "Chưa cập nhật"}
                                </strong>
                            </div>

                            <div>
                                <small>Danh mục</small>
                                <strong>
                                    {document.categoryName ||
                                     document.category?.categoryName ||
                                     "Chưa cập nhật"}
                                </strong>
                            </div>

                            <div>
                                <small>Người đăng</small>
                                <strong>
                                    {document.fullName ||
                                     document.userName ||
                                     document.user?.fullName ||
                                     "Thành viên LearningHub"}
                                </strong>
                            </div>

                            <div>
                                <small>Dung lượng</small>
                                <strong>
                                    {formatSize(document.fileSize)}
                                </strong>
                            </div>

                            <div>
                                <small>Định dạng</small>
                                <strong>
                                    {document.fileType?.toUpperCase()}
                                </strong>
                            </div>

                            <div>
                                <small>Ngày đăng</small>
                                <strong>
                                    {formatDate(document.createdAt)}
                                </strong>
                            </div>

                        </div>

                    </section>

                    {/* Mô tả */}
                    <section className="detail-card">

                        <h4>
                            <i className="bi bi-file-text"></i>
                            Mô tả tài liệu
                        </h4>

                        <p className="detail-description">
                            {document.description ||
                                "Chưa có mô tả."}
                        </p>

                    </section>

                    {/* Bình luận */}
                    <section className="detail-card">

                        <h4>
                            <i className="bi bi-chat-dots"></i>
                            Bình luận ({comments.length})
                        </h4>

                        <form onSubmit={handleComment}>

                            <textarea
                                className="detail-comment-input"
                                rows={4}
                                value={content}
                                maxLength={1000}
                                placeholder="Nhập bình luận của bạn..."
                                onChange={(e) =>
                                    setContent(e.target.value)
                                }
                            />

                            <div className="detail-comment-actions">

                                <button
                                    type="submit"
                                    disabled={busy}
                                    className="btn btn-primary"
                                >
                                    <i className="bi bi-send me-2"></i>

                                    {editingId
                                        ? "Cập nhật bình luận"
                                        : "Gửi bình luận"}
                                </button>

                                {editingId && (
                                    <button
                                        type="button"
                                        className="btn btn-secondary"
                                        onClick={handleCancelEdit}
                                    >
                                        Hủy
                                    </button>
                                )}

                            </div>

                        </form>

                        <div className="detail-comments-list">

                            {comments.length === 0 && (
                                <p className="text-muted text-center py-4">
                                    Chưa có bình luận nào.
                                    Hãy là người bình luận đầu tiên!
                                </p>
                            )}

                            {comments.map((comment) => {

                                const isOwner =
                                    user?.userId != null &&
                                    Number(user.userId) ===
                                    Number(comment.userId);

                                return (

                                    <div
                                        className="detail-comment"
                                        key={comment.commentId}
                                    >

                                        <div className="comment-avatar">
                                            <i className="bi bi-person-fill"></i>
                                        </div>

                                        <div className="comment-body">

                                            <strong>
                                                {comment.fullName ||
                                                 comment.userName ||
                                                 comment.user?.fullName ||
                                                 "Thành viên LearningHub"}
                                            </strong>

                                            <small>
                                                {formatDate(
                                                    comment.createdAt
                                                )}
                                            </small>

                                            <p>{comment.content}</p>

                                            {isOwner && (

                                                <div className="comment-buttons">

                                                    <button
                                                        disabled={busy}
                                                        onClick={() =>
                                                            handleEditComment(comment)
                                                        }
                                                    >
                                                        <i className="bi bi-pencil"></i>
                                                        Sửa
                                                    </button>

                                                    <button
                                                        disabled={busy}
                                                        className="comment-delete"
                                                        onClick={() =>
                                                            handleDeleteComment(
                                                                comment.commentId
                                                            )
                                                        }
                                                    >
                                                        <i className="bi bi-trash"></i>
                                                        Xóa
                                                    </button>

                                                </div>

                                            )}

                                            {/* Chỉ hiển thị nút báo cáo với bình luận của người khác */}
                                            {!isOwner && (
                                                <div className="comment-buttons">
                                                    <button
                                                        type="button"
                                                        disabled={busy}
                                                        className="comment-report"
                                                        onClick={() =>
                                                            handleReportComment(comment.commentId)
                                                        }
                                                        style={{ color: "#dc3545" }}
                                                    >
                                                        <i className="bi bi-flag"></i>
                                                        Báo cáo vi phạm
                                                    </button>
                                                </div>
                                            )}

                                        </div>

                                    </div>

                                );
                            })}

                        </div>

                    </section>

                </div>

                <div className="detail-right">

                    {/* Tải xuống */}
                    <section className="detail-card">

                        <h4>
                            <i className="bi bi-download"></i>
                            Tải tài liệu
                        </h4>

                        <p className="text-muted">
                            Tải tài liệu về máy để học tập
                            và nghiên cứu.
                        </p>

                        <button
                            className="detail-download-btn"
                            onClick={handleDownload}
                            disabled={busy}
                        >
                            <i className="bi bi-download"></i>
                            Tải xuống tài liệu
                        </button>

                        <button
                            className={
                                favorite
                                    ? "detail-favorite-btn selected"
                                    : "detail-favorite-btn"
                            }
                            onClick={handleFavorite}
                            disabled={busy}
                        >
                            <i className={
                                favorite
                                    ? "bi bi-heart-fill"
                                    : "bi bi-heart"
                            }></i>

                            {favorite
                                ? "Bỏ yêu thích"
                                : "Thêm vào yêu thích"}

                        </button>

                    </section>

                    {/* Đánh giá */}
                    <section className="detail-card">

                        <h4>
                            <i className="bi bi-star"></i>
                            Đánh giá tài liệu
                        </h4>

                        <div className="rating-summary">

                            <strong>
                                {averageRating.toFixed(1)}
                            </strong>

                            <div className="rating-display">

                                {[1, 2, 3, 4, 5].map((star) => (

                                    <i
                                        key={star}
                                        className={
                                            star <= Math.round(averageRating)
                                                ? "bi bi-star-fill"
                                                : "bi bi-star"
                                        }
                                    ></i>

                                ))}

                            </div>

                            <small>
                                {totalRatings} lượt đánh giá
                            </small>

                        </div>

                        <hr />

                        <p>Chọn số sao đánh giá của bạn:</p>

                        <div className="rating-select">

                            {[1, 2, 3, 4, 5].map((star) => (

                                <button
                                    key={star}
                                    type="button"
                                    aria-label={`Đánh giá ${star} sao`}
                                    onClick={() => setStars(star)}
                                    disabled={busy}
                                >
                                    <i className={
                                        star <= stars
                                            ? "bi bi-star-fill"
                                            : "bi bi-star"
                                    }></i>
                                </button>

                            ))}

                        </div>

                        <button
                            className="detail-rating-btn"
                            disabled={busy || stars === 0}
                            onClick={handleRating}
                        >
                            Gửi đánh giá
                        </button>

                    </section>

                </div>

            </div>

        </div>
    );
}