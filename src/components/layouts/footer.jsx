import useTranslation from '../../hooks/useTranslation';

export default function Footer() {
    const { t } = useTranslation();
    return (
        <footer className="mt-10 mb-4 text-center text-sm text-muted">
            {t('footer.copyright', { year: new Date().getFullYear() })}
        </footer>
    )
}
