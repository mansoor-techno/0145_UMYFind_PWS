import { createContext, useCallback, useContext, useRef, useState } from 'react';

const ToastContext = createContext(() => {});
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }) {
  const [text, setText] = useState('');
  const timer = useRef(0);
  const show = useCallback((message) => {
    clearTimeout(timer.current);
    setText(message);
    timer.current = setTimeout(() => setText(''), 5000);
  }, []);
  return (
    <ToastContext.Provider value={show}>
      {children}
      <div className="toast-area" role="status">{text && <p className="toast">{text}</p>}</div>
    </ToastContext.Provider>
  );
}
