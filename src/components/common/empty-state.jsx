import { UiIcon } from '../../assets/icons';

// `icon`: a UiIcon name ("warning", "search"...) or any React node
export default function EmptyState({ icon = 'inbox', title, message, action }) {
    return (
        <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-primary-100 py-16 px-4 text-center">
            <div className="mb-3 text-4xl text-primary-300" aria-hidden="true">
                {typeof icon === 'string' ? <UiIcon name={icon} /> : icon}
            </div>
            <h4 className="text-lg font-semibold text-primary">{title}</h4>
            {message && <p className="mt-1 max-w-sm text-sm text-muted">{message}</p>}
            {action}
        </div>
    );
}
