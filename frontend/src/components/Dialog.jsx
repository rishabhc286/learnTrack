import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';

/** Native dialog: focus trapping, Escape and the backdrop come from the browser. */
export default function Dialog({ title, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el.open) el.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <header>
        <h2>{title}</h2>
        <button type="button" className="icon" onClick={onClose} aria-label="Close">
          <X size={20} />
        </button>
      </header>
      {children}
    </dialog>
  );
}

const ConfirmContext = createContext(null);
/** const confirm = useConfirm(); if (await confirm('Delete this?', 'Why it matters')) ... */
export const useConfirm = () => useContext(ConfirmContext);

export function ConfirmProvider({ children }) {
  const [ask, setAsk] = useState(null);
  const confirm = (title, detail, action = 'Delete') => new Promise((resolve) => setAsk({ title, detail, action, resolve }));
  const answer = (yes) => {
    ask.resolve(yes);
    setAsk(null);
  };
  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {ask && (
        <Dialog title={ask.title} onClose={() => answer(false)}>
          <p>{ask.detail}</p>
          <footer>
            <button className="btn quiet" onClick={() => answer(false)}>Keep it</button>
            <button className="btn danger" onClick={() => answer(true)}>{ask.action}</button>
          </footer>
        </Dialog>
      )}
    </ConfirmContext.Provider>
  );
}
