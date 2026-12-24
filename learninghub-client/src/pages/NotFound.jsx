import { Link } from "react-router-dom";

export default function NotFound() {
    return (
        <div className="container text-center py-5">
            <i
                className="bi bi-exclamation-circle text-warning"
                style={{ fontSize: "90px" }}
            ></i>

            <h1 className="display-1 fw-bold text-primary">
                404
            </h1>

            <h3>Không tìm thấy trang</h3>

            <p className="text-secondary">
                Trang bạn đang tìm kiếm không tồn tại.
            </p>

            <Link to="/" className="btn btn-primary">
                <i className="bi bi-house me-2"></i>
                Quay về trang chủ
            </Link>
        </div>
    );
}