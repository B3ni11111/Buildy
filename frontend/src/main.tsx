import { createRoot } from 'react-dom/client';
import './legacy/early.js';   // theme, time of day and colour helpers: must run before the first paint
import './styles/prototype.css';
import './styles/web.css';
import App from './App';

createRoot(document.getElementById('root')!).render(<App />);
