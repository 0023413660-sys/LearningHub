import { Link } from "react-router-dom";

export default function DocumentCard({ document }) {
    const fileType = (document.fileType || "")
        .toLowerCase()
        .replace(".", "");

    const getFileIcon = () => {
        switch (fileType) {
            case "pdf":
                return "bi-file-earmark-pdf-fill text-danger";

            case "doc":
            case "docx":
                return "bi-file-earmark-word-fill text-primary";

            case "xls":
            case "xlsx":
                return "bi-file-earmark-excel-fill text-success";

            case "ppt":
            case "pptx":
                return "bi-file-earmark-ppt-fill text-warning";

            default:
                return "bi-file-earmark-text-fill text-secondary";
        }
    };

    const formatFileSize = (bytes) => {
        if (!bytes) return "0 KB";

        if (bytes < 1024 * 1024) {
            return (bytes / 1024).toFixed(1) + " KB";
        }

        return (bytes / (1024 * 1024)).toFixed(1) + " MB";
    };

    return (
        <div className="document-card">

            <div className="document-card-top">

                <div className="document-file-icon">
                    <i className={`bi ${getFileIcon()}`}></i>
                </div>

                <span className="document-type">
                    {fileType.toUpperCase() || "FILE"}
                </span>

            </div>

            <div className="document-card-body">

                <span className="document-subject">
                    {document.subjectName || "Tài liệu học tập"}
                </span>

                <h5 className="document-title">
                    {document.title}
                </h5>

                <p className="document-description">
                    {document.description || "Chưa có mô tả tài liệu."}
                </p>

                <div className="document-author">
                    <i className="bi bi-person-circle"></i>

                    {document.fullName ||
                        document.userName ||
                        document.uploaderName ||
                        "Thành viên LearningHub"}
                </div>

                <div className="document-meta">

                    <span>
                        <i className="bi bi-eye"></i>
                        {" "}{document.viewCount || 0}
                    </span>

                    <span>
                        <i className="bi bi-download"></i>
                        {" "}{document.downloadCount || 0}
                    </span>

                    <span>
                        <i className="bi bi-hdd"></i>
                        {" "}{formatFileSize(document.fileSize)}
                    </span>

                </div>

            </div>

            <div className="document-card-footer">

                <Link
                    to={`/student/documents/${document.documentId}`}
                    className="btn btn-outline-primary w-100"
                >
                    <i className="bi bi-eye me-2"></i>
                    Xem chi tiết
                </Link>

            </div>

        </div>
    );
}