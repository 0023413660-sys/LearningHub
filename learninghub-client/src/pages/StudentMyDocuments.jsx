import { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";

import documentApi from "../api/documentApi";

import "../styles/my-documents.css";

function getList(response, key) {
    const data = response?.data ?? response;

    return Array.isArray(data)
        ? data
        : Array.isArray(data?.[key])
            ? data[key]
            : [];
}

function formatSize(bytes) {
    if (!bytes) return "0 KB";

    if (bytes >= 1024 * 1024) {
        return (bytes / (1024 * 1024)).toFixed(2) + " MB";
    }

    return (bytes / 1024).toFixed(2) + " KB";
}

function formatDate(value) {
    if (!value) return "Chưa cập nhật";

    return new Date(value).toLocaleDateString("vi-VN");
}

function getStatus(status) {
    switch (status?.toLowerCase()) {
        case "approved":
            return {
                label: "Đã duyệt",
                className: "approved"
            };

        case "pending":
            return {
                label: "Chờ duyệt",
                className: "pending"
            };

        case "rejected":
            return {
                label: "Bị từ chối",
                className: "rejected"
            };

        default:
            return {
                label: status || "Không xác định",
                className: "unknown"
            };
    }
}

export default function StudentMyDocuments() {

    const [documents, setDocuments] = useState([]);
    const [subjects, setSubjects] = useState([]);
    const [categories, setCategories] = useState([]);

    const [keyword, setKeyword] = useState("");
    const [statusFilter, setStatusFilter] = useState("");

    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(false);

    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const [editingDocument, setEditingDocument] = useState(null);

    const [form, setForm] = useState({
        title: "",
        description: "",
        subjectId: "",
        categoryId: ""
    });

    // Lấy danh sách tài liệu của sinh viên
    const loadDocuments = useCallback(async () => {

        const response = await documentApi.getMyDocuments();

        setDocuments(
            getList(response, "documents").filter(
                (item) => item.status?.toLowerCase() !== "deleted"
            )
        );

    }, []);

    // Lấy dữ liệu ban đầu
    useEffect(() => {

        let active = true;

        const loadData = async () => {

            try {

                const [documentRes, subjectRes, categoryRes] =
                    await Promise.all([
                        documentApi.getMyDocuments(),
                        documentApi.getSubjects(),
                        documentApi.getCategories()
                    ]);

                if (!active) return;

                setDocuments(
                    getList(documentRes, "documents").filter(
                        (item) =>
                            item.status?.toLowerCase() !== "deleted"
                    )
                );

                setSubjects(
                    getList(subjectRes, "subjects")
                );

                setCategories(
                    getList(categoryRes, "categories")
                );

            } catch (err) {

                console.error(err);

                if (active) {
                    setError(
                        "Không thể tải danh sách tài liệu."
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

    // Thống kê
    const totalDocuments = documents.length;

    const approvedCount = documents.filter(
        (item) => item.status?.toLowerCase() === "approved"
    ).length;

    const pendingCount = documents.filter(
        (item) => item.status?.toLowerCase() === "pending"
    ).length;

    const rejectedCount = documents.filter(
        (item) => item.status?.toLowerCase() === "rejected"
    ).length;

    // Tìm kiếm và lọc
    const filteredDocuments = documents
        .filter((item) => {

            const searchText = keyword.trim().toLowerCase();

            const matchesKeyword =
                !searchText ||
                (item.title || "")
                    .toLowerCase()
                    .includes(searchText) ||
                (item.description || "")
                    .toLowerCase()
                    .includes(searchText);

            const matchesStatus =
                !statusFilter ||
                item.status?.toLowerCase() === statusFilter;

            return matchesKeyword && matchesStatus;

        })
        .sort(
            (a, b) =>
                new Date(b.createdAt || 0) -
                new Date(a.createdAt || 0)
        );

    // Hiển thị lỗi API
    const showError = (err) => {

        const data = err.response?.data;

        const validationErrors = data?.errors
            ? Object.values(data.errors).flat().join(" ")
            : "";

        setError(
            typeof data === "string"
                ? data
                : data?.message ||
                  validationErrors ||
                  "Thao tác thất bại. Vui lòng thử lại."
        );
    };

    // Lấy tên môn học
    const getSubjectName = (item) => {

        return item.subjectName ||
            item.subject?.subjectName ||
            subjects.find(
                (subject) =>
                    Number(subject.subjectId) ===
                    Number(item.subjectId)
            )?.subjectName ||
            "Chưa cập nhật";
    };

    // Lấy tên danh mục
    const getCategoryName = (item) => {

        return item.categoryName ||
            item.category?.categoryName ||
            categories.find(
                (category) =>
                    Number(category.categoryId) ===
                    Number(item.categoryId)
            )?.categoryName ||
            "Chưa cập nhật";
    };

    // Mở biểu mẫu chỉnh sửa
    const handleEdit = (item) => {

        setError("");
        setMessage("");

        setEditingDocument(item);

        setForm({
            title: item.title || "",
            description: item.description || "",
            subjectId: String(item.subjectId ?? ""),
            categoryId: String(item.categoryId ?? "")
        });
    };

    // Thay đổi dữ liệu biểu mẫu
    const handleChange = (e) => {

        const { name, value } = e.target;

        setForm((prev) => ({
            ...prev,
            [name]: value
        }));
    };

    // Đóng biểu mẫu
    const handleCloseEdit = () => {

        if (busy) return;

        setEditingDocument(null);
    };

    // Cập nhật tài liệu
    const handleUpdate = async (e) => {

        e.preventDefault();

        if (!editingDocument || busy) return;

        setError("");
        setMessage("");

        if (!form.title.trim()) {
            setError("Vui lòng nhập tên tài liệu.");
            return;
        }

        if (!form.description.trim()) {
            setError("Vui lòng nhập mô tả tài liệu.");
            return;
        }

        if (!form.subjectId || !form.categoryId) {
            setError("Vui lòng chọn môn học và danh mục.");
            return;
        }

        setBusy(true);

        try {

            await documentApi.update(
                editingDocument.documentId,
                {
                    title: form.title.trim(),
                    description: form.description.trim(),
                    subjectId: Number(form.subjectId),
                    categoryId: Number(form.categoryId)
                }
            );

            setEditingDocument(null);

            await loadDocuments();

            setMessage(
                "Cập nhật tài liệu thành công! " +
                "Tài liệu đã được gửi lại để xét duyệt."
            );

        } catch (err) {

            showError(err);

        } finally {

            setBusy(false);
        }
    };

    // Xóa tài liệu
    const handleDelete = async (item) => {

        if (busy) return;

        const confirmed = window.confirm(
            `Bạn có chắc muốn xóa tài liệu "${item.title}" không?`
        );

        if (!confirmed) return;

        setBusy(true);
        setError("");
        setMessage("");

        try {

            await documentApi.remove(item.documentId);

            await loadDocuments();

            setMessage("Xóa tài liệu thành công!");

        } catch (err) {

            showError(err);

        } finally {

            setBusy(false);
        }
    };

    // Làm mới bộ lọc
    const handleResetFilter = () => {

        setKeyword("");
        setStatusFilter("");
    };

    if (loading) {
        return (
            <div className="my-documents-loading">

                <div className="spinner-border text-primary"></div>

                <p>Đang tải tài liệu của bạn...</p>

            </div>
        );
    }

    return (
        <div className="my-documents-page">

            {/* Banner */}
            <div className="my-documents-banner">

                <div>

                    <i className="bi bi-folder2-open"></i>

                    <h1>Tài liệu của tôi</h1>

                    <p>
                        Quản lý tài liệu đã chia sẻ và theo dõi
                        trạng thái xét duyệt trên LearningHub.
                    </p>

                </div>

                <Link
                    to="/student/upload"
                    className="my-upload-link"
                >
                    <i className="bi bi-plus-circle"></i>
                    Tải lên tài liệu mới
                </Link>

            </div>

            {/* Thông báo */}
            {message && (
                <div className="alert alert-success">
                    <i className="bi bi-check-circle me-2"></i>
                    {message}
                </div>
            )}

            {error && !editingDocument && (
                <div className="alert alert-danger">
                    {error}
                </div>
            )}

            {/* Thống kê */}
            <div className="my-documents-stats">

                <div className="my-stat-card">

                    <div className="my-stat-icon blue">
                        <i className="bi bi-files"></i>
                    </div>

                    <div>
                        <strong>{totalDocuments}</strong>
                        <small>Tổng tài liệu</small>
                    </div>

                </div>

                <div className="my-stat-card">

                    <div className="my-stat-icon green">
                        <i className="bi bi-check-circle"></i>
                    </div>

                    <div>
                        <strong>{approvedCount}</strong>
                        <small>Đã duyệt</small>
                    </div>

                </div>

                <div className="my-stat-card">

                    <div className="my-stat-icon orange">
                        <i className="bi bi-clock-history"></i>
                    </div>

                    <div>
                        <strong>{pendingCount}</strong>
                        <small>Chờ duyệt</small>
                    </div>

                </div>

                <div className="my-stat-card">

                    <div className="my-stat-icon red">
                        <i className="bi bi-x-circle"></i>
                    </div>

                    <div>
                        <strong>{rejectedCount}</strong>
                        <small>Bị từ chối</small>
                    </div>

                </div>

            </div>

            {/* Tìm kiếm */}
            <div className="my-documents-filter">

                <h5>
                    <i className="bi bi-funnel me-2"></i>
                    Tìm kiếm và bộ lọc
                </h5>

                <div className="my-filter-row">

                    <div className="my-search-box">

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
                        value={statusFilter}
                        onChange={(e) =>
                            setStatusFilter(e.target.value)
                        }
                    >
                        <option value="">
                            Tất cả trạng thái
                        </option>

                        <option value="pending">
                            Chờ duyệt
                        </option>

                        <option value="approved">
                            Đã duyệt
                        </option>

                        <option value="rejected">
                            Bị từ chối
                        </option>

                    </select>

                    <button
                        className="btn btn-outline-secondary"
                        onClick={handleResetFilter}
                    >
                        <i className="bi bi-arrow-counterclockwise me-2"></i>
                        Xóa bộ lọc
                    </button>

                </div>

            </div>

            {/* Danh sách tài liệu */}
            <div className="my-documents-table-card">

                <div className="my-table-heading">

                    <h5>Danh sách tài liệu của tôi</h5>

                    <small>
                        Tìm thấy {filteredDocuments.length} tài liệu
                    </small>

                </div>

                {filteredDocuments.length === 0 ? (

                    <div className="my-documents-empty">

                        <i className="bi bi-folder-x"></i>

                        <h4>Không tìm thấy tài liệu</h4>

                        <p>
                            Hãy tải lên tài liệu mới hoặc
                            thay đổi bộ lọc tìm kiếm.
                        </p>

                        <Link
                            to="/student/upload"
                            className="btn btn-primary"
                        >
                            <i className="bi bi-cloud-upload me-2"></i>
                            Tải lên tài liệu
                        </Link>

                    </div>

                ) : (

                    <div className="table-responsive">

                        <table className="my-documents-table">

                            <thead>

                                <tr>
                                    <th>STT</th>
                                    <th>Tài liệu</th>
                                    <th>Môn học</th>
                                    <th>Danh mục</th>
                                    <th>Ngày đăng</th>
                                    <th>Lượt xem</th>
                                    <th>Lượt tải</th>
                                    <th>Trạng thái</th>
                                    <th>Thao tác</th>
                                </tr>

                            </thead>

                            <tbody>

                                {filteredDocuments.map((item, index) => {

                                    const status = getStatus(item.status);

                                    return (

                                        <tr key={item.documentId}>

                                            <td>{index + 1}</td>

                                            <td>

                                                <div className="my-document-name">

                                                    <div className="my-file-icon">
                                                        <i className="bi bi-file-earmark-text-fill"></i>
                                                    </div>

                                                    <div>

                                                        <strong>
                                                            {item.title}
                                                        </strong>

                                                        <small>
                                                            {item.fileType?.toUpperCase()}
                                                            {" • "}
                                                            {formatSize(item.fileSize)}
                                                        </small>

                                                    </div>

                                                </div>

                                            </td>

                                            <td>{getSubjectName(item)}</td>

                                            <td>{getCategoryName(item)}</td>

                                            <td>
                                                {formatDate(item.createdAt)}
                                            </td>

                                            <td>
                                                {item.viewCount || 0}
                                            </td>

                                            <td>
                                                {item.downloadCount || 0}
                                            </td>

                                            <td>

                                                <span
                                                    className={
                                                        `my-status ${status.className}`
                                                    }
                                                >
                                                    {status.label}
                                                </span>

                                            </td>

                                            <td>

                                                <div className="my-document-actions">

                                                    {status.className === "approved" && (

                                                        <Link
                                                            to={`/student/documents/${item.documentId}`}
                                                            className="my-action-btn view"
                                                            title="Xem chi tiết"
                                                        >
                                                            <i className="bi bi-eye"></i>
                                                        </Link>

                                                    )}

                                                    <button
                                                        className="my-action-btn edit"
                                                        title="Chỉnh sửa"
                                                        disabled={busy}
                                                        onClick={() =>
                                                            handleEdit(item)
                                                        }
                                                    >
                                                        <i className="bi bi-pencil-square"></i>
                                                    </button>

                                                    <button
                                                        className="my-action-btn delete"
                                                        title="Xóa tài liệu"
                                                        disabled={busy}
                                                        onClick={() =>
                                                            handleDelete(item)
                                                        }
                                                    >
                                                        <i className="bi bi-trash"></i>
                                                    </button>

                                                </div>

                                            </td>

                                        </tr>

                                    );
                                })}

                            </tbody>

                        </table>

                    </div>

                )}

            </div>

            {/* Hộp thoại chỉnh sửa */}
            {editingDocument && (

                <div className="my-modal-overlay">

                    <div
                        className="my-edit-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="edit-document-heading"
                    >

                        <div className="my-modal-header">

                            <h4 id="edit-document-heading">
                                <i className="bi bi-pencil-square me-2"></i>
                                Chỉnh sửa tài liệu
                            </h4>

                            <button
                                className="my-modal-close"
                                onClick={handleCloseEdit}
                                disabled={busy}
                                aria-label="Đóng"
                            >
                                <i className="bi bi-x-lg"></i>
                            </button>

                        </div>

                        <form onSubmit={handleUpdate}>

                            <div className="my-modal-body">

                                {error && (
                                    <div className="alert alert-danger">
                                        {error}
                                    </div>
                                )}

                                <div className="mb-3">

                                    <label className="form-label">
                                        Tên tài liệu
                                    </label>

                                    <input
                                        className="form-control"
                                        name="title"
                                        value={form.title}
                                        maxLength={200}
                                        onChange={handleChange}
                                        disabled={busy}
                                        required
                                    />

                                </div>

                                <div className="mb-3">

                                    <label className="form-label">
                                        Mô tả tài liệu
                                    </label>

                                    <textarea
                                        className="form-control"
                                        name="description"
                                        rows={5}
                                        value={form.description}
                                        maxLength={2000}
                                        onChange={handleChange}
                                        disabled={busy}
                                        required
                                    />

                                </div>

                                <div className="mb-3">

                                    <label className="form-label">
                                        Môn học
                                    </label>

                                    <select
                                        className="form-select"
                                        name="subjectId"
                                        value={form.subjectId}
                                        onChange={handleChange}
                                        disabled={busy}
                                        required
                                    >

                                        <option value="">
                                            Chọn môn học
                                        </option>

                                        {subjects.map((subject) => (

                                            <option
                                                key={subject.subjectId}
                                                value={subject.subjectId}
                                            >
                                                {subject.subjectName}
                                            </option>

                                        ))}

                                    </select>

                                </div>

                                <div className="mb-3">

                                    <label className="form-label">
                                        Danh mục
                                    </label>

                                    <select
                                        className="form-select"
                                        name="categoryId"
                                        value={form.categoryId}
                                        onChange={handleChange}
                                        disabled={busy}
                                        required
                                    >

                                        <option value="">
                                            Chọn danh mục
                                        </option>

                                        {categories.map((category) => (

                                            <option
                                                key={category.categoryId}
                                                value={category.categoryId}
                                            >
                                                {category.categoryName}
                                            </option>

                                        ))}

                                    </select>

                                </div>

                                <div className="alert alert-warning mb-0">

                                    <i className="bi bi-exclamation-triangle me-2"></i>

                                    Sau khi chỉnh sửa, tài liệu
                                    sẽ được gửi lại để Admin xét duyệt.

                                </div>

                            </div>

                            <div className="my-modal-footer">

                                <button
                                    type="button"
                                    className="btn btn-secondary"
                                    onClick={handleCloseEdit}
                                    disabled={busy}
                                >
                                    Hủy
                                </button>

                                <button
                                    type="submit"
                                    className="btn btn-primary"
                                    disabled={busy}
                                >

                                    {busy
                                        ? "Đang lưu..."
                                        : "Lưu thay đổi"}

                                </button>

                            </div>

                        </form>

                    </div>

                </div>

            )}

        </div>
    );
}