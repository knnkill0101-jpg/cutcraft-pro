import './styles/app.css';
import { EditorApp } from './ui/EditorApp';

const root = document.getElementById('app');
if (root) {
  new EditorApp(root);
}

if (
  'serviceWorker' in navigator &&
  (window.location.protocol === 'https:' || window.location.hostname === 'localhost')
) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
