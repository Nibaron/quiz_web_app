import { Outlet, Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

// Admins only. Guests go to login first; signed-in non-admins see "unauthorized".
const AdminRoutes = () => {
    const { auth } = useAuth();
    const location = useLocation();
    const role = auth?.user?.role;

    if (role === 'admin') return <Outlet />;
    if (!role) return <Navigate to="/login" replace state={{ from: location }} />;
    return <Navigate to="/unauthorized" replace />;
}

export default AdminRoutes;
