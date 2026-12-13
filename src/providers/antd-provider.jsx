import { StyleProvider } from '@ant-design/cssinjs';
import { App as AntApp, ConfigProvider } from 'antd';
import enUS from 'antd/locale/en_US';
import bnBD from 'antd/locale/bn_BD';
import useTranslation from '../hooks/useTranslation';

const ANTD_LOCALES = { en: enUS, bn: bnBD };

// Ant Design tokens matching the app's Tailwind theme (tailwind.config.js)
const THEME = {
    token: {
        colorPrimary: '#7C3AED',
        colorSuccess: '#16A34A',
        colorError: '#DC2626',
        colorWarning: '#D97706',
        colorTextBase: '#1F1A2E',
        colorLink: '#7C3AED',
        borderRadius: 8,
        fontFamily: '"Jaldi", "Hind Siliguri", sans-serif',
        fontSize: 15,
    },
    components: {
        Modal: { titleFontSize: 20 },
        Segmented: { itemSelectedBg: '#28194b', itemSelectedColor: '#ffffff' },
    },
};

/**
 * Ant Design setup: theme, current UI language, and <App> so components can use
 * message / modal / notification through App.useApp().
 * `layer` puts antd's CSS in the "antd" cascade layer declared in index.css.
 */
export default function AntdProvider({ children }) {
    const { lang } = useTranslation();

    return (
        <StyleProvider layer>
            <ConfigProvider theme={THEME} locale={ANTD_LOCALES[lang] ?? enUS}>
                <AntApp>{children}</AntApp>
            </ConfigProvider>
        </StyleProvider>
    );
}
