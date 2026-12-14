import { useState } from "react";
import Modal from "./Modal.jsx";
import Icon from "./Icon.jsx";

export default function ConfirmDialog({
  title,
  message,
  confirmLabel = "Delete",
  onConfirm,
  onCancel,
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleConfirm() {
    try {
      setBusy(true);
      setError("");
      await onConfirm();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <Modal
      title={title}
      onClose={busy ? () => {} : onCancel}
      size="sm"
      footer={
        <>
          <button type="button" className="btn btn--secondary" onClick={onCancel} disabled={busy}>
            Cancel
          </button>
          <button type="button" className="btn btn--danger" onClick={handleConfirm} disabled={busy}>
            {busy ? <span className="spinner" /> : null}
            {busy ? "Deleting..." : confirmLabel}
          </button>
        </>
      }
    >
      <div className="confirm">
        <span className="confirm__icon">
          <Icon name="alert" size={22} />
        </span>
        <div>
          <p className="confirm__message">{message}</p>
          {error && (
            <p className="field__error" role="alert">
              {error}
            </p>
          )}
        </div>
      </div>
    </Modal>
  );
}
