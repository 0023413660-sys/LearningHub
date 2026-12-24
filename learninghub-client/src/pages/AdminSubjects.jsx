import AdminCatalog from "../components/AdminCatalog";
import subjectsApi from "../api/subjectsApi";

export default function AdminSubjects() {
  return (
    <AdminCatalog
      api={subjectsApi}
      title="Quản lý môn học"
      label="môn học"
      idField="subjectId"
      nameField="subjectName"
      icon="bi-book"
    />
  );
}