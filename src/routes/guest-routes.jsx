import { Outlet, Navigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

// Login and register are only for guests; signed-in users go home (admins to the dashboard).
const GuestRoutes = () => {
    const { auth } = useAuth();
    const role = auth?.user?.role;

    if (!role) return <Outlet />;
    return <Navigate to={role === 'admin' ? '/admin/dashboard' : '/'} replace />;
}

export default GuestRoutes;
