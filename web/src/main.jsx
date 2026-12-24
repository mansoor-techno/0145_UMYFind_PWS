import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/plus-jakarta-sans';
import './styles.css';
import { Empty } from './components/ui';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <div className="page"><Empty title="UMYFind">The website is being built.</Empty></div>
  </StrictMode>,
);
