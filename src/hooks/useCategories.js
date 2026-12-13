import { useCallback, useEffect, useState } from 'react';
import useAxios from './useAxios';
import { UNCATEGORIZED_ID } from '../utils/category-theme';

/**
 * Loads the real categories (without the "Others" pseudo category).
 */
export default function useCategories() {
    const { api } = useAxios();
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [reloadKey, setReloadKey] = useState(0);

    useEffect(() => {
        const fetchCategories = async () => {
            try {
                setLoading(true);
                setError(null);
                const response = await api.get(`${import.meta.env.VITE_SERVER_BASE_URL}/categories`);
                const list = response?.data?.data ?? [];
                setCategories(list.filter(category => category.id !== UNCATEGORIZED_ID));
            } catch (err) {
                setError(err);
            } finally {
                setLoading(false);
            }
        };
        fetchCategories();
    }, [api, reloadKey]);

    const reload = useCallback(() => setReloadKey(k => k + 1), []);

    return { categories, loading, error, reload };
}
