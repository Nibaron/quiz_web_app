import { Segmented } from 'antd';
import useTranslation from '../../hooks/useTranslation';

/**
 * EN / Bangla switch (Ant Design Segmented). Each option shows its own native short name.
 */
export default function LanguageToggle({ className = '' }) {
    const { lang, setLang, languages, t } = useTranslation();

    return (
        <Segmented
            size="small"
            className={className}
            aria-label={t('common.language')}
            value={lang}
            onChange={setLang}
            options={languages.map(language => ({
                value: language.code,
                label: <span lang={language.code} title={language.nativeName} className="px-0.5 font-bold">{language.shortName}</span>,
            }))}
        />
    );
}
