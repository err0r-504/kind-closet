import { Navigate, createBrowserRouter } from "react-router";
import { RootLayout } from "@/app/RootLayout";
import { AdminPage } from "@/pages/AdminPage";
import { ArticlePage } from "@/pages/ArticlePage";
import { ArticlesPage } from "@/pages/ArticlesPage";
import { CatalogPage } from "@/pages/CatalogPage";
import { ChatPage } from "@/pages/ChatPage";
import { ForgotPasswordPage } from "@/pages/ForgotPasswordPage";
import { HomePage } from "@/pages/HomePage";
import { ListingFormPage } from "@/pages/ListingFormPage";
import { ListingPage } from "@/pages/ListingPage";
import { LoginPage } from "@/pages/LoginPage";
import { MapPage } from "@/pages/MapPage";
import { ModeratorDashboardPage } from "@/pages/ModeratorDashboardPage";
import { PointEditPage } from "@/pages/PointEditPage";
import { PointPage } from "@/pages/PointPage";
import { PointPanelPage } from "@/pages/PointPanelPage";
import { ProfilePage } from "@/pages/ProfilePage";
import { PublicUserPage } from "@/pages/PublicUserPage";
import { RegisterPage } from "@/pages/RegisterPage";
import { TransferPage } from "@/pages/TransferPage";
import { VerifyEmailPage } from "@/pages/VerifyEmailPage";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <RootLayout />,
    children: [
      { index: true, element: <HomePage /> },

      { path: "catalog", element: <CatalogPage /> },
      { path: "catalog/:id", element: <ListingPage /> },

      { path: "listings/new", element: <ListingFormPage /> },
      { path: "listings/:id", element: <ListingPage /> },
      { path: "listings/:id/edit", element: <ListingFormPage /> },

      { path: "give", element: <ListingFormPage /> },
      { path: "give/:id/edit", element: <ListingFormPage /> },

      { path: "create-listing", element: <ListingFormPage /> },

      { path: "map", element: <MapPage /> },
      { path: "points/:id", element: <PointPage /> },

      { path: "articles", element: <ArticlesPage /> },
      { path: "articles/:id", element: <ArticlePage /> },

      { path: "login", element: <LoginPage /> },
      { path: "register", element: <RegisterPage /> },
      { path: "verify-email", element: <VerifyEmailPage /> },
      { path: "forgot-password", element: <ForgotPasswordPage /> },

      { path: "profile", element: <ProfilePage /> },
      {
        path: "profile/listings",
        element: <Navigate to="/profile?tab=listings" replace />,
      },
      {
        path: "profile/transfers",
        element: <Navigate to="/profile?tab=transfers" replace />,
      },
      {
        path: "profile/eco",
        element: <Navigate to="/profile?tab=eco" replace />,
      },
      {
        path: "profile/favorites",
        element: <Navigate to="/profile?tab=favorites" replace />,
      },

      { path: "users/:id", element: <PublicUserPage /> },

      { path: "transfers/:id", element: <TransferPage /> },

      { path: "messages", element: <ChatPage /> },

      { path: "moderation", element: <ModeratorDashboardPage /> },

      { path: "point", element: <PointPanelPage /> },
      { path: "point/edit", element: <PointEditPage /> },

      { path: "admin", element: <AdminPage /> },
    ],
  },
]);
