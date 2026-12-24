import { useEffect, useMemo, useState } from "react";
import documentApi from "../api/documentApi";
import DocumentCard from "../components/DocumentCard";
import "../styles/documents.css";

const PAGE_SIZE = 9;

function getList(response, key) {
    const data = response?.data ?? response;

    if (Array.isArray(data)) {
        return data;
    }

    return Array.isArray(data?.[key])
        ? data[key]
        : [];
}

export default function StudentDocuments() {

    const [documents, setDocuments] = useState([]);
    const [subjects, setSubjects] = useState([]);
    const [categories, setCategories] = useState([]);

    const [keyword, setKeyword] = useState("");
    const [subjectId, setSubjectId] = useState("");
    const [categoryId, setCategoryId] = useState("");
    const [fileType, setFileType] = useState("");
    const [sortBy, setSortBy] = useState("newest");

    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // Lấy dữ liệu từ Backend
    useEffect(() => {

        let active = true;

        const loadData = async () => {
            try {
                const [docRes, subRes, catRes] =
                    await Promise.all([
                        documentApi.getAll(),
                        documentApi.getSubjects(),
                        documentApi.getCategories()
                    ]);

                if (!active) return;

                setDocuments(
                    getList(docRes, "documents")
                );

                setSubjects(
                    getList(subRes, "subjects")
                );

                setCategories(
                    getList(catRes, "categories")
                );

            } catch (err) {
                console.error(err);

                if (active) {
                    setError(
                        "Không thể tải dữ liệu. Vui lòng thử lại."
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

    // Tìm kiếm, lọc và sắp xếp
    const filteredDocuments = useMemo(() => {

        let result = [...documents];

        const searchText =
            keyword.trim().toLowerCase();

        if (searchText) {
            result = result.filter((doc) =>
                (doc.title || "")
                    .toLowerCase()
                    .includes(searchText) ||
                (doc.description || "")
                    .toLowerCase()
                    .includes(searchText)
            );
        }

        if (subjectId) {
            result = result.filter(
                (doc) =>
                    String(doc.subjectId) === subjectId
            );
        }

        if (categoryId) {
            result = result.filter(
                (doc) =>
                    String(doc.categoryId) === categoryId
            );
        }

        if (fileType) {
            result = result.filter((doc) => {

                const type = (doc.fileType || "")
                    .replace(/^\./, "")
                    .toLowerCase();

                if (fileType === "word") {
                    return ["doc", "docx"].includes(type);
                }

                if (fileType === "excel") {
                    return ["xls", "xlsx"].includes(type);
                }

                if (fileType === "powerpoint") {
                    return ["ppt", "pptx"].includes(type);
                }

                return type === fileType;
            });
        }

        switch (sortBy) {

            case "downloads":
                result.sort(
                    (a, b) =>
                        (b.downloadCount || 0) -
                        (a.downloadCount || 0)
                );
                break;

            case "views":
                result.sort(
                    (a, b) =>
                        (b.viewCount || 0) -
                        (a.viewCount || 0)
                );
                break;

            case "name":
                result.sort((a, b) =>
                    (a.title || "").localeCompare(
                        b.title || "",
                        "vi"
                    )
                );
                break;

            default:
                result.sort(
                    (a, b) =>
                        new Date(b.createdAt || 0) -
                        new Date(a.createdAt || 0)
                );
        }

        return result;

    }, [
        documents,
        keyword,
        subjectId,
        categoryId,
        fileType,
        sortBy
    ]);

    // Phân trang
    const totalPages = Math.max(
        1,
        Math.ceil(filteredDocuments.length / PAGE_SIZE)
    );

    const currentPage = Math.min(page, totalPages);

    const currentDocuments = filteredDocuments.slice(
        (currentPage - 1) * PAGE_SIZE,
        currentPage * PAGE_SIZE
    );

    // Thay đổi bộ lọc
    const handleFilter = (setter, value) => {
        setter(value);
        setPage(1);
    };

    // Xóa bộ lọc
    const handleReset = () => {
        setKeyword("");
        setSubjectId("");
        setCategoryId("");
        setFileType("");
        setSortBy("newest");
        setPage(1);
    };

    return (
        <div className="documents-page">

            {/* Banner */}
            <div className="documents-banner">

                <div className="documents-banner-icon">
                    <i className="bi bi-folder2-open"></i>
                </div>

                <h1>Kho tài liệu học tập</h1>

                <p>
                    Khám phá và tìm kiếm tài liệu học tập
                    được chia sẻ trên LearningHub.
                </p>

                <span>
                    <i className="bi bi-file-earmark-text me-2"></i>
                    {documents.length} tài liệu hiện có
                </span>

            </div>

            {/* Bộ lọc */}
            <div className="documents-filter">

                <h5>
                    <i className="bi bi-funnel me-2"></i>
                    Tìm kiếm và bộ lọc
                </h5>

                <div className="documents-search-box">

                    <i className="bi bi-search"></i>

                    <input
                        type="text"
                        placeholder="Nhập tên tài liệu cần tìm..."
                        value={keyword}
                        onChange={(e) =>
                            handleFilter(
                                setKeyword,
                                e.target.value
                            )
                        }
                    />

                </div>

                <div className="documents-filter-grid">

                    {/* Môn học */}
                    <div className="filter-group">

                        <label>Môn học</label>

                        <select
                            value={subjectId}
                            onChange={(e) =>
                                handleFilter(
                                    setSubjectId,
                                    e.target.value
                                )
                            }
                        >
                            <option value="">
                                Tất cả môn học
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
                    <div className="filter-group">

                        <label>Danh mục</label>

                        <select
                            value={categoryId}
                            onChange={(e) =>
                                handleFilter(
                                    setCategoryId,
                                    e.target.value
                                )
                            }
                        >
                            <option value="">
                                Tất cả danh mục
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

                    {/* Định dạng */}
                    <div className="filter-group">

                        <label>Định dạng</label>

                        <select
                            value={fileType}
                            onChange={(e) =>
                                handleFilter(
                                    setFileType,
                                    e.target.value
                                )
                            }
                        >
                            <option value="">
                                Tất cả định dạng
                            </option>

                            <option value="pdf">PDF</option>
                            <option value="word">Word</option>
                            <option value="excel">Excel</option>

                            <option value="powerpoint">
                                PowerPoint
                            </option>

                            <option value="txt">TXT</option>

                        </select>

                    </div>

                    {/* Sắp xếp */}
                    <div className="filter-group">

                        <label>Sắp xếp</label>

                        <select
                            value={sortBy}
                            onChange={(e) =>
                                handleFilter(
                                    setSortBy,
                                    e.target.value
                                )
                            }
                        >
                            <option value="newest">
                                Mới nhất
                            </option>

                            <option value="downloads">
                                Lượt tải nhiều nhất
                            </option>

                            <option value="views">
                                Lượt xem nhiều nhất
                            </option>

                            <option value="name">
                                Tên A - Z
                            </option>

                        </select>

                    </div>

                </div>

                <button
                    className="documents-reset-btn"
                    onClick={handleReset}
                >
                    <i className="bi bi-arrow-counterclockwise me-2"></i>
                    Xóa bộ lọc
                </button>

            </div>

            {/* Thông báo lỗi */}
            {error && (
                <div className="alert alert-danger">
                    {error}
                </div>
            )}

            {/* Đang tải */}
            {loading ? (

                <div className="documents-loading">

                    <div className="spinner-border text-primary"></div>

                    <p>Đang tải tài liệu...</p>

                </div>

            ) : !error && (

                <>

                    {/* Kết quả */}
                    <div className="documents-result-header">

                        <h5>
                            Danh sách tài liệu
                        </h5>

                        <span>
                            Tìm thấy {filteredDocuments.length} tài liệu
                        </span>

                    </div>

                    {currentDocuments.length === 0 ? (

                        <div className="documents-empty">

                            <i className="bi bi-folder-x"></i>

                            <h4>Không tìm thấy tài liệu</h4>

                            <p>
                                Hãy thử thay đổi từ khóa
                                hoặc bộ lọc tìm kiếm.
                            </p>

                            <button
                                onClick={handleReset}
                                className="btn btn-primary"
                            >
                                Xóa bộ lọc
                            </button>

                        </div>

                    ) : (

                        <div className="documents-list-grid">

                            {currentDocuments.map((document) => (

                                <DocumentCard
                                    key={document.documentId}
                                    document={document}
                                />

                            ))}

                        </div>

                    )}

                    {/* Phân trang */}
                    {totalPages > 1 && (

                        <div className="documents-pagination">

                            <button
                                disabled={currentPage === 1}
                                onClick={() =>
                                    setPage(currentPage - 1)
                                }
                            >
                                <i className="bi bi-chevron-left"></i>
                            </button>

                            {Array.from(
                                { length: totalPages },
                                (_, index) => index + 1
                            ).map((number) => (

                                <button
                                    key={number}
                                    className={
                                        currentPage === number
                                            ? "active"
                                            : ""
                                    }
                                    onClick={() =>
                                        setPage(number)
                                    }
                                >
                                    {number}
                                </button>

                            ))}

                            <button
                                disabled={
                                    currentPage === totalPages
                                }
                                onClick={() =>
                                    setPage(currentPage + 1)
                                }
                            >
                                <i className="bi bi-chevron-right"></i>
                            </button>

                        </div>

                    )}

                </>

            )}

        </div>
    );
}