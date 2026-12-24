
import { useCallback, useEffect, useState } from "react";
import adminCommentsApi from "../api/adminCommentsApi";
import "../styles/admin-comments.css";

const EMPTY_STATS = {
    totalComments: 0,
    visibleComments: 0,
    hiddenComments: 0,
    todayComments: 0
};

export default function AdminComments() {
    const [comments, setComments] = useState([]);
    const [stats, setStats] = useState(EMPTY_STATS);
    const [keyword, setKeyword] = useState("");
    const [visibility, setVisibility] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // =====================================
    // 1. TẢI THỐNG KÊ BÌNH LUẬN
    // =====================================
    

    // =====================================
    // 2. TẢI DANH SÁCH BÌNH LUẬN
    // =====================================
    // TẢI THỐNG KÊ BÌNH LUẬN
const loadStatistics = useCallback(async () => {
    try {
        const response = await adminCommentsApi.getStatistics();

        const data = response?.data ?? response;

        console.log("Thống kê bình luận:", data);

        setStats({
            totalComments: Number(data?.totalComments ?? 0),
            visibleComments: Number(data?.visibleComments ?? 0),
            hiddenComments: Number(data?.hiddenComments ?? 0),
            todayComments: Number(data?.todayComments ?? 0)
        });

    } catch (error) {
        console.error("Lỗi tải thống kê:", error);
    }
}, []);
    const loadComments = useCallback(async (params = {}) => {
        try {
            setLoading(true);
            setError("");

            const response = await adminCommentsApi.getAll(params);

            const data = response?.data ?? response;

            const rows = Array.isArray(data)
                ? data
                : data?.items ??
                  data?.Items ??
                  data?.data ??
                  data?.comments ??
                  [];

            setComments(Array.isArray(rows) ? rows : []);

        } catch (err) {
            console.error("Lỗi tải danh sách bình luận:", err);

            setError(
                err.response?.data?.message ||
                "Không thể tải danh sách bình luận. Vui lòng kiểm tra quyền Admin."
            );

            setComments([]);

        } finally {
            setLoading(false);
        }
    }, []);

    // =====================================
    
// 3. TẢI DỮ LIỆU KHI MỞ TRANG
useEffect(() => {
    let cancelled = false;

    Promise.resolve().then(() => {
        if (cancelled) return;

        loadStatistics();
        loadComments();
    });

    return () => {
        cancelled = true;
    };
}, [loadStatistics, loadComments]);

    // =====================================
    // 4. THAM SỐ TÌM KIẾM
    // =====================================
    const getSearchParams = () => {
        const params = {};

        if (keyword.trim()) {
            params.keyword = keyword.trim();
        }

        if (visibility !== "") {
            params.isVisible = visibility === "true";
        }

        return params;
    };

    // Tìm kiếm
    const handleSearch = () => {
        loadComments(getSearchParams());
    };

    // Đặt lại
    const handleReset = () => {
        setKeyword("");
        setVisibility("");
        loadComments({});
    };

    // Làm mới
    const handleRefresh = async () => {
        await Promise.all([
            loadComments(getSearchParams()),
            loadStatistics()
        ]);
    };

    // =====================================
    // 5. ẨN / KHÔI PHỤC BÌNH LUẬN
    // =====================================
   
const handleVisibility = async (item) => {
    // Lấy ID bình luận
    const id = item.commentId ?? item.CommentId ?? item.id ?? item.Id;

    // Lấy trạng thái hiện tại
    const status = item.isVisible ?? item.IsVisible;

    // Kiểm tra dữ liệu
    console.log("Bình luận được chọn:", item);
    console.log("ID:", id);
    console.log("Trạng thái:", status);

    if (id == null) {
        alert("Không tìm thấy ID bình luận!");
        return;
    }

    if (status == null) {
        alert("Không tìm thấy trạng thái bình luận!");
        return;
    }

    const isVisible =
        status === true ||
        status === 1 ||
        status === "true";

    const actionText = isVisible ? "ẩn" : "khôi phục";

    if (!window.confirm(
        `Bạn có chắc chắn muốn ${actionText} bình luận #${id}?`
    )) {
        return;
    }

    try {
        let response;

        if (isVisible) {
            response = await adminCommentsApi.hide(id);
        } else {
            response = await adminCommentsApi.restore(id);
        }

        console.log("Kết quả API:", response);

        alert(
            isVisible
                ? "Ẩn bình luận thành công!"
                : "Khôi phục bình luận thành công!"
        );

        // Tải lại danh sách và thống kê
        await loadComments(getSearchParams());
        await loadStatistics();

    } catch (err) {
        console.error("Lỗi cập nhật bình luận:", err);

        alert(
            err.response?.data?.message ||
            err.message ||
            "Không thể cập nhật trạng thái bình luận!"
        );
    }
};


    // =====================================
    // 6. XÓA MỀM BÌNH LUẬN
    // =====================================
    const handleDelete = async (id) => {
        const confirmed = window.confirm(
            `Bạn có chắc chắn muốn xóa bình luận #${id}?`
        );

        if (!confirmed) return;

        try {
            await adminCommentsApi.delete(id);

            await Promise.all([
                loadComments(getSearchParams()),
                loadStatistics()
            ]);

            window.alert("Xóa mềm bình luận thành công!");

        } catch (err) {
            console.error("Lỗi xóa bình luận:", err);

            window.alert(
                err.response?.data?.message ||
                "Không thể xóa bình luận."
            );
        }
    };

    // =====================================
    // 7. ĐỊNH DẠNG NGÀY GIỜ
    // =====================================
    const formatDate = (date) => {
        if (!date) return "Không có dữ liệu";

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {
            return "Không hợp lệ";
        }

        return parsedDate.toLocaleString("vi-VN");
    };

    // =====================================
    // 8. GIAO DIỆN QUẢN LÝ BÌNH LUẬN
    // =====================================
    return (
        <div className="admin-comments">

            {/* TIÊU ĐỀ */}
            <div className="comments-header">
                <div>
                    <h2>Quản lý bình luận</h2>

                    <p>
                        Quản lý, theo dõi và kiểm duyệt bình luận
                        trên hệ thống LearningHub.
                    </p>
                </div>
            </div>

            {/* THỐNG KÊ */}
            <div className="comments-stats">

                <div className="comment-stat-card blue">
                    <div className="stat-icon">💬</div>
                    <div>
                        <span>Tổng bình luận</span>
                        <h3>{stats.totalComments}</h3>
                    </div>
                </div>

                <div className="comment-stat-card green">
                    <div className="stat-icon">✓</div>
                    <div>
                        <span>Đang hiển thị</span>
                        <h3>{stats.visibleComments}</h3>
                    </div>
                </div>

                <div className="comment-stat-card orange">
                    <div className="stat-icon">◉</div>
                    <div>
                        <span>Đã ẩn</span>
                        <h3>{stats.hiddenComments}</h3>
                    </div>
                </div>

                <div className="comment-stat-card purple">
                    <div className="stat-icon">📅</div>
                    <div>
                        <span>Bình luận hôm nay</span>
                        <h3>{stats.todayComments}</h3>
                    </div>
                </div>

            </div>

            {/* DANH SÁCH BÌNH LUẬN */}
            <div className="comments-content">

                <div className="comments-title">
                    <h3>Danh sách bình luận</h3>

                    <span>
                        {comments.length} bình luận
                    </span>
                </div>

                {/* TÌM KIẾM VÀ LỌC */}
                <div className="comments-filter">

                    <input
                        type="text"
                        placeholder="Tìm theo nội dung hoặc tên người dùng..."
                        value={keyword}
                        onChange={(e) => setKeyword(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === "Enter") {
                                handleSearch();
                            }
                        }}
                    />

                    <select
                        value={visibility}
                        onChange={(e) => setVisibility(e.target.value)}
                    >
                        <option value="">Tất cả trạng thái</option>
                        <option value="true">Đang hiển thị</option>
                        <option value="false">Đã ẩn</option>
                    </select>

                    <button
                        type="button"
                        className="btn-search"
                        onClick={handleSearch}
                        disabled={loading}
                    >
                        Tìm kiếm
                    </button>

                    <button
                        type="button"
                        className="btn-reset"
                        onClick={handleReset}
                        disabled={loading}
                    >
                        Đặt lại
                    </button>

                    <button
                        type="button"
                        className="btn-refresh"
                        onClick={handleRefresh}
                        disabled={loading}
                    >
                        ↻ Làm mới
                    </button>

                </div>

                {/* THÔNG BÁO LỖI */}
                {error && (
                    <div className="comments-error">
                        {error}
                    </div>
                )}

                {/* BẢNG DỮ LIỆU */}
                <div className="comments-table-wrapper">

                    <table className="comments-table">

                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>NGƯỜI BÌNH LUẬN</th>
                                <th>TÀI LIỆU</th>
                                <th>NỘI DUNG</th>
                                <th>THỜI GIAN</th>
                                <th>TRẠNG THÁI</th>
                                <th>THAO TÁC</th>
                            </tr>
                        </thead>

                        <tbody>

                            {loading ? (
                                <tr>
                                    <td colSpan="7" className="empty-row">
                                        Đang tải dữ liệu...
                                    </td>
                                </tr>

                            ) : comments.length === 0 ? (
                                <tr>
                                    <td colSpan="7" className="empty-row">
                                        Không tìm thấy bình luận.
                                    </td>
                                </tr>

                            ) : (
                                comments.map((item) => {
                                    const id = item.commentId ?? item.CommentId;
                                    const isVisible = item.isVisible ?? item.IsVisible;

                                    return (
                                        <tr key={id}>

                                            <td>#{id}</td>

                                            <td>
                                                <strong>
                                                    {item.fullName ?? item.FullName ?? "Người dùng"}
                                                </strong>

                                                <small>
                                                    {item.email ?? item.Email ?? ""}
                                                </small>
                                            </td>

                                            <td>
                                                {item.documentTitle ??
                                                    item.DocumentTitle ??
                                                    (item.documentId
                                                        ? `Tài liệu #${item.documentId}`
                                                        : item.courseId
                                                            ? `Khóa học #${item.courseId}`
                                                            : "Không xác định")}
                                            </td>

                                            <td className="comment-content-cell">
                                                {item.content ?? item.Content ?? ""}
                                            </td>

                                            <td>
                                                {formatDate(
                                                    item.createdAt ?? item.CreatedAt
                                                )}
                                            </td>

                                            <td>
                                                <span
                                                    className={
                                                        isVisible
                                                            ? "status-visible"
                                                            : "status-hidden"
                                                    }
                                                >
                                                    {isVisible
                                                        ? "Đang hiển thị"
                                                        : "Đã ẩn"}
                                                </span>
                                            </td>

                                            {/* CÁC NÚT THAO TÁC */}
                                            <td className="comment-actions">

                                                {isVisible ? (
                                                    <button
                                                        type="button"
                                                        className="btn-hide-comment"
                                                        onClick={() => handleVisibility(item)}
                                                        title="Ẩn bình luận"
                                                    >
                                                        Ẩn
                                                    </button>
                                                ) : (
                                                    <button
                                                        type="button"
                                                        className="btn-restore-comment"
                                                        onClick={() => handleVisibility(item)}
                                                        title="Khôi phục bình luận"
                                                    >
                                                        Khôi phục
                                                    </button>
                                                )}

                                                <button
                                                    type="button"
                                                    className="btn-delete-comment"
                                                    onClick={() => handleDelete(id)}
                                                    title="Xóa bình luận"
                                                >
                                                    Xóa
                                                </button>

                                            </td>

                                        </tr>
                                    );
                                })
                            )}

                        </tbody>

                    </table>

                </div>

                {/* CHÂN BẢNG */}
                <div className="comments-footer">
                    Hiển thị {comments.length} bình luận
                </div>

            </div>
        </div>
    );
}
