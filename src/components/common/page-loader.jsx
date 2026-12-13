// Shown only when a page is opened directly and its code is still downloading.
// Progress is shown by the global top bar, so this is just the empty background.
export default function PageLoader() {
    return <div className="min-h-screen bg-background" aria-busy="true" />;
}
