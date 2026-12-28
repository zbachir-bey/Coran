import { mount } from 'svelte';
import './styles/tokens.css';
import './app.css';
import App from './App.svelte';
import { rafraichirAbonnement } from './lib/notifications';

mount(App, { target: document.getElementById('app')! });

// Écran d'ouverture (Bismillah, défini dans index.html) : visible environ 1 seconde depuis le chargement, puis fondu. Un toucher le ferme tout de suite.
{
  const ecran = document.getElementById('ouverture');
  if (ecran) {
    const fermer = () => { ecran.classList.add('fini'); setTimeout(() => ecran.remove(), 500); };
    ecran.addEventListener('pointerdown', fermer, { once: true });
    setTimeout(fermer, Math.max(0, 1000 - performance.now()));
  }
}

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  navigator.serviceWorker.register('./sw.js').then(() => rafraichirAbonnement()).catch(() => {});
}
