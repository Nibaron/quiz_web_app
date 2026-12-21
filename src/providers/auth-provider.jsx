import { useSyncExternalStore } from "react";
import { AuthContext } from "../context";
import { getSession, setSession, subscribeSession } from "../API/auth-session";

const AuthProvider = ({ children }) => {
    // The session lives in API/auth-session.js (saved in localStorage), where the
    // API client reads and refreshes the tokens; this only shows it to components
    const auth = useSyncExternalStore(subscribeSession, getSession);

    return (
        <AuthContext.Provider value={{ auth, setAuth: setSession }}>
            {children}
        </AuthContext.Provider>
    );
};

export default AuthProvider;
