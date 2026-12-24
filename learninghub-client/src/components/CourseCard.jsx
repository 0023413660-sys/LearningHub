import { Link } from "react-router-dom";

export default function CourseCard({ course }) {

    return (
        <div className="course-card">

            <div className="course-thumbnail">

                {course.thumbnail ? (
                    <img
                        src={course.thumbnail}
                        alt={course.courseName}
                        onError={(e) => {
                            e.currentTarget.style.display = "none";
                        }}
                    />
                ) : null}

                <div className="course-thumbnail-placeholder">
                    <i className="bi bi-mortarboard-fill"></i>
                </div>

                <span className="course-badge">
                    Miễn phí
                </span>

            </div>

            <div className="course-card-body">

                <span className="course-subject">
                    {course.subjectName || "Khóa học trực tuyến"}
                </span>

                <h5 className="course-title">
                    {course.courseName}
                </h5>

                <p className="course-description">
                    {course.description || "Khám phá kiến thức mới cùng LearningHub."}
                </p>

                <div className="course-instructor">

                    <i className="bi bi-person-circle"></i>

                    <span>
                        {course.instructorName ||
                            course.fullName ||
                            "Giảng viên LearningHub"}
                    </span>

                </div>

                <div className="course-meta">

                    <span>
                        <i className="bi bi-play-circle"></i>
                        {" "}{course.totalLessons || 0} bài học
                    </span>

                    <span>
                        <i className="bi bi-people"></i>
                        {" "}{course.totalStudents || 0} học viên
                    </span>

                </div>

            </div>

            <div className="course-card-footer">

                <Link
                    to={`/student/courses/${course.courseId}`}
                    className="btn btn-primary w-100"
                >
                    Khám phá khóa học
                    <i className="bi bi-arrow-right ms-2"></i>
                </Link>

            </div>

        </div>
    );
}