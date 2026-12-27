import { mount } from 'svelte';
import './styles/tokens.css';
import './app.css';
import App from './App.svelte';
import { rafraichirAbonnement } from './lib/notifications';

mount(App, { target: document.getElementById('app')! });

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  navigator.serviceWorker.register('./sw.js').then(() => rafraichirAbonnement()).catch(() => {});
}
