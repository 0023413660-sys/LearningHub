import { Link } from "react-router-dom";

export default function Forbidden() {
    return (
        <div className="container text-center py-5">
            <i
                className="bi bi-shield-lock text-danger"
                style={{ fontSize: "90px" }}
            ></i>

            <h1 className="display-1 fw-bold text-danger">
                403
            </h1>

            <h3>Không có quyền truy cập</h3>

            <p className="text-secondary">
                Bạn không có quyền truy cập vào trang này.
            </p>

            <Link to="/" className="btn btn-primary">
                <i className="bi bi-house me-2"></i>
                Quay về trang chủ
            </Link>
        </div>
    );
}