
import { useRef, useState } from "react";
import Swal from "sweetalert2";
import axiosClient from "../api/axiosClient";
import "../styles/admin-excel.css";

export default function AdminExcel() {
    const fileInputRef = useRef(null);

    const [loading, setLoading] = useState("");
    const [selectedFile, setSelectedFile] = useState(null);
    const [importing, setImporting] = useState(false);
    const [history, setHistory] = useState([]);

    const exportItems = [
        {
            key: "users",
            title: "Người dùng",
            description: "Xuất danh sách tài khoản, email và vai trò.",
            icon: "bi-people-fill",
            color: "blue",
            endpoint: "/Excel/export-users",
            filename: "LearningHub_NguoiDung.xlsx"
        },
        {
            key: "documents",
            title: "Tài liệu",
            description: "Xuất danh sách tài liệu học tập trên hệ thống.",
            icon: "bi-file-earmark-text-fill",
            color: "green",
            endpoint: "/Excel/export-documents",
            filename: "LearningHub_TaiLieu.xlsx"
        },
        {
            key: "courses",
            title: "Khóa học",
            description: "Xuất danh sách khóa học và thông tin giảng viên.",
            icon: "bi-book-half",
            color: "purple",
            endpoint: "/Excel/export-courses",
            filename: "LearningHub_KhoaHoc.xlsx"
        },
        {
            key: "downloads",
            title: "Lượt tải",
            description: "Xuất lịch sử tải tài liệu của người dùng.",
            icon: "bi-download",
            color: "orange",
            endpoint: "/Excel/export-downloads",
            filename: "LearningHub_LuotTai.xlsx"
        },
        {
            key: "subjects",
            title: "Môn học",
            description: "Xuất danh sách môn học đang quản lý.",
            icon: "bi-journal-bookmark-fill",
            color: "cyan",
            endpoint: "/Excel/export-subjects",
            filename: "LearningHub_MonHoc.xlsx"
        }
    ];

    // Lấy thông báo lỗi từ Backend
    const getErrorMessage = async (error) => {
        const data = error.response?.data;

        if (data instanceof Blob) {
            try {
                const text = await data.text();
                const json = JSON.parse(text);

                return json.message || json.title || "Có lỗi xảy ra.";
            } catch {
                return "Không thể xử lý yêu cầu. Vui lòng kiểm tra Backend.";
            }
        }

        return data?.message ||
            data?.title ||
            error.message ||
            "Có lỗi xảy ra.";
    };

    // Tải file Excel
    const downloadExcel = (blob, filename) => {
        const url = window.URL.createObjectURL(
            new Blob([blob], {
                type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            })
        );

        const link = document.createElement("a");
        link.href = url;
        link.download = filename;

        document.body.appendChild(link);
        link.click();
        link.remove();

        window.URL.revokeObjectURL(url);
    };

    // Ghi nhận lịch sử thao tác trên giao diện
    const addHistory = (title) => {
        setHistory((prev) => [
            {
                id: Date.now(),
                title,
                time: new Date().toLocaleString("vi-VN"),
                status: "Thành công"
            },
            ...prev
        ]);
    };

    // Xuất dữ liệu Excel
    const handleExport = async (item) => {
        try {
            setLoading(item.key);

            const response = await axiosClient.get(
                item.endpoint,
                {
                    responseType: "blob"
                }
            );

            downloadExcel(
                response.data,
                item.filename
            );

            addHistory(`Xuất Excel: ${item.title}`);

            Swal.fire({
                icon: "success",
                title: "Xuất Excel thành công!",
                text: `Đã tải file ${item.filename}`,
                timer: 1800,
                showConfirmButton: false
            });

        } catch (error) {
            console.error("Export Excel error:", error);

            Swal.fire({
                icon: "error",
                title: "Xuất Excel thất bại",
                text: await getErrorMessage(error)
            });
        } finally {
            setLoading("");
        }
    };

    // Tải file Excel mẫu
    const handleDownloadTemplate = async () => {
        try {
            setLoading("template");

            const response = await axiosClient.get(
                "/Excel/subject-template",
                {
                    responseType: "blob"
                }
            );

            downloadExcel(
                response.data,
                "Mau_Nhap_MonHoc.xlsx"
            );

            addHistory("Tải file mẫu môn học");

            Swal.fire({
                icon: "success",
                title: "Tải file mẫu thành công!",
                timer: 1500,
                showConfirmButton: false
            });

        } catch (error) {
            console.error(error);

            Swal.fire({
                icon: "error",
                title: "Không thể tải file mẫu",
                text: await getErrorMessage(error)
            });
        } finally {
            setLoading("");
        }
    };

    // Chọn file Excel
    const handleFileChange = (event) => {
        const file = event.target.files?.[0];

        if (!file) return;

        const validExtension = /\.(xlsx|xls)$/i.test(file.name);

        if (!validExtension) {
            Swal.fire(
                "File không hợp lệ",
                "Vui lòng chọn file Excel có định dạng .xlsx hoặc .xls",
                "warning"
            );

            event.target.value = "";
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            Swal.fire(
                "File quá lớn",
                "Dung lượng file không được vượt quá 5 MB.",
                "warning"
            );

            event.target.value = "";
            return;
        }

        setSelectedFile(file);
    };

    // Nhập dữ liệu môn học
    const handleImport = async () => {
        if (!selectedFile) {
            Swal.fire(
                "Chưa chọn file",
                "Vui lòng chọn file Excel trước khi nhập.",
                "warning"
            );
            return;
        }

        const result = await Swal.fire({
            title: "Xác nhận nhập Excel?",
            text: `Bạn có muốn nhập dữ liệu từ ${selectedFile.name}?`,
            icon: "question",
            showCancelButton: true,
            confirmButtonText: "Đồng ý nhập",
            cancelButtonText: "Hủy",
            confirmButtonColor: "#2563eb"
        });

        if (!result.isConfirmed) return;

        try {
            setImporting(true);

            const formData = new FormData();
            formData.append("file", selectedFile);

            const response = await axiosClient.post(
                "/Excel/import-subjects",
                formData,
                {
                    headers: {
                        "Content-Type": "multipart/form-data"
                    }
                }
            );

            const data = response.data;

            addHistory("Nhập danh sách môn học từ Excel");

            setSelectedFile(null);

            if (fileInputRef.current) {
                fileInputRef.current.value = "";
            }

            Swal.fire({
                icon: "success",
                title: "Nhập Excel thành công!",
                text: data?.message ||
                    "Dữ liệu môn học đã được nhập vào hệ thống."
            });

        } catch (error) {
            console.error("Import Excel error:", error);

            Swal.fire({
                icon: "error",
                title: "Nhập Excel thất bại",
                text: await getErrorMessage(error)
            });
        } finally {
            setImporting(false);
        }
    };

    return (
        <div className="ae-page">

            {/* Tiêu đề */}
            <div className="ae-heading">
                <div>
                    <h2>Quản lý Excel</h2>
                    <p>
                        Xuất dữ liệu và nhập dữ liệu hệ thống LearningHub
                        bằng Microsoft Excel.
                    </p>
                </div>

                <div className="ae-heading-icon">
                    <i className="bi bi-file-earmark-spreadsheet-fill"></i>
                </div>
            </div>

            {/* Thống kê */}
            <div className="ae-stats">

                <div className="ae-stat-card">
                    <div className="ae-stat-icon blue">
                        <i className="bi bi-file-earmark-excel"></i>
                    </div>
                    <div>
                        <p>Chức năng xuất Excel</p>
                        <h3>05</h3>
                    </div>
                </div>

                <div className="ae-stat-card">
                    <div className="ae-stat-icon green">
                        <i className="bi bi-upload"></i>
                    </div>
                    <div>
                        <p>Chức năng nhập Excel</p>
                        <h3>01</h3>
                    </div>
                </div>

                <div className="ae-stat-card">
                    <div className="ae-stat-icon purple">
                        <i className="bi bi-file-earmark-arrow-down"></i>
                    </div>
                    <div>
                        <p>File đã tải trong phiên</p>
                        <h3>{history.filter(
                            h => h.title.startsWith("Xuất Excel")
                            || h.title.startsWith("Tải file")
                        ).length}</h3>
                    </div>
                </div>

                <div className="ae-stat-card">
                    <div className="ae-stat-icon orange">
                        <i className="bi bi-clock-history"></i>
                    </div>
                    <div>
                        <p>Lịch sử thao tác</p>
                        <h3>{history.length}</h3>
                    </div>
                </div>

            </div>

            {/* Xuất Excel */}
            <div className="ae-panel">

                <div className="ae-panel-heading">
                    <div>
                        <h5>
                            <i className="bi bi-file-earmark-arrow-down"></i>
                            Xuất dữ liệu Excel
                        </h5>
                        <p>
                            Chọn loại dữ liệu muốn xuất về máy tính.
                        </p>
                    </div>
                </div>

                <div className="ae-export-grid">

                    {exportItems.map((item) => (
                        <div className="ae-export-card" key={item.key}>

                            <div className={`ae-export-icon ${item.color}`}>
                                <i className={`bi ${item.icon}`}></i>
                            </div>

                            <div className="ae-export-content">
                                <h6>{item.title}</h6>
                                <p>{item.description}</p>
                            </div>

                            <button
                                className="ae-export-btn"
                                onClick={() => handleExport(item)}
                                disabled={loading !== ""}
                            >
                                {loading === item.key ? (
                                    <>
                                        <span className="spinner-border spinner-border-sm"></span>
                                        Đang xuất...
                                    </>
                                ) : (
                                    <>
                                        <i className="bi bi-download"></i>
                                        Xuất Excel
                                    </>
                                )}
                            </button>

                        </div>
                    ))}

                </div>
            </div>

            {/* Nhập Excel */}
            <div className="ae-panel">

                <div className="ae-panel-heading">
                    <div>
                        <h5>
                            <i className="bi bi-file-earmark-arrow-up"></i>
                            Nhập dữ liệu môn học
                        </h5>
                        <p>
                            Nhập danh sách môn học từ file Excel vào cơ sở dữ liệu.
                        </p>
                    </div>
                </div>

                <div className="ae-import-content">

                    <div className="ae-template-box">
                        <div className="ae-template-icon">
                            <i className="bi bi-file-earmark-excel-fill"></i>
                        </div>

                        <div className="ae-template-info">
                            <h6>File Excel mẫu môn học</h6>
                            <p>
                                Tải file mẫu, điền thông tin môn học
                                rồi sử dụng chức năng nhập dữ liệu.
                            </p>
                        </div>

                        <button
                            className="ae-template-btn"
                            onClick={handleDownloadTemplate}
                            disabled={loading !== "" || importing}
                        >
                            <i className="bi bi-download"></i>
                            {loading === "template"
                                ? "Đang tải..."
                                : "Tải file mẫu"}
                        </button>
                    </div>

                    <div className="ae-upload-box">

                        <div className="ae-upload-icon">
                            <i className="bi bi-cloud-arrow-up-fill"></i>
                        </div>

                        <h6>Chọn file Excel để nhập dữ liệu</h6>

                        <p>
                            Hỗ trợ định dạng XLSX, XLS.
                            Dung lượng tối đa 5 MB.
                        </p>

                        <input
                            ref={fileInputRef}
                            type="file"
                            accept=".xlsx,.xls"
                            onChange={handleFileChange}
                            hidden
                        />

                        <button
                            className="ae-choose-btn"
                            onClick={() => fileInputRef.current?.click()}
                            disabled={importing}
                        >
                            <i className="bi bi-folder2-open"></i>
                            Chọn file Excel
                        </button>

                        {selectedFile && (
                            <div className="ae-selected-file">
                                <i className="bi bi-file-earmark-excel-fill"></i>

                                <div>
                                    <strong>{selectedFile.name}</strong>
                                    <small>
                                        {(selectedFile.size / 1024).toFixed(2)} KB
                                    </small>
                                </div>

                                <button
                                    onClick={() => {
                                        setSelectedFile(null);
                                        if (fileInputRef.current) {
                                            fileInputRef.current.value = "";
                                        }
                                    }}
                                    disabled={importing}
                                    title="Xóa file đã chọn"
                                >
                                    <i className="bi bi-x-circle"></i>
                                </button>
                            </div>
                        )}

                        <button
                            className="ae-import-btn"
                            onClick={handleImport}
                            disabled={!selectedFile || importing}
                        >
                            {importing ? (
                                <>
                                    <span className="spinner-border spinner-border-sm"></span>
                                    Đang nhập dữ liệu...
                                </>
                            ) : (
                                <>
                                    <i className="bi bi-cloud-upload"></i>
                                    Nhập dữ liệu vào hệ thống
                                </>
                            )}
                        </button>

                    </div>
                </div>
            </div>

            {/* Lịch sử */}
            <div className="ae-panel">

                <div className="ae-panel-heading">
                    <div>
                        <h5>
                            <i className="bi bi-clock-history"></i>
                            Lịch sử thao tác
                        </h5>
                        <p>
                            Các thao tác Excel được thực hiện trong phiên hiện tại.
                        </p>
                    </div>

                    <button
                        className="ae-clear-btn"
                        onClick={() => setHistory([])}
                        disabled={history.length === 0}
                    >
                        <i className="bi bi-trash"></i>
                        Xóa lịch sử
                    </button>
                </div>

                {history.length === 0 ? (
                    <div className="ae-empty">
                        <i className="bi bi-inbox"></i>
                        <p>Chưa có thao tác nào.</p>
                    </div>
                ) : (
                    <div className="ae-history-table-wrap">
                        <table className="ae-history-table">
                            <thead>
                                <tr>
                                    <th>STT</th>
                                    <th>Nội dung thao tác</th>
                                    <th>Thời gian</th>
                                    <th>Trạng thái</th>
                                </tr>
                            </thead>

                            <tbody>
                                {history.map((item, index) => (
                                    <tr key={item.id}>
                                        <td>{index + 1}</td>
                                        <td>{item.title}</td>
                                        <td>{item.time}</td>
                                        <td>
                                            <span className="ae-success-badge">
                                                <i className="bi bi-check-circle-fill"></i>
                                                {item.status}
                                            </span>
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
