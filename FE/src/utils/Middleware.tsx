import { Outlet } from "react-router-dom";
import { BottomNav } from "../components/layout/BottomNav";
import { isTokenExpired } from ".";

export default function Middleware() {
  const token = localStorage.getItem("token");

  if (isTokenExpired(token)) {
    localStorage.removeItem("token");
    window.location.href = "/login";
    return null;
  }
  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
      <main className="flex min-h-0 flex-1 flex-col overflow-hidden pb-[calc(4.5rem+env(safe-area-inset-bottom))]">
        <Outlet />
      </main>
      <BottomNav />
    </div>
  );
}
