import { Component } from 'react';
import { useLocation } from 'react-router-dom';
import StatusPage from './status-page';
import { Sentry } from '../../sentry';
import useTranslation from '../../hooks/useTranslation';

function CrashPage({ error }) {
    const { t } = useTranslation();

    return (
        <StatusPage
            minimal
            icon="warning"
            title={t('statusPages.errorTitle')}
            message={t('statusPages.errorText')}
            actions={
                <>
                    <button type="button" className="btn-primary px-6" onClick={() => window.location.reload()}>
                        {t('statusPages.reload')}
                    </button>
                    {/* Full page load, so the app starts fresh */}
                    <a href="/" className="btn-outline px-6">{t('statusPages.goHome')}</a>
                </>
            }
        >
            {/* Technical details only while developing */}
            {import.meta.env.DEV && error && (
                <details className="mt-6 text-left">
                    <summary className="cursor-pointer text-sm font-semibold text-muted">{t('statusPages.errorDetails')}</summary>
                    <pre className="mt-2 max-h-48 overflow-auto rounded-lg bg-danger-light p-3 text-xs text-danger" dir="ltr">
                        {error.stack || String(error)}
                    </pre>
                </details>
            )}
        </StatusPage>
    );
}

class Boundary extends Component {
    constructor(props) {
        super(props);
        this.state = { error: null };
    }

    static getDerivedStateFromError(error) {
        return { error };
    }

    componentDidCatch(error, info) {
        console.error('Unhandled UI error:', error, info?.componentStack);
        Sentry.captureException(error, { contexts: { react: { componentStack: info?.componentStack } } });
    }

    componentDidUpdate(prevProps) {
        // Navigating to another page clears the error
        if (this.state.error && prevProps.resetKey !== this.props.resetKey) {
            this.setState({ error: null });
        }
    }

    render() {
        if (this.state.error) return <CrashPage error={this.state.error} />;
        return this.props.children;
    }
}

/**
 * Catches render errors anywhere below it and shows a friendly page
 * instead of a blank screen. Resets when the URL changes.
 */
export default function ErrorBoundary({ children }) {
    const { pathname } = useLocation();
    return <Boundary resetKey={pathname}>{children}</Boundary>;
}
