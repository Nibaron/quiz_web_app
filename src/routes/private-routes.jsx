import { Outlet, Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

// Signed-in users only. Guests go to login, which brings them back here afterwards.
const PrivateRoutes = () => {
    const { auth } = useAuth();
    const location = useLocation();
    const role = auth?.user?.role;

    if (role === 'user' || role === 'admin') return <Outlet />;
    return <Navigate to="/login" replace state={{ from: location }} />;
}

export default PrivateRoutes;
