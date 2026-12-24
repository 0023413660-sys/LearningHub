import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import adminCoursesApi from "../api/adminCoursesApi";
import "../styles/admin-courses.css";

const emptyForm = {
  courseName: "",
  description: "",
  thumbnail: "",
  subjectId: "",
};

function getList(response) {
  const data = response?.data ?? response;
  return Array.isArray(data)
    ? data
    : data?.items ?? data?.data ?? [];
}
export default function AdminCourses() {
  const navigate = useNavigate();

  const [courses, setCourses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [keyword, setKeyword] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [detail, setDetail] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [courseRes, subjectRes] = await Promise.all([
        adminCoursesApi.getAll(),
        adminCoursesApi.getSubjects(),
      ]);

      setCourses(getList(courseRes));
      setSubjects(getList(subjectRes));
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Không thể tải danh sách khóa học."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadData();
    }, 0);

    return () => clearTimeout(timer);
  }, [loadData]);

  const activeCourses = courses.filter(
    (c) => c.status !== "Deleted"
  );

  const stats = [
    {
      label: "Tổng khóa học",
      value: activeCourses.length,
      icon: "bi-mortarboard",
      color: "blue",
    },
    {
      label: "Đang hoạt động",
      value: courses.filter(
        (c) => c.status === "Active"
      ).length,
      icon: "bi-check-circle",
      color: "green",
    },
    {
      label: "Tổng bài giảng",
      value: activeCourses.reduce(
        (sum, c) => sum + Number(c.totalLessons || 0),
        0
      ),
      icon: "bi-play-circle",
      color: "purple",
    },
    {
      label: "Lượt đăng ký",
      value: activeCourses.reduce(
        (sum, c) => sum + Number(c.totalStudents || 0),
        0
      ),
      icon: "bi-people",
      color: "orange",
    },
  ];

  const filteredCourses = courses.filter((course) => {
    const search = keyword.trim().toLowerCase();

    const matchKeyword = [
      course.courseName,
      course.description,
      course.instructorName,
      course.subjectName,
    ].some((value) =>
      String(value ?? "").toLowerCase().includes(search)
    );

    const matchSubject =
      !subjectFilter ||
      String(course.subjectId) === subjectFilter;

    const matchStatus =
      !statusFilter || course.status === statusFilter;

    return matchKeyword && matchSubject && matchStatus;
  });

  const openAdd = () => {
    setEditing(null);
    setForm({ ...emptyForm });
    setShowModal(true);
  };

  const openEdit = (course) => {
    setEditing(course);

    setForm({
      courseName: course.courseName ?? "",
      description: course.description ?? "",
      thumbnail: course.thumbnail ?? "",
      subjectId: String(course.subjectId ?? ""),
    });

    setShowModal(true);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();

    if (!form.courseName.trim() || !form.subjectId) {
      Swal.fire(
        "Thiếu thông tin",
        "Vui lòng nhập tên và chọn môn học.",
        "warning"
      );
      return;
    }

    const payload = {
      courseName: form.courseName.trim(),
      description: form.description.trim(),
      thumbnail: form.thumbnail.trim(),
      subjectId: Number(form.subjectId),
    };

    setSaving(true);

    try {
      if (editing) {
        await adminCoursesApi.update(
          editing.courseId,
          payload
        );
      } else {
        await adminCoursesApi.create(payload);
      }

      setShowModal(false);

      await Swal.fire({
        icon: "success",
        title: editing
          ? "Cập nhật thành công!"
          : "Thêm khóa học thành công!",
        timer: 1500,
        showConfirmButton: false,
      });

      await loadData();
    } catch (err) {
      Swal.fire(
        "Không thành công",
        err.response?.data?.message ||
          "Không thể lưu khóa học.",
        "error"
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (course) => {
    const result = await Swal.fire({
      title: "Xóa khóa học?",
      text: `Bạn có muốn xóa "${course.courseName}" không?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#dc2626",
      cancelButtonColor: "#64748b",
      confirmButtonText: "Xóa khóa học",
      cancelButtonText: "Hủy",
    });

    if (!result.isConfirmed) return;

    try {
      await adminCoursesApi.delete(course.courseId);

      await Swal.fire({
        icon: "success",
        title: "Đã xóa khóa học!",
        timer: 1500,
        showConfirmButton: false,
      });

      await loadData();
    } catch (err) {
      Swal.fire(
        "Không thể xóa",
        err.response?.data?.message ||
          "Đã xảy ra lỗi khi xóa khóa học.",
        "error"
      );
    }
  };

  const resetFilters = () => {
    setKeyword("");
    setSubjectFilter("");
    setStatusFilter("");
  };

  const statusText = (status) => {
    switch (status) {
      case "Active":
        return "Hoạt động";
      case "Deleted":
        return "Đã xóa";
      case "Inactive":
        return "Ngừng hoạt động";
      default:
        return status || "Chưa xác định";
    }
  };

  return (
    <div className="acourse-page">
      <div className="acourse-heading">
        <div>
          <h2>Quản lý khóa học</h2>
          <p>
            Quản lý các khóa học trực tuyến LearningHub.
          </p>
        </div>

        <button
          className="acourse-primary"
          onClick={openAdd}
        >
          <i className="bi bi-plus-lg"></i>
          Thêm khóa học
        </button>
      </div>

      <div className="acourse-stats">
        {stats.map((stat) => (
          <div
            className="acourse-stat-card"
            key={stat.label}
          >
            <div
              className={`acourse-stat-icon ${stat.color}`}
            >
              <i className={`bi ${stat.icon}`}></i>
            </div>

            <div>
              <p>{stat.label}</p>
              <h3>{stat.value}</h3>
            </div>
          </div>
        ))}
      </div>

      <div className="acourse-panel">
        <div className="acourse-panel-title">
          <h5>
            <i className="bi bi-mortarboard"></i>
            Danh sách khóa học
          </h5>

          <span>
            {filteredCourses.length} khóa học
          </span>
        </div>

        <div className="acourse-filters">
          <div className="acourse-search">
            <i className="bi bi-search"></i>

            <input
              placeholder="Tìm kiếm khóa học..."
              value={keyword}
              onChange={(e) =>
                setKeyword(e.target.value)
              }
            />
          </div>

          <select
            value={subjectFilter}
            onChange={(e) =>
              setSubjectFilter(e.target.value)
            }
          >
            <option value="">Tất cả môn học</option>

            {subjects.map((subject) => (
              <option
                key={subject.subjectId}
                value={subject.subjectId}
              >
                {subject.subjectName}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value)
            }
          >
            <option value="">Tất cả trạng thái</option>
            <option value="Active">Hoạt động</option>
            <option value="Inactive">Ngừng hoạt động</option>
            <option value="Deleted">Đã xóa</option>
          </select>

          <button
            className="acourse-secondary"
            onClick={resetFilters}
          >
            <i className="bi bi-funnel"></i>
            Đặt lại
          </button>

          <button
            className="acourse-secondary"
            onClick={loadData}
          >
            <i className="bi bi-arrow-clockwise"></i>
            Làm mới
          </button>
        </div>

        {error && (
          <div className="alert alert-danger">
            {error}
          </div>
        )}

        {loading ? (
          <div className="acourse-empty">
            <div className="spinner-border text-primary" />
            <p>Đang tải dữ liệu...</p>
          </div>
        ) : filteredCourses.length === 0 ? (
          <div className="acourse-empty">
            <i className="bi bi-inbox"></i>
            <p>Không tìm thấy khóa học.</p>
          </div>
        ) : (
          <div className="acourse-table-wrap">
            <table className="acourse-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Tên khóa học</th>
                  <th>Môn học</th>
                  <th>Giảng viên</th>
                  <th>Bài giảng</th>
                  <th>Sinh viên</th>
                  <th>Trạng thái</th>
                  <th>Thao tác</th>
                </tr>
              </thead>

              <tbody>
                {filteredCourses.map((course) => (
                  <tr key={course.courseId}>
                    <td>#{course.courseId}</td>

                    <td>
                      <div className="acourse-name">
                        <div className="acourse-avatar">
                          <i className="bi bi-mortarboard"></i>
                        </div>

                        <div>
                          <strong>
                            {course.courseName}
                          </strong>

                          <small>
                            {course.createdAt
                              ? new Date(
                                  course.createdAt
                                ).toLocaleDateString("vi-VN")
                              : ""}
                          </small>
                        </div>
                      </div>
                    </td>

                    <td>{course.subjectName || "—"}</td>
                    <td>{course.instructorName || "—"}</td>
                    <td>{course.totalLessons ?? 0}</td>
                    <td>{course.totalStudents ?? 0}</td>

                    <td>
                      <span
                        className={`acourse-badge ${
                          course.status === "Active"
                            ? "active"
                            : "inactive"
                        }`}
                      >
                        {statusText(course.status)}
                      </span>
                    </td>

                    <td>
                      <div className="acourse-actions">
                        <button
                          className="acourse-action view"
                          title="Xem chi tiết"
                          onClick={() => setDetail(course)}
                        >
                          <i className="bi bi-eye"></i>
                        </button>

                        {course.status !== "Deleted" && (
                          <>
                            <button
                              className="acourse-action edit"
                              title="Chỉnh sửa"
                              onClick={() => openEdit(course)}
                            >
                              <i className="bi bi-pencil-square"></i>
                            </button>

                            <button
                              className="acourse-action lesson"
                              title="Quản lý bài giảng"
                              onClick={() =>
                                navigate(
                                  `/admin/lessons?courseId=${course.courseId}`
                                )
                              }
                            >
                              <i className="bi bi-play-circle"></i>
                            </button>

                            <button
                              className="acourse-action delete"
                              title="Xóa khóa học"
                              onClick={() =>
                                handleDelete(course)
                              }
                            >
                              <i className="bi bi-trash"></i>
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="acourse-footer">
          Hiển thị {filteredCourses.length} khóa học
        </div>
      </div>

      {showModal && (
        <div className="acourse-overlay">
          <div className="acourse-modal">
            <div className="acourse-modal-header">
              <h5>
                {editing
                  ? "Chỉnh sửa khóa học"
                  : "Thêm khóa học mới"}
              </h5>

              <button
                className="acourse-x"
                disabled={saving}
                onClick={() => setShowModal(false)}
              >
                <i className="bi bi-x-lg"></i>
              </button>
            </div>

            <form onSubmit={handleSave}>
              <label>Tên khóa học *</label>

              <input
                name="courseName"
                value={form.courseName}
                onChange={handleChange}
                placeholder="Nhập tên khóa học"
                required
              />

              <label>Môn học *</label>

              <select
                name="subjectId"
                value={form.subjectId}
                onChange={handleChange}
                required
              >
                <option value="">Chọn môn học</option>

                {subjects.map((subject) => (
                  <option
                    key={subject.subjectId}
                    value={subject.subjectId}
                  >
                    {subject.subjectName}
                  </option>
                ))}
              </select>

              <label>Mô tả khóa học</label>

              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                placeholder="Nhập mô tả khóa học"
                rows={4}
              />

              <label>Đường dẫn ảnh đại diện</label>

              <input
                name="thumbnail"
                value={form.thumbnail}
                onChange={handleChange}
                placeholder="https://..."
              />

              <div className="acourse-modal-footer">
                <button
                  type="button"
                  className="acourse-secondary"
                  disabled={saving}
                  onClick={() => setShowModal(false)}
                >
                  Hủy
                </button>

                <button
                  type="submit"
                  className="acourse-primary"
                  disabled={saving}
                >
                  <i className="bi bi-check-lg"></i>
                  {saving ? "Đang lưu..." : "Lưu khóa học"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {detail && (
        <div className="acourse-overlay">
          <div className="acourse-modal">
            <div className="acourse-modal-header">
              <h5>Chi tiết khóa học</h5>

              <button
                className="acourse-x"
                onClick={() => setDetail(null)}
              >
                <i className="bi bi-x-lg"></i>
              </button>
            </div>

            <div className="acourse-detail">
              <div className="acourse-detail-icon">
                <i className="bi bi-mortarboard"></i>
              </div>

              <h4>{detail.courseName}</h4>

              <p>{detail.description || "Chưa có mô tả"}</p>
            </div>

            {[
              ["Mã khóa học", detail.courseId],
              ["Môn học", detail.subjectName],
              ["Giảng viên", detail.instructorName],
              ["Tổng bài giảng", detail.totalLessons],
              ["Sinh viên đăng ký", detail.totalStudents],
              ["Trạng thái", statusText(detail.status)],
            ].map(([label, value]) => (
              <div
                className="acourse-detail-row"
                key={label}
              >
                <span>{label}</span>
                <strong>{value ?? "—"}</strong>
              </div>
            ))}

            <button
              className="acourse-primary acourse-full"
              onClick={() => setDetail(null)}
            >
              Đóng
            </button>
          </div>
        </div>
      )}
    </div>
  );
}