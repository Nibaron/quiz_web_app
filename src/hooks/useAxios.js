import { api } from "../API";

/**
 * The shared API client. Tokens, refreshing and retries are handled once in
 * API/index.js, so every component gets the same instance and nothing has to
 * be registered per component.
 */
const useAxios = () => ({ api });

export default useAxios;
