import { useState } from 'react';
import { AlertTriangle, AlertCircle } from 'lucide-react';
import Modal from './Modal.jsx';

/** Silme gibi geri alınamaz işlemler için onay penceresi. */
export default function ConfirmDialog({ title = 'Silme Onayı', message, confirmLabel = 'Evet, Sil', onConfirm, onClose }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const confirm = async () => {
    setBusy(true);
    setError('');
    try {
      await onConfirm();
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  };

  const footer = (
    <>
      <button className="btn btn-light" onClick={onClose} disabled={busy}>Vazgeç</button>
      <button className="btn btn-danger" onClick={confirm} disabled={busy}>{busy ? 'İşleniyor...' : confirmLabel}</button>
    </>
  );

  return (
    <Modal title={title} onClose={onClose} width={460} footer={footer}>
      <div className="confirm-body">
        <div className="confirm-icon"><AlertTriangle size={26} /></div>
        <p>{message}</p>
      </div>
      {error && <div className="alert alert-error"><AlertCircle size={18} /> {error}</div>}
    </Modal>
  );
}
