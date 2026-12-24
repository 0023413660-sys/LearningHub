import { useEffect, useState, useCallback } from "react";
import Swal from "sweetalert2";
import "../styles/admin-catalog.css";

export default function AdminCatalog({
  api,
  title,
  label,
  idField,
  nameField,
  icon,
}) {
  const [items, setItems] = useState([]);
  const [keyword, setKeyword] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);

  const [form, setForm] = useState({
    name: "",
    description: "",
  });

  // Lấy danh sách dữ liệu
  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await api.getAll();
      const data = response.data ?? response;

      const list = Array.isArray(data)
        ? data
        : data.items ??
          data.data ??
          data.subjects ??
          data.categories ??
          [];

      setItems(Array.isArray(list) ? list : []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Không thể tải dữ liệu."
      );
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
  const timer = setTimeout(() => {
    void loadData();
  }, 0);

  return () => clearTimeout(timer);
}, [loadData]);

  // Tìm kiếm
  const filteredItems = items.filter((item) => {
    const search = keyword.trim().toLowerCase();

    return (
      String(item[nameField] ?? "")
        .toLowerCase()
        .includes(search) ||
      String(item.description ?? "")
        .toLowerCase()
        .includes(search)
    );
  });

  // Mở form thêm mới
  const openAdd = () => {
    setEditing(null);

    setForm({
      name: "",
      description: "",
    });

    setShowModal(true);
  };

  // Mở form chỉnh sửa
  const openEdit = (item) => {
    setEditing(item);

    setForm({
      name: item[nameField] ?? "",
      description: item.description ?? "",
    });

    setShowModal(true);
  };

  // Đóng form
  const closeModal = () => {
    if (saving) return;

    setShowModal(false);
    setEditing(null);

    setForm({
      name: "",
      description: "",
    });
  };

  // Thêm và cập nhật
  const handleSave = async (e) => {
    e.preventDefault();

    if (!form.name.trim()) {
      Swal.fire({
        icon: "warning",
        title: "Thiếu thông tin",
        text: `Vui lòng nhập tên ${label}.`,
        confirmButtonColor: "#2563eb",
      });

      return;
    }

    const duplicated = items.some(
      (item) =>
        String(item[nameField] ?? "")
          .trim()
          .toLowerCase() ===
          form.name.trim().toLowerCase() &&
        item[idField] !== editing?.[idField]
    );

    if (duplicated) {
      Swal.fire({
        icon: "warning",
        title: "Dữ liệu đã tồn tại",
        text: `Tên ${label} này đã được sử dụng.`,
        confirmButtonColor: "#2563eb",
      });

      return;
    }

    setSaving(true);

    const payload = {
      [nameField]: form.name.trim(),
      description: form.description.trim(),
    };

    try {
      if (editing) {
        await api.update(editing[idField], payload);
      } else {
        await api.create(payload);
      }

      setShowModal(false);
      setEditing(null);

      setForm({
        name: "",
        description: "",
      });

      await loadData();

      Swal.fire({
        icon: "success",
        title: "Thành công!",
        text: editing
          ? `Cập nhật ${label} thành công.`
          : `Thêm ${label} thành công.`,
        timer: 1800,
        showConfirmButton: false,
      });
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Không thành công",
        text:
          err.response?.data?.message ||
          `Không thể lưu ${label}.`,
        confirmButtonColor: "#2563eb",
      });
    } finally {
      setSaving(false);
    }
  };

  // Xóa dữ liệu
  const handleDelete = async (item) => {
    const result = await Swal.fire({
      icon: "warning",
      title: `Xóa ${label}?`,
      text: `Bạn có chắc muốn xóa "${item[nameField]}" không?`,
      showCancelButton: true,
      confirmButtonText: "Đồng ý xóa",
      cancelButtonText: "Hủy bỏ",
      confirmButtonColor: "#dc2626",
      cancelButtonColor: "#64748b",
      reverseButtons: true,
    });

    if (!result.isConfirmed) return;

    try {
      await api.delete(item[idField]);

      await loadData();

      Swal.fire({
        icon: "success",
        title: "Đã xóa thành công!",
        timer: 1800,
        showConfirmButton: false,
      });
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Không thể xóa",
        text:
          err.response?.data?.message ||
          `${label} có thể đang được sử dụng trong hệ thống.`,
        confirmButtonColor: "#2563eb",
      });
    }
  };

  // Xem chi tiết
  const handleView = (item) => {
    Swal.fire({
      icon: "info",
      title: item[nameField],
      text: item.description || "Chưa có mô tả.",
      confirmButtonText: "Đóng",
      confirmButtonColor: "#2563eb",
    });
  };

  return (
    <div className="ac-page">
      {/* Tiêu đề */}
      <div className="ac-heading">
        <div>
          <h2>{title}</h2>

          <p>
            Quản lý và cập nhật {label} trong hệ thống
            LearningHub.
          </p>
        </div>

        <button
          className="ac-add catalog-btn-primary"
          onClick={openAdd}
        >
          <i className="bi bi-plus-lg"></i>
          Thêm {label}
        </button>
      </div>

      {/* Thống kê */}
      <div className="ac-stats">
        <div className="ac-stat-card">
          <div className="ac-stat-icon blue">
            <i className={`bi ${icon}`}></i>
          </div>

          <div>
            <p>Tổng số {label}</p>
            <h3>{items.length}</h3>
          </div>
        </div>

        <div className="ac-stat-card">
          <div className="ac-stat-icon green">
            <i className="bi bi-check-circle"></i>
          </div>

          <div>
            <p>Có mô tả</p>

            <h3>
              {
                items.filter(
                  (item) => item.description?.trim()
                ).length
              }
            </h3>
          </div>
        </div>

        <div className="ac-stat-card">
          <div className="ac-stat-icon orange">
            <i className="bi bi-exclamation-circle"></i>
          </div>

          <div>
            <p>Chưa có mô tả</p>

            <h3>
              {
                items.filter(
                  (item) => !item.description?.trim()
                ).length
              }
            </h3>
          </div>
        </div>
      </div>

      {/* Danh sách */}
      <div className="ac-panel">
        <div className="ac-panel-title">
          <h5>
            <i className={`bi ${icon}`}></i>
            Danh sách {label}
          </h5>

          <span>{filteredItems.length} kết quả</span>
        </div>

        {/* Thanh tìm kiếm */}
        <div className="ac-filters">
          <div className="ac-search">
            <i className="bi bi-search"></i>

            <input
              type="text"
              placeholder={`Tìm kiếm ${label}...`}
              value={keyword}
              onChange={(e) =>
                setKeyword(e.target.value)
              }
            />
          </div>

          <button
            className="ac-reset catalog-btn-secondary"
            onClick={() => setKeyword("")}
          >
            <i className="bi bi-funnel"></i>
            Đặt lại
          </button>

          <button
            className="ac-refresh catalog-btn-secondary"
            onClick={loadData}
            disabled={loading}
          >
            <i className="bi bi-arrow-clockwise"></i>
            Làm mới
          </button>
        </div>

        {/* Thông báo lỗi */}
        {error && (
          <div className="alert alert-danger">
            <i className="bi bi-exclamation-triangle me-2"></i>
            {error}
          </div>
        )}

        {/* Hiển thị dữ liệu */}
        {loading ? (
          <div className="text-center py-5">
            <div className="spinner-border text-primary"></div>

            <p className="mt-3 text-muted">
              Đang tải dữ liệu...
            </p>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="ac-empty">
            <i className="bi bi-inbox"></i>
            <p>Không tìm thấy {label}.</p>
          </div>
        ) : (
          <div className="ac-table-wrap">
            <table className="ac-table">
              <thead>
                <tr>
                  <th>STT</th>
                  <th>ID</th>
                  <th>Tên {label}</th>
                  <th>Mô tả</th>
                  <th>Thao tác</th>
                </tr>
              </thead>

              <tbody>
                {filteredItems.map((item, index) => (
                  <tr key={item[idField]}>
                    <td>{index + 1}</td>

                    <td>#{item[idField]}</td>

                    <td>
                      <div className="ac-item">
                        <div className="ac-item-icon">
                          <i className={`bi ${icon}`}></i>
                        </div>

                        <strong>
                          {item[nameField]}
                        </strong>
                      </div>
                    </td>

                    <td>
                      <div className="ac-description">
                        {item.description ||
                          "Chưa có mô tả"}
                      </div>
                    </td>

                    <td>
                      <div className="ac-actions catalog-actions">
                        <button
                          className="ac-action catalog-action-btn view"
                          title="Xem chi tiết"
                          onClick={() => handleView(item)}
                        >
                          <i className="bi bi-eye"></i>
                        </button>

                        <button
                          className="ac-action catalog-action-btn edit"
                          title="Chỉnh sửa"
                          onClick={() => openEdit(item)}
                        >
                          <i className="bi bi-pencil-square"></i>
                        </button>

                        <button
                          className="ac-action catalog-action-btn delete"
                          title="Xóa"
                          onClick={() =>
                            handleDelete(item)
                          }
                        >
                          <i className="bi bi-trash"></i>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="ac-footer">
          Hiển thị {filteredItems.length}/{items.length}{" "}
          {label}
        </div>
      </div>

      {/* Modal thêm và chỉnh sửa */}
      {showModal && (
        <div className="ac-modal-overlay">
          <div className="ac-modal">
            <div className="ac-modal-header">
              <h5>
                <i
                  className={`bi ${
                    editing
                      ? "bi-pencil-square"
                      : "bi-plus-circle"
                  } me-2`}
                ></i>

                {editing
                  ? `Chỉnh sửa ${label}`
                  : `Thêm ${label} mới`}
              </h5>

              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
              >
                <i className="bi bi-x-lg"></i>
              </button>
            </div>

            <form onSubmit={handleSave}>
              <div className="ac-form-group">
                <label>
                  Tên {label}{" "}
                  <span className="text-danger">*</span>
                </label>

                <input
                  type="text"
                  placeholder={`Nhập tên ${label}`}
                  value={form.name}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      name: e.target.value,
                    })
                  }
                  required
                />
              </div>

              <div className="ac-form-group">
                <label>Mô tả</label>

                <textarea
                  rows={5}
                  placeholder={`Nhập mô tả ${label}...`}
                  value={form.description}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      description: e.target.value,
                    })
                  }
                />
              </div>

              <div className="ac-modal-actions">
                <button
                  type="button"
                  className="ac-cancel catalog-btn-secondary"
                  onClick={closeModal}
                  disabled={saving}
                >
                  Hủy bỏ
                </button>

                <button
                  type="submit"
                  className="ac-save catalog-btn-primary"
                  disabled={saving}
                >
                  {saving ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2"></span>
                      Đang lưu...
                    </>
                  ) : (
                    <>
                      <i className="bi bi-check-lg me-2"></i>

                      {editing
                        ? "Lưu thay đổi"
                        : "Thêm mới"}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}