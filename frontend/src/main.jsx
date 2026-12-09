/**
 * ============================================================================
 * FILE: src/main.jsx
 * PURPOSE:
 *   Browser entry point for the Memoria React application. Locates the `#root`
 *   DOM container defined in `index.html` and mounts the top-level `<App />`
 *   component using React 18's `createRoot` API.
 *
 * REACT CONCEPTS APPLIED:
 *   - React 18 Concurrent Root (`createRoot`): Initializes the React component
 *     tree and attaches it to the browser DOM.
 * ============================================================================
 */

import { createRoot } from 'react-dom/client';
import App from './App';

createRoot(document.getElementById('root')).render(<App />);
