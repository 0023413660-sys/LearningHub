import AdminCatalog from "../components/AdminCatalog";
import categoriesApi from "../api/categoriesApi";

export default function AdminCategories() {
  return (
    <AdminCatalog
      api={categoriesApi}
      title="Quản lý danh mục"
      label="danh mục"
      idField="categoryId"
      nameField="categoryName"
      icon="bi-folder"
    />
  );
}