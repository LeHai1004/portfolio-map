import { lazy } from "react";

export const HomePage = lazy(() => import("./HomePage"));
export const ProjectFormPage = lazy(
  () => import("../features/projects/ProjectFormPage"),
);
export const ProjectDetailPage = lazy(
  () => import("../features/projects/ProjectDetailPage"),
);
export const MyProjectsPage = lazy(
  () => import("../features/projects/MyProjectsPage"),
);
export const CompanyProfilePage = lazy(
  () => import("../features/company/CompanyProfilePage"),
);
export const CompanyDashboardPage = lazy(
  () => import("../features/company/CompanyDashboardPage"),
);
export const InboxPage = lazy(
  () => import("../features/company/InboxPage"),
);
export const LoginPage = lazy(() => import("../features/auth/LoginPage"));
export const RegisterPage = lazy(() => import("../features/auth/RegisterPage"));
export const ProfilePage = lazy(() => import("../features/auth/ProfilePage"));
export const AdminPage = lazy(() => import("../features/admin/AdminPage"));
