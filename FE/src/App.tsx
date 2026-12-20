import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import Middleware from "./utils/Middleware.js";
import AuthMiddleware from "./utils/AuthMiddleware.js";
import { HomePage } from "./pages/HomePage.js";
import { DetailPage } from "./pages/DetailPage.js";
import { ProfilePage } from "./pages/ProfilePage.js";
import { BudgetPage } from "./features/budget/BudgetPage.js";
import { DompetPage } from "./features/budget/DompetPage.js";
import { AddPage } from "./pages/AddPage.js";
import { ReportPage } from "./pages/RaportPage.js";
import { AppProvider, useApp } from "./hooks/useAppContext.js";
import { LoginPage } from "./pages/LoginPage.js";
import { RegisterPage } from "./pages/RegisterPage.js";
import { Toast } from "./components/ui/Toast.js";
function App() {
  return (
    <AppProvider>
      <div className="flex flex-col h-screen min-h-0 max-w-sm mx-auto bg-bg relative overflow-hidden shadow-2xl" style={{ height: "100dvh" }}>
        <Router>
          <Routes>
            <Route element={<Middleware />}>
              <Route path="/" element={<Navigate to="/home" replace />} />
              <Route path="/Home" element={<HomePage />} />
              <Route path="/transaksi/:id" element={<DetailPage />} />
              <Route path="/report" element={<ReportPage />} />
              <Route path="/add" element={<AddPage />} />
              <Route path="/budget" element={<BudgetPage />} />
              <Route path="/dompet" element={<DompetPage />} />
              <Route path="/profile" element={<ProfilePage />} />
            </Route>
            <Route element={<AuthMiddleware />}>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
            </Route>
          </Routes>

          {/* <Nav /> */}
        </Router>
        {/* <Analytics /> */}
        <Toast />
      </div>
    </AppProvider>
  );
}

export default App;
