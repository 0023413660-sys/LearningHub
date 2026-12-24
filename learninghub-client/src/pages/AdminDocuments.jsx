
import { useEffect, useState } from "react";
import Swal from "sweetalert2";
import adminDocumentsApi from "../api/adminDocumentsApi";
import "../styles/admin-documents.css";

const statusNames = {
  Pending: "Chờ duyệt",
  Approved: "Đã duyệt",
  Rejected: "Từ chối",
  Deleted: "Đã xóa",
};

const getData = (response) =>
  response?.data?.data ?? response?.data ?? response;

const getList = (response) => {
  const data = getData(response);
  return Array.isArray(data) ? data : data?.items ?? [];
};

const formatSize = (size) => {
  if (!size) return "0 KB";
  return size >= 1048576
    ? `${(size / 1048576).toFixed(2)} MB`
    : `${(size / 1024).toFixed(2)} KB`;
};

const formatDate = (date) =>
  date ? new Date(date).toLocaleDateString("vi-VN") : "—";

export default function AdminDocuments({ pendingOnly = false }) {
  const [documents, setDocuments] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [categories, setCategories] = useState([]);
  const [keyword, setKeyword] = useState("");
  const [status, setStatus] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState(null);
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);
  const loadData = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await adminDocumentsApi.getAll();
      setDocuments(getList(response));
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Không thể tải danh sách tài liệu."
      );
    } finally {
      setLoading(false);
    }
  };

 useEffect(() => {
    const initialize = async () => {
        await loadData();
    };

    initialize();
    Promise.all([
      adminDocumentsApi.getSubjects(),
      adminDocumentsApi.getCategories(),
    ])
      .then(([s, c]) => {
        setSubjects(getList(s));
        setCategories(getList(c));
      })
      .catch(console.error);
  }, []);

  const stats = [
    {
      label: "Tổng tài liệu",
      value: documents.filter(d => d.status !== "Deleted").length,
      icon: "bi-files",
      color: "blue",
    },
    {
      label: "Chờ duyệt",
      value: documents.filter(d => d.status === "Pending").length,
      icon: "bi-hourglass-split",
      color: "orange",
    },
    {
      label: "Đã duyệt",
      value: documents.filter(d => d.status === "Approved").length,
      icon: "bi-check-circle-fill",
      color: "green",
    },
    {
      label: "Từ chối",
      value: documents.filter(d => d.status === "Rejected").length,
      icon: "bi-x-circle-fill",
      color: "red",
    },
  ];

  const filtered = documents.filter((d) => {
    const search = keyword.trim().toLowerCase();

    const matchKeyword = [
      d.title,
      d.description,
      d.fullName,
      d.subjectName,
      d.categoryName,
    ].some(value =>
      String(value ?? "").toLowerCase().includes(search)
    );

    const matchStatus = pendingOnly
      ? d.status === "Pending"
      : !status || d.status === status;

    const matchSubject =
      !subjectId || String(d.subjectId) === subjectId;

    return matchKeyword && matchStatus && matchSubject;
  });

  const showError = (err) => {
    Swal.fire({
      icon: "error",
      title: "Có lỗi xảy ra",
      text: err.response?.data?.message ||
        "Không thể thực hiện thao tác.",
    });
  };

  const handleAction = async (doc, action) => {
    const labels = {
      approve: "Duyệt tài liệu",
      reject: "Từ chối tài liệu",
      remove: "Xóa tài liệu",
    };

    const result = await Swal.fire({
      title: labels[action],
      text: `Bạn có chắc muốn thực hiện với "${doc.title}"?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: action === "approve"
        ? "#16a34a"
        : "#dc2626",
      cancelButtonColor: "#64748b",
      confirmButtonText: "Xác nhận",
      cancelButtonText: "Hủy bỏ",
      reverseButtons: true,
    });

    if (!result.isConfirmed) return;

    setBusy(true);

    try {
      await adminDocumentsApi[action](doc.documentId);

      setSelected(null);
      await loadData();

      Swal.fire({
        icon: "success",
        title: "Thành công!",
        text: `${labels[action]} thành công.`,
        timer: 1600,
        showConfirmButton: false,
      });
    } catch (err) {
      showError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleView = async (doc) => {
    try {
      const response = await adminDocumentsApi.getById(
        doc.documentId
      );

      setSelected({
        ...doc,
        ...getData(response),
      });
    } catch (err) {
      showError(err);
    }
  };

  const handleDownload = async (doc) => {
    try {
      const response = await adminDocumentsApi.download(
        doc.documentId
      );

      const data = response.data ?? response;
      const blob = data instanceof Blob
        ? data
        : new Blob([data]);

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");

      const extension = doc.fileType || "";
      link.href = url;
      link.download = doc.title +
        (extension && !extension.startsWith(".")
          ? "." + extension
          : extension);

      document.body.appendChild(link);
      link.click();
      link.remove();

      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      showError(err);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();

    if (!editing.title.trim()) {
      return Swal.fire(
        "Thông báo",
        "Vui lòng nhập tiêu đề tài liệu.",
        "warning"
      );
    }

    setBusy(true);

    try {
      await adminDocumentsApi.update(editing.documentId, {
        title: editing.title.trim(),
        description: editing.description || "",
        subjectId: Number(editing.subjectId),
        categoryId: Number(editing.categoryId),
      });

      setEditing(null);
      await loadData();

      Swal.fire({
        icon: "success",
        title: "Cập nhật thành công",
        timer: 1500,
        showConfirmButton: false,
      });
    } catch (err) {
      showError(err);
    } finally {
      setBusy(false);
    }
  };

  const renderStatus = (value) => (
    <span className={`ad-badge ${value?.toLowerCase()}`}>
      {statusNames[value] || value || "Không xác định"}
    </span>
  );

  const actionButton = (icon, color, title, onClick) => (
    <button
      type="button"
      className={`ad-action ${color}`}
      title={title}
      aria-label={title}
      onClick={onClick}
      disabled={busy}
    >
      <i className={`bi ${icon}`} />
    </button>
  );

  return (
    <div className="ad-page">
      <div className="ad-heading">
        <div>
          <h2>
            {pendingOnly
              ? "Xét duyệt tài liệu"
              : "Quản lý tài liệu"}
          </h2>
          <p>
            Quản lý và kiểm duyệt kho tài liệu học tập LearningHub.
          </p>
        </div>

        <button
          className="ad-primary"
          onClick={loadData}
          disabled={loading || busy}
        >
          <i className="bi bi-arrow-clockwise" />
          Làm mới
        </button>
      </div>

      <div className="ad-stats">
        {stats.map((item) => (
          <div className="ad-stat-card" key={item.label}>
            <div className={`ad-stat-icon ${item.color}`}>
              <i className={`bi ${item.icon}`} />
            </div>
            <div>
              <p>{item.label}</p>
              <h3>{loading ? "—" : item.value}</h3>
            </div>
          </div>
        ))}
      </div>

      <section className="ad-panel">
        <div className="ad-panel-title">
          <h5>
            <i className="bi bi-folder2-open" />
            {pendingOnly
              ? "Tài liệu đang chờ duyệt"
              : "Danh sách tài liệu"}
          </h5>
          <span>{filtered.length} tài liệu</span>
        </div>

        <div className="ad-filters">
          <div className="ad-search">
            <i className="bi bi-search" />
            <input
              value={keyword}
              placeholder="Tìm tên tài liệu, người tải lên..."
              onChange={(e) => setKeyword(e.target.value)}
            />
          </div>

          {!pendingOnly && (
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="">Tất cả trạng thái</option>
              {Object.entries(statusNames).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          )}

          <select
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
          >
            <option value="">Tất cả môn học</option>
            {subjects.map(s => (
              <option key={s.subjectId} value={s.subjectId}>
                {s.subjectName}
              </option>
            ))}
          </select>

          <button
            className="ad-reset"
            onClick={() => {
              setKeyword("");
              setStatus("");
              setSubjectId("");
            }}
          >
            <i className="bi bi-funnel" /> Đặt lại
          </button>
        </div>

        {error && <div className="alert alert-danger">{error}</div>}

        {loading ? (
          <div className="ad-empty">
            <div className="spinner-border text-primary" />
            <p>Đang tải dữ liệu...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="ad-empty">
            <i className="bi bi-folder2-open" />
            <p>Không tìm thấy tài liệu.</p>
          </div>
        ) : (
          <div className="ad-table-wrap">
            <table className="ad-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Tên tài liệu</th>
                  <th>Môn học</th>
                  <th>Người tải lên</th>
                  <th>Lượt tải</th>
                  <th>Trạng thái</th>
                  <th>Thao tác</th>
                </tr>
              </thead>

              <tbody>
                {filtered.map(doc => (
                  <tr key={doc.documentId}>
                    <td>#{doc.documentId}</td>
                    <td>
                      <div className="ad-document">
                        <div className="ad-file-icon">
                          <i className="bi bi-file-earmark-text-fill" />
                        </div>
                        <div>
                          <strong>{doc.title}</strong>
                          <small>
                            {doc.fileType?.replace(".", "").toUpperCase()}
                            {" · "}
                            {formatSize(doc.fileSize)}
                            {" · "}
                            {formatDate(doc.createdAt)}
                          </small>
                        </div>
                      </div>
                    </td>
                    <td>{doc.subjectName || "—"}</td>
                    <td>{doc.fullName || "—"}</td>
                    <td>{doc.downloadCount ?? 0}</td>
                    <td>{renderStatus(doc.status)}</td>
                    <td>
                      <div className="ad-actions">
                        {actionButton(
                          "bi-eye", "blue", "Xem chi tiết",
                          () => handleView(doc)
                        )}

                        {doc.status !== "Deleted" && (
                          <>
                            {actionButton(
                              "bi-download", "teal", "Tải tài liệu",
                              () => handleDownload(doc)
                            )}

                            {actionButton(
                              "bi-pencil-square", "orange", "Chỉnh sửa",
                              () => setEditing({ ...doc })
                            )}

                            {doc.status === "Pending" && (
                              <>
                                {actionButton(
                                  "bi-check-lg", "green", "Duyệt",
                                  () => handleAction(doc, "approve")
                                )}
                                {actionButton(
                                  "bi-x-lg", "red", "Từ chối",
                                  () => handleAction(doc, "reject")
                                )}
                              </>
                            )}

                            {actionButton(
                              "bi-trash", "red", "Xóa",
                              () => handleAction(doc, "remove")
                            )}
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

        <div className="ad-footer">
          Hiển thị {filtered.length} tài liệu
        </div>
      </section>

      {selected && (
        <div className="ad-overlay">
          <div className="ad-modal">
            <div className="ad-modal-header">
              <h5>Chi tiết tài liệu</h5>
              <button onClick={() => setSelected(null)}>
                <i className="bi bi-x-lg" />
              </button>
            </div>

            <div className="ad-detail-title">
              <i className="bi bi-file-earmark-text" />
              <h4>{selected.title}</h4>
              {renderStatus(selected.status)}
            </div>

            {[
              ["Người tải lên", selected.fullName],
              ["Môn học", selected.subjectName],
              ["Danh mục", selected.categoryName],
              ["Định dạng", selected.fileType],
              ["Dung lượng", formatSize(selected.fileSize)],
              ["Ngày tải lên", formatDate(selected.createdAt)],
              ["Lượt tải xuống", selected.downloadCount ?? 0],
              ["Lượt xem", selected.viewCount ?? 0],
            ].map(([label, value]) => (
              <div className="ad-detail-row" key={label}>
                <span>{label}</span>
                <strong>{value ?? "—"}</strong>
              </div>
            ))}

            <div className="ad-description">
              <strong>Mô tả tài liệu</strong>
              <p>{selected.description || "Chưa có mô tả."}</p>
            </div>

            {selected.status !== "Deleted" && (
              <button
                className="ad-primary ad-full"
                onClick={() => handleDownload(selected)}
              >
                <i className="bi bi-download" />
                Tải file tài liệu
              </button>
            )}
          </div>
        </div>
      )}

      {editing && (
        <div className="ad-overlay">
          <form className="ad-modal" onSubmit={handleSave}>
            <div className="ad-modal-header">
              <h5>Chỉnh sửa tài liệu</h5>
              <button
                type="button"
                onClick={() => setEditing(null)}
              >
                <i className="bi bi-x-lg" />
              </button>
            </div>

            <div className="ad-form-group">
              <label>Tiêu đề tài liệu</label>
              <input
                required
                value={editing.title}
                onChange={e => setEditing({
                  ...editing,
                  title: e.target.value,
                })}
              />
            </div>

            <div className="ad-form-group">
              <label>Mô tả</label>
              <textarea
                rows={4}
                value={editing.description || ""}
                onChange={e => setEditing({
                  ...editing,
                  description: e.target.value,
                })}
              />
            </div>

            <div className="ad-form-group">
              <label>Môn học</label>
              <select
                required
                value={editing.subjectId ?? ""}
                onChange={e => setEditing({
                  ...editing,
                  subjectId: e.target.value,
                })}
              >
                <option value="">Chọn môn học</option>
                {subjects.map(s => (
                  <option key={s.subjectId} value={s.subjectId}>
                    {s.subjectName}
                  </option>
                ))}
              </select>
            </div>

            <div className="ad-form-group">
              <label>Danh mục</label>
              <select
                required
                value={editing.categoryId ?? ""}
                onChange={e => setEditing({
                  ...editing,
                  categoryId: e.target.value,
                })}
              >
                <option value="">Chọn danh mục</option>
                {categories.map(c => (
                  <option key={c.categoryId} value={c.categoryId}>
                    {c.categoryName}
                  </option>
                ))}
              </select>
            </div>

            <button
              className="ad-primary ad-full"
              type="submit"
              disabled={busy}
            >
              <i className="bi bi-floppy" />
              {busy ? "Đang lưu..." : "Lưu thay đổi"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
