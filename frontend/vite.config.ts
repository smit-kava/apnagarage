import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
export default defineConfig({
 plugins:[react(),VitePWA({
  registerType:'autoUpdate',
  includeAssets:['favicon.svg'],
  manifest:{name:'Apna Garage',short_name:'Apna Garage',description:'Garage service management',theme_color:'#173B63',background_color:'#F4F6F8',display:'standalone',start_url:'/',icons:[{src:'/pwa-192.png',sizes:'192x192',type:'image/png'},{src:'/pwa-512.png',sizes:'512x512',type:'image/png'}]},
  workbox:{globPatterns:['**/*.{js,css,html,svg,png,woff2}'],runtimeCaching:[]}
 })],
 server:{port:5173}
});
