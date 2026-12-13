import { Alert, Modal } from 'antd';
import useTranslation from '../../hooks/useTranslation';

/**
 * Confirm dialog on top of Ant Design's Modal.
 * Closes on Escape / backdrop click unless busy.
 * tone="danger" shows a red confirm button and focuses Cancel first,
 * so pressing Enter does not delete by accident.
 */
export default function ConfirmDialog({
    open,
    title,
    children,
    confirmLabel,
    cancelLabel,
    onConfirm,
    onCancel,
    busy = false,
    error,
    tone = 'primary',
}) {
    const { t } = useTranslation();
    const danger = tone === 'danger';

    return (
        <Modal
            open={open}
            title={title}
            centered
            destroyOnHidden
            onOk={onConfirm}
            onCancel={() => { if (!busy) onCancel?.(); }}
            okText={confirmLabel ?? t('common.confirm')}
            cancelText={cancelLabel ?? t('common.cancel')}
            confirmLoading={busy}
            okButtonProps={{ danger, autoFocus: !danger }}
            cancelButtonProps={{ disabled: busy, autoFocus: danger }}
            closable={!busy}
            keyboard={!busy}
            mask={{ closable: !busy, blur: true }}
        >
            <div className="text-muted">{children}</div>
            {error && <Alert className="mt-4" type="error" showIcon title={error} />}
        </Modal>
    );
}
