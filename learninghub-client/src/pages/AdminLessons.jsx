import { useEffect, useState, useCallback } from "react";
import Swal from "sweetalert2";
import adminLessonsApi from "../api/adminLessonsApi";
import "../styles/admin-lessons.css";

// Hỗ trợ Axios response và dữ liệu đã được interceptor giải bọc.
function extractList(response, keys) {
    const body = response?.data ?? response;
    if (Array.isArray(body)) return body;
    for (const key of [...keys, "items", "data", "$values", "results"]) {
        if (Array.isArray(body?.[key])) return body[key];
        if (Array.isArray(body?.[key]?.$values)) return body[key].$values;
    }
    throw new Error("Không nhận được danh sách dữ liệu từ API.");
}

const emptyForm = {
    courseId: "",
    title: "",
    content: "",
    videoUrl: "",
    attachmentUrl: "",
    duration: 0,
    sortOrder: 1
};

export default function AdminLessons() {
    const [lessons, setLessons] = useState([]);
    const [courses, setCourses] = useState([]);
    const [keyword, setKeyword] = useState("");
    const [courseFilter, setCourseFilter] = useState("");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [showModal, setShowModal] = useState(false);
    const [editing, setEditing] = useState(null);
    const [form, setForm] = useState(emptyForm);

    const showError = (err) => {
        const data = err.response?.data;

        const errors = data?.errors
            ? Object.values(data.errors).flat().join("\n")
            : "";

        Swal.fire({
            icon: "error",
            title: "Có lỗi xảy ra",
            text: errors || data?.message || err.message || "Vui lòng thử lại."
        });
    };

    const loadData = useCallback(async () => {
        try {
            setLoading(true);

            const [lessonRes, courseRes] = await Promise.all([
                adminLessonsApi.getAll(),
                adminLessonsApi.getCourses()
            ]);

            setLessons(extractList(lessonRes, ["lessons"]));
            setCourses(extractList(courseRes, ["courses"]));
        } catch (err) {
            console.error("LearningHub Lessons:", err);
            showError(err);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        const timer = setTimeout(loadData, 0);
        return () => clearTimeout(timer);
    }, [loadData]);

    const filteredLessons = lessons.filter((item) => {
        const search = keyword.trim().toLowerCase();

        const matchKeyword =
            (item.title || "").toLowerCase().includes(search) ||
            (item.courseName || "").toLowerCase().includes(search);

        const matchCourse =
            !courseFilter ||
            String(item.courseId) === courseFilter;

        return matchKeyword && matchCourse;
    });

    const totalDuration = lessons.reduce(
        (sum, item) => sum + Number(item.duration || 0),
        0
    );

    const formatDuration = (seconds) => {
        const value = Number(seconds || 0);
        const minutes = Math.floor(value / 60);
        const remaining = value % 60;

        return `${minutes} phút ${remaining} giây`;
    };

    const safeUrl = (value) => {
        try {
            const url = new URL(value);
            return ["http:", "https:"].includes(url.protocol)
                ? url.href
                : null;
        } catch {
            return null;
        }
    };

    const openAdd = () => {
        setEditing(null);
        setForm({
            ...emptyForm,
            courseId: courseFilter
        });
        setShowModal(true);
    };

    const openEdit = (item) => {
        setEditing(item);

        setForm({
            courseId: String(item.courseId),
            title: item.title || "",
            content: item.content || "",
            videoUrl: item.videoUrl || "",
            attachmentUrl: item.attachmentUrl || "",
            duration: item.duration || 0,
            sortOrder: item.sortOrder || 1
        });

        setShowModal(true);
    };

    const handleChange = (e) => {
        const { name, value } = e.target;

        setForm((prev) => ({
            ...prev,
            [name]: value
        }));
    };

    const handleSave = async (e) => {
        e.preventDefault();

        if (!form.courseId || !form.title.trim()) {
            Swal.fire(
                "Thiếu thông tin",
                "Vui lòng chọn khóa học và nhập tên bài giảng.",
                "warning"
            );
            return;
        }

        if (form.videoUrl && !safeUrl(form.videoUrl)) {
            Swal.fire(
                "Thông báo",
                "Đường dẫn video không hợp lệ.",
                "warning"
            );
            return;
        }

        if (form.attachmentUrl && !safeUrl(form.attachmentUrl)) {
            Swal.fire(
                "Thông báo",
                "Đường dẫn tài liệu không hợp lệ.",
                "warning"
            );
            return;
        }

        const payload = {
            courseId: Number(form.courseId),
            title: form.title.trim(),
            content: form.content.trim(),
            videoUrl: form.videoUrl.trim() || null,
            attachmentUrl: form.attachmentUrl.trim() || null,
            duration: Number(form.duration),
            sortOrder: Number(form.sortOrder)
        };

        try {
            setSaving(true);

            if (editing) {
                await adminLessonsApi.update(
                    editing.lessonId,
                    payload
                );
            } else {
                await adminLessonsApi.create(payload);
            }

            setShowModal(false);

            await Swal.fire({
                icon: "success",
                title: editing
                    ? "Cập nhật thành công"
                    : "Thêm bài giảng thành công",
                timer: 1500,
                showConfirmButton: false
            });

            await loadData();
        } catch (err) {
            showError(err);
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (item) => {
        const result = await Swal.fire({
            title: "Xóa bài giảng?",
            text: `Bạn có muốn xóa "${item.title}" không?`,
            icon: "warning",
            showCancelButton: true,
            confirmButtonColor: "#dc2626",
            cancelButtonColor: "#64748b",
            confirmButtonText: "Xóa bài giảng",
            cancelButtonText: "Hủy"
        });

        if (!result.isConfirmed) return;

        try {
            await adminLessonsApi.delete(item.lessonId);

            await Swal.fire({
                icon: "success",
                title: "Xóa thành công",
                timer: 1500,
                showConfirmButton: false
            });

            await loadData();
        } catch (err) {
            showError(err);
        }
    };

    const handleView = (item) => {
        Swal.fire({
            title: item.title,
            text: [
                `Khóa học: ${item.courseName || ""}`,
                `Thứ tự: ${item.sortOrder}`,
                `Thời lượng: ${formatDuration(item.duration)}`,
                `Nội dung: ${item.content || "Chưa cập nhật"}`
            ].join("\n"),
            icon: "info",
            confirmButtonText: "Đóng",
            confirmButtonColor: "#2563eb"
        });
    };

    const resetFilters = () => {
        setKeyword("");
        setCourseFilter("");
    };

    const stats = [
        {
            label: "Tổng bài giảng",
            value: lessons.length,
            icon: "bi-play-circle",
            color: "blue"
        },
        {
            label: "Tổng khóa học",
            value: courses.length,
            icon: "bi-mortarboard",
            color: "green"
        },
        {
            label: "Tổng thời lượng",
            value: `${Math.round(totalDuration / 60)} phút`,
            icon: "bi-clock",
            color: "purple"
        },
        {
            label: "Có video",
            value: lessons.filter(x => safeUrl(x.videoUrl)).length,
            icon: "bi-camera-video",
            color: "orange"
        }
    ];

    return (
        <div className="al-page">

            <div className="al-header">
                <div>
                    <h1>Quản lý bài giảng</h1>
                    <p>
                        Quản lý nội dung bài giảng trực tuyến LearningHub.
                    </p>
                </div>

                <button
                    className="al-primary"
                    onClick={openAdd}
                >
                    <i className="bi bi-plus-lg"></i>
                    Thêm bài giảng
                </button>
            </div>

            <div className="al-stats">
                {stats.map((stat) => (
                    <div
                        className="al-stat-card"
                        key={stat.label}
                    >
                        <div className={`al-icon ${stat.color}`}>
                            <i className={`bi ${stat.icon}`}></i>
                        </div>

                        <div>
                            <p>{stat.label}</p>
                            <h3>{stat.value}</h3>
                        </div>
                    </div>
                ))}
            </div>

            <div className="al-panel">

                <div className="al-panel-header">
                    <h3>
                        <i className="bi bi-play-circle"></i>
                        Danh sách bài giảng
                    </h3>

                    <span className="al-count">
                        {filteredLessons.length} bài giảng
                    </span>
                </div>

                <div className="al-filters">

                    <div className="al-search">
                        <i className="bi bi-search"></i>

                        <input
                            value={keyword}
                            onChange={(e) =>
                                setKeyword(e.target.value)
                            }
                            placeholder="Tìm kiếm bài giảng..."
                        />
                    </div>

                    <select
                        value={courseFilter}
                        onChange={(e) =>
                            setCourseFilter(e.target.value)
                        }
                    >
                        <option value="">
                            Tất cả khóa học
                        </option>

                        {courses.map((course) => (
                            <option
                                key={course.courseId}
                                value={course.courseId}
                            >
                                {course.courseName}
                            </option>
                        ))}
                    </select>

                    <button
                        className="al-secondary"
                        onClick={resetFilters}
                    >
                        <i className="bi bi-funnel"></i>
                        Đặt lại
                    </button>

                    <button
                        className="al-secondary"
                        onClick={loadData}
                    >
                        <i className="bi bi-arrow-clockwise"></i>
                        Làm mới
                    </button>

                </div>

                <div className="al-table-wrap">

                    <table className="al-table">
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Tên bài giảng</th>
                                <th>Khóa học</th>
                                <th>Thời lượng</th>
                                <th>Thứ tự</th>
                                <th>Video</th>
                                <th>Thao tác</th>
                            </tr>
                        </thead>

                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan="7" className="al-empty">
                                        Đang tải dữ liệu...
                                    </td>
                                </tr>
                            ) : filteredLessons.length === 0 ? (
                                <tr>
                                    <td colSpan="7" className="al-empty">
                                        Không tìm thấy bài giảng.
                                    </td>
                                </tr>
                            ) : (
                                filteredLessons.map((item) => (
                                    <tr key={item.lessonId}>

                                        <td>#{item.lessonId}</td>

                                        <td>
                                            <div className="al-lesson-name">
                                                <div className="al-small-icon">
                                                    <i className="bi bi-play-circle"></i>
                                                </div>

                                                <div>
                                                    <strong>
                                                        {item.title}
                                                    </strong>
                                                    <small>
                                                        {item.createdAt
                                                            ? new Date(item.createdAt)
                                                                .toLocaleDateString("vi-VN")
                                                            : ""}
                                                    </small>
                                                </div>
                                            </div>
                                        </td>

                                        <td>{item.courseName}</td>

                                        <td>
                                            {formatDuration(item.duration)}
                                        </td>

                                        <td>
                                            <span className="al-order">
                                                {item.sortOrder}
                                            </span>
                                        </td>

                                        <td>
                                            {safeUrl(item.videoUrl) ? (
                                                <a
                                                    href={safeUrl(item.videoUrl)}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="al-video"
                                                >
                                                    <i className="bi bi-play-fill"></i>
                                                    Xem video
                                                </a>
                                            ) : (
                                                <span className="al-muted">
                                                    Chưa có
                                                </span>
                                            )}
                                        </td>

                                        <td>
                                            <div className="al-actions">

                                                <button
                                                    className="al-action view"
                                                    title="Xem chi tiết"
                                                    onClick={() => handleView(item)}
                                                >
                                                    <i className="bi bi-eye"></i>
                                                </button>

                                                <button
                                                    className="al-action edit"
                                                    title="Chỉnh sửa"
                                                    onClick={() => openEdit(item)}
                                                >
                                                    <i className="bi bi-pencil-square"></i>
                                                </button>

                                                {safeUrl(item.attachmentUrl) && (
                                                    <a
                                                        className="al-action file"
                                                        href={safeUrl(item.attachmentUrl)}
                                                        target="_blank"
                                                        rel="noreferrer"
                                                        title="Tài liệu đính kèm"
                                                    >
                                                        <i className="bi bi-file-earmark"></i>
                                                    </a>
                                                )}

                                                <button
                                                    className="al-action delete"
                                                    title="Xóa bài giảng"
                                                    onClick={() => handleDelete(item)}
                                                >
                                                    <i className="bi bi-trash"></i>
                                                </button>

                                            </div>
                                        </td>

                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>

                </div>

                <div className="al-footer">
                    Hiển thị {filteredLessons.length}/{lessons.length} bài giảng
                </div>

            </div>

            {showModal && (
                <div className="al-overlay">

                    <div
                        className="al-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="al-modal-title"
                    >

                        <div className="al-modal-header">
                            <h3 id="al-modal-title">
                                {editing
                                    ? "Chỉnh sửa bài giảng"
                                    : "Thêm bài giảng mới"}
                            </h3>

                            <button
                                className="al-close"
                                disabled={saving}
                                onClick={() => setShowModal(false)}
                            >
                                <i className="bi bi-x-lg"></i>
                            </button>
                        </div>

                        <form onSubmit={handleSave}>

                            <div className="al-modal-body">

                                <label>Khóa học *</label>

                                <select
                                    name="courseId"
                                    value={form.courseId}
                                    onChange={handleChange}
                                    required
                                >
                                    <option value="">
                                        -- Chọn khóa học --
                                    </option>

                                    {courses.map((course) => (
                                        <option
                                            key={course.courseId}
                                            value={course.courseId}
                                        >
                                            {course.courseName}
                                        </option>
                                    ))}
                                </select>

                                <label>Tên bài giảng *</label>

                                <input
                                    name="title"
                                    value={form.title}
                                    onChange={handleChange}
                                    placeholder="Nhập tên bài giảng"
                                    required
                                />

                                <label>Nội dung bài giảng</label>

                                <textarea
                                    name="content"
                                    rows="4"
                                    value={form.content}
                                    onChange={handleChange}
                                    placeholder="Nhập nội dung bài giảng"
                                />

                                <label>Đường dẫn video</label>

                                <input
                                    type="url"
                                    name="videoUrl"
                                    value={form.videoUrl}
                                    onChange={handleChange}
                                    placeholder="https://..."
                                />

                                <label>Đường dẫn tài liệu</label>

                                <input
                                    type="url"
                                    name="attachmentUrl"
                                    value={form.attachmentUrl}
                                    onChange={handleChange}
                                    placeholder="https://..."
                                />

                                <div className="al-form-grid">

                                    <div>
                                        <label>Thời lượng (giây)</label>

                                        <input
                                            type="number"
                                            name="duration"
                                            min="0"
                                            step="1"
                                            value={form.duration}
                                            onChange={handleChange}
                                            required
                                        />
                                    </div>

                                    <div>
                                        <label>Thứ tự bài giảng</label>

                                        <input
                                            type="number"
                                            name="sortOrder"
                                            min="1"
                                            step="1"
                                            value={form.sortOrder}
                                            onChange={handleChange}
                                            required
                                        />
                                    </div>

                                </div>

                            </div>

                            <div className="al-modal-footer">

                                <button
                                    type="button"
                                    className="al-secondary"
                                    disabled={saving}
                                    onClick={() => setShowModal(false)}
                                >
                                    Hủy
                                </button>

                                <button
                                    type="submit"
                                    className="al-primary"
                                    disabled={saving}
                                >
                                    <i className="bi bi-check-lg"></i>
                                    {saving ? "Đang lưu..." : "Lưu bài giảng"}
                                </button>

                            </div>

                        </form>

                    </div>

                </div>
            )}

        </div>
    );
}