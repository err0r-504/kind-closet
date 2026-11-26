import { createBrowserRouter } from "react-router";
import { RootLayout } from "@/app/RootLayout";
import { AdminPage } from "@/pages/AdminPage";
import { ArticlePage } from "@/pages/ArticlePage";
import { ArticlesPage } from "@/pages/ArticlesPage";
import { CatalogPage } from "@/pages/CatalogPage";
import { ChatPage } from "@/pages/ChatPage";
import { EcoTrackerPage } from "@/pages/EcoTrackerPage";
import { ForgotPasswordPage } from "@/pages/ForgotPasswordPage";
import { HomePage } from "@/pages/HomePage";
import { ListingFormPage } from "@/pages/ListingFormPage";
import { ListingPage } from "@/pages/ListingPage";
import { LoginPage } from "@/pages/LoginPage";
import { MapPage } from "@/pages/MapPage";
import { ModeratorDashboardPage } from "@/pages/ModeratorDashboardPage";
import { MyListingsPage } from "@/pages/MyListingsPage";
import { PointEditPage } from "@/pages/PointEditPage";
import { PointPage } from "@/pages/PointPage";
import { PointPanelPage } from "@/pages/PointPanelPage";
import { ProfilePage } from "@/pages/ProfilePage";
import { RegisterPage } from "@/pages/RegisterPage";
import { TransferHistoryPage } from "@/pages/TransferHistoryPage";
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

      { path: "give", element: <ListingFormPage /> },
      { path: "give/:id/edit", element: <ListingFormPage /> },

      { path: "map", element: <MapPage /> },
      { path: "points/:id", element: <PointPage /> },

      { path: "articles", element: <ArticlesPage /> },
      { path: "articles/:id", element: <ArticlePage /> },

      { path: "login", element: <LoginPage /> },
      { path: "register", element: <RegisterPage /> },
      { path: "verify-email", element: <VerifyEmailPage /> },
      { path: "forgot-password", element: <ForgotPasswordPage /> },

      { path: "profile", element: <ProfilePage /> },
      { path: "profile/listings", element: <MyListingsPage /> },
      { path: "profile/transfers", element: <TransferHistoryPage /> },
      { path: "profile/eco", element: <EcoTrackerPage /> },

      { path: "transfers/:id", element: <TransferPage /> },

      { path: "messages", element: <ChatPage /> },

      { path: "moderation", element: <ModeratorDashboardPage /> },

      { path: "point", element: <PointPanelPage /> },
      { path: "point/edit", element: <PointEditPage /> },

      { path: "admin", element: <AdminPage /> },
    ],
  },
]);
