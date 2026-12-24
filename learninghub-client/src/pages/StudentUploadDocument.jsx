import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

import documentApi from "../api/documentApi";

import "../styles/upload-document.css";

const MAX_FILE_SIZE = 20 * 1024 * 1024;

const ALLOWED_EXTENSIONS = [
    "pdf",
    "doc",
    "docx",
    "xls",
    "xlsx",
    "ppt",
    "pptx",
    "txt"
];

function getList(response, key) {
    const data = response?.data ?? response;

    return Array.isArray(data)
        ? data
        : Array.isArray(data?.[key])
            ? data[key]
            : [];
}

export default function StudentUploadDocument() {

    const fileInputRef = useRef(null);

    const [subjects, setSubjects] = useState([]);
    const [categories, setCategories] = useState([]);

    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [subjectId, setSubjectId] = useState("");
    const [categoryId, setCategoryId] = useState("");
    const [file, setFile] = useState(null);

    const [loading, setLoading] = useState(true);
    const [uploading, setUploading] = useState(false);
    const [progress, setProgress] = useState(0);
    const [dragging, setDragging] = useState(false);

    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    // Lấy môn học và danh mục
    useEffect(() => {

        let active = true;

        const loadData = async () => {
            try {
                const [subjectRes, categoryRes] =
                    await Promise.all([
                        documentApi.getSubjects(),
                        documentApi.getCategories()
                    ]);

                if (!active) return;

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
                        "Không thể tải môn học và danh mục."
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

    // Định dạng dung lượng
    const formatSize = (bytes) => {

        if (bytes >= 1024 * 1024) {
            return (
                (bytes / (1024 * 1024)).toFixed(2)
                + " MB"
            );
        }

        return (bytes / 1024).toFixed(2) + " KB";
    };

    // Kiểm tra file
    const validateFile = (selectedFile) => {

        if (!selectedFile) {
            return "Vui lòng chọn tài liệu.";
        }

        const extension = selectedFile.name
            .split(".")
            .pop()
            .toLowerCase();

        if (!ALLOWED_EXTENSIONS.includes(extension)) {
            return "Định dạng file không được hỗ trợ.";
        }

        if (selectedFile.size === 0) {
            return "File không có nội dung.";
        }

        if (selectedFile.size > MAX_FILE_SIZE) {
            return "Dung lượng file không được vượt quá 20 MB.";
        }

        return "";
    };

    // Xử lý chọn file
    const handleSelectFile = (selectedFile) => {

        if (uploading || !selectedFile) return;

        setError("");
        setMessage("");

        const validationError =
            validateFile(selectedFile);

        if (validationError) {

            setError(validationError);
            setFile(null);

            if (fileInputRef.current) {
                fileInputRef.current.value = "";
            }

            return;
        }

        setFile(selectedFile);

        // Tự động lấy tên file nếu chưa nhập tiêu đề
        if (!title.trim()) {

            const fileName = selectedFile.name
                .replace(/\.[^/.]+$/, "");

            setTitle(fileName.slice(0, 200));
        }
    };

    // Kéo thả file
    const handleDragOver = (e) => {
        e.preventDefault();

        if (!uploading) {
            setDragging(true);
        }
    };

    const handleDragLeave = (e) => {
        e.preventDefault();
        setDragging(false);
    };

    const handleDrop = (e) => {
        e.preventDefault();
        setDragging(false);

        if (uploading) return;

        handleSelectFile(
            e.dataTransfer.files[0]
        );
    };

    // Xóa file đã chọn
    const handleRemoveFile = () => {

        setFile(null);

        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }
    };

    // Làm mới biểu mẫu
    const resetForm = () => {

        setTitle("");
        setDescription("");
        setSubjectId("");
        setCategoryId("");
        setFile(null);
        setProgress(0);

        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }
    };

    const handleReset = () => {

        resetForm();

        setError("");
        setMessage("");
    };

    // Gửi tài liệu lên Backend
    const handleSubmit = async (e) => {

        e.preventDefault();

        if (uploading) return;

        setError("");
        setMessage("");

        if (!title.trim()) {
            setError("Vui lòng nhập tên tài liệu.");
            return;
        }

        if (title.trim().length > 200) {
            setError(
                "Tên tài liệu không được vượt quá 200 ký tự."
            );
            return;
        }

        if (!description.trim()) {
            setError("Vui lòng nhập mô tả tài liệu.");
            return;
        }

        if (!subjectId) {
            setError("Vui lòng chọn môn học.");
            return;
        }

        if (!categoryId) {
            setError("Vui lòng chọn danh mục.");
            return;
        }

        const fileError = validateFile(file);

        if (fileError) {
            setError(fileError);
            return;
        }

        const formData = new FormData();

        formData.append("Title", title.trim());

        formData.append(
            "Description",
            description.trim()
        );

        formData.append("SubjectId", subjectId);

        formData.append("CategoryId", categoryId);

        formData.append("File", file);

        setUploading(true);
        setProgress(0);

        try {

            await documentApi.upload(
                formData,
                (progressEvent) => {

                    if (progressEvent.total) {

                        const percent = Math.round(
                            progressEvent.loaded * 100 /
                            progressEvent.total
                        );

                        setProgress(
                            Math.min(percent, 100)
                        );
                    }
                }
            );

            resetForm();

            setMessage(
                "Tải lên tài liệu thành công! " +
                "Tài liệu đang chờ Admin xét duyệt."
            );

            window.scrollTo({
                top: 0,
                behavior: "smooth"
            });

        } catch (err) {

            console.error(err);

            const data = err.response?.data;

            const validationErrors = data?.errors
                ? Object.values(data.errors)
                    .flat()
                    .join(" ")
                : "";

            setError(
                typeof data === "string"
                    ? data
                    : data?.message ||
                      validationErrors ||
                      "Tải lên thất bại. Vui lòng thử lại."
            );

        } finally {

            setUploading(false);
        }
    };

    if (loading) {
        return (
            <div className="upload-loading">

                <div className="spinner-border text-primary"></div>

                <p>Đang tải dữ liệu...</p>

            </div>
        );
    }

    return (
        <div className="upload-document-page">

            {/* Banner */}
            <div className="upload-banner">

                <i className="bi bi-cloud-arrow-up"></i>

                <h1>Tải lên tài liệu học tập</h1>

                <p>
                    Chia sẻ kiến thức và tài liệu hữu ích
                    với cộng đồng sinh viên LearningHub.
                </p>

            </div>

            {/* Thông báo thành công */}
            {message && (

                <div className="alert alert-success">

                    <i className="bi bi-check-circle-fill me-2"></i>

                    {message}

                </div>

            )}

            {/* Thông báo lỗi */}
            {error && (

                <div className="alert alert-danger">

                    <i className="bi bi-exclamation-circle me-2"></i>

                    {error}

                </div>

            )}

            <div className="upload-layout">

                {/* Biểu mẫu */}
                <form
                    className="upload-card"
                    onSubmit={handleSubmit}
                    noValidate
                >

                    <h4>
                        <i className="bi bi-file-earmark-text"></i>
                        Thông tin tài liệu
                    </h4>

                    {/* Tên tài liệu */}
                    <div className="upload-form-group">

                        <label htmlFor="document-title">
                            Tên tài liệu
                            <span className="required-star">*</span>
                        </label>

                        <input
                            id="document-title"
                            type="text"
                            value={title}
                            maxLength={200}
                            disabled={uploading}
                            placeholder="Nhập tên tài liệu..."
                            onChange={(e) =>
                                setTitle(e.target.value)
                            }
                        />

                        <small className="upload-counter">
                            {title.length}/200 ký tự
                        </small>

                    </div>

                    {/* Mô tả */}
                    <div className="upload-form-group">

                        <label htmlFor="document-description">
                            Mô tả tài liệu
                            <span className="required-star">*</span>
                        </label>

                        <textarea
                            id="document-description"
                            rows={5}
                            value={description}
                            maxLength={2000}
                            disabled={uploading}
                            placeholder="Giới thiệu nội dung tài liệu..."
                            onChange={(e) =>
                                setDescription(e.target.value)
                            }
                        />

                        <small className="upload-counter">
                            {description.length}/2000 ký tự
                        </small>

                    </div>

                    <div className="upload-form-grid">

                        {/* Môn học */}
                        <div className="upload-form-group">

                            <label htmlFor="document-subject">
                                Môn học
                                <span className="required-star">*</span>
                            </label>

                            <select
                                id="document-subject"
                                value={subjectId}
                                disabled={uploading}
                                onChange={(e) =>
                                    setSubjectId(e.target.value)
                                }
                            >

                                <option value="">
                                    -- Chọn môn học --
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

                        {/* Danh mục */}
                        <div className="upload-form-group">

                            <label htmlFor="document-category">
                                Danh mục
                                <span className="required-star">*</span>
                            </label>

                            <select
                                id="document-category"
                                value={categoryId}
                                disabled={uploading}
                                onChange={(e) =>
                                    setCategoryId(e.target.value)
                                }
                            >

                                <option value="">
                                    -- Chọn danh mục --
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

                    </div>

                    <hr />

                    {/* Chọn file */}
                    <h4>
                        <i className="bi bi-cloud-upload"></i>
                        Chọn file tài liệu
                    </h4>

                    <input
                        ref={fileInputRef}
                        type="file"
                        accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt"
                        disabled={uploading}
                        hidden
                        onChange={(e) =>
                            handleSelectFile(
                                e.target.files[0]
                            )
                        }
                    />

                    <div
                        className={
                            dragging
                                ? "upload-dropzone dragging"
                                : "upload-dropzone"
                        }
                        onDragOver={handleDragOver}
                        onDragLeave={handleDragLeave}
                        onDrop={handleDrop}
                    >

                        <i className="bi bi-cloud-arrow-up-fill"></i>

                        <h5>Kéo và thả tài liệu vào đây</h5>

                        <p>Hoặc chọn file từ máy tính</p>

                        <button
                            type="button"
                            className="upload-select-btn"
                            disabled={uploading}
                            onClick={() =>
                                fileInputRef.current?.click()
                            }
                        >
                            <i className="bi bi-folder2-open me-2"></i>
                            Chọn tài liệu
                        </button>

                        <small>
                            PDF, Word, Excel, PowerPoint, TXT
                            — Tối đa 20 MB
                        </small>

                    </div>

                    {/* File đã chọn */}
                    {file && (

                        <div className="upload-selected-file">

                            <div className="upload-file-icon">
                                <i className="bi bi-file-earmark-check"></i>
                            </div>

                            <div className="upload-file-info">

                                <strong>{file.name}</strong>

                                <small>
                                    {formatSize(file.size)}
                                </small>

                            </div>

                            <button
                                type="button"
                                className="upload-remove-btn"
                                disabled={uploading}
                                onClick={handleRemoveFile}
                                aria-label="Xóa file đã chọn"
                            >
                                <i className="bi bi-trash"></i>
                            </button>

                        </div>

                    )}

                    {/* Tiến trình */}
                    {uploading && (

                        <div className="upload-progress">

                            <div className="upload-progress-header">

                                <span>
                                    {progress === 100
                                        ? "Đang chờ máy chủ xử lý..."
                                        : "Đang tải lên..."}
                                </span>

                                <strong>{progress}%</strong>

                            </div>

                            <div className="progress">

                                <div
                                    className="progress-bar progress-bar-striped progress-bar-animated"
                                    style={{
                                        width: `${progress}%`
                                    }}
                                ></div>

                            </div>

                        </div>

                    )}

                    {/* Các nút chức năng */}
                    <div className="upload-actions">

                        <button
                            type="submit"
                            className="upload-submit-btn"
                            disabled={uploading}
                        >

                            {uploading ? (

                                <>
                                    <span className="spinner-border spinner-border-sm me-2"></span>
                                    Đang tải lên...
                                </>

                            ) : (

                                <>
                                    <i className="bi bi-cloud-upload me-2"></i>
                                    Tải lên tài liệu
                                </>

                            )}

                        </button>

                        <button
                            type="button"
                            className="upload-reset-btn"
                            disabled={uploading}
                            onClick={handleReset}
                        >
                            <i className="bi bi-arrow-counterclockwise me-2"></i>
                            Làm mới
                        </button>

                    </div>

                </form>

                {/* Hướng dẫn */}
                <div className="upload-sidebar">

                    <section className="upload-card">

                        <h4>
                            <i className="bi bi-info-circle"></i>
                            Hướng dẫn tải lên
                        </h4>

                        <div className="upload-guide-item">

                            <i className="bi bi-check-circle-fill"></i>

                            <div>
                                <strong>Thông tin đầy đủ</strong>
                                <p>
                                    Nhập tên, mô tả và chọn
                                    đúng môn học, danh mục.
                                </p>
                            </div>

                        </div>

                        <div className="upload-guide-item">

                            <i className="bi bi-check-circle-fill"></i>

                            <div>
                                <strong>Định dạng hợp lệ</strong>
                                <p>
                                    PDF, DOC, DOCX, XLS, XLSX,
                                    PPT, PPTX và TXT.
                                </p>
                            </div>

                        </div>

                        <div className="upload-guide-item">

                            <i className="bi bi-check-circle-fill"></i>

                            <div>
                                <strong>Dung lượng tối đa</strong>
                                <p>
                                    Mỗi tài liệu không vượt
                                    quá 20 MB.
                                </p>
                            </div>

                        </div>

                        <div className="upload-guide-item">

                            <i className="bi bi-check-circle-fill"></i>

                            <div>
                                <strong>Tôn trọng bản quyền</strong>
                                <p>
                                    Chỉ chia sẻ tài liệu mà
                                    bạn có quyền sử dụng.
                                </p>
                            </div>

                        </div>

                    </section>

                    {/* Quy trình xét duyệt */}
                    <section className="upload-card">

                        <h4>
                            <i className="bi bi-shield-check"></i>
                            Quy trình xét duyệt
                        </h4>

                        <div className="upload-step">

                            <span className="upload-step-number">
                                1
                            </span>

                            <div>
                                <strong>Tải lên tài liệu</strong>
                                <p>
                                    Sinh viên gửi tài liệu
                                    lên hệ thống.
                                </p>
                            </div>

                        </div>

                        <div className="upload-step">

                            <span className="upload-step-number">
                                2
                            </span>

                            <div>
                                <strong>Chờ xét duyệt</strong>
                                <p>
                                    Admin kiểm tra nội dung
                                    tài liệu.
                                </p>
                            </div>

                        </div>

                        <div className="upload-step">

                            <span className="upload-step-number">
                                3
                            </span>

                            <div>
                                <strong>Công khai tài liệu</strong>
                                <p>
                                    Tài liệu được duyệt sẽ
                                    xuất hiện trong kho tài liệu.
                                </p>
                            </div>

                        </div>

                        <div className="upload-note">

                            <i className="bi bi-exclamation-triangle"></i>

                            Tài liệu chưa được duyệt sẽ
                            không hiển thị công khai.

                        </div>

                        <Link
                            to="/student/documents"
                            className="upload-library-link"
                        >
                            <i className="bi bi-folder2-open me-2"></i>
                            Xem kho tài liệu
                        </Link>

                    </section>

                </div>

            </div>

        </div>
    );
}