import { createContext } from "react";

const AuthContext = createContext();
const QuizIdContext = createContext();
const ServerStatusContext = createContext(null);

export { AuthContext, QuizIdContext, ServerStatusContext };
