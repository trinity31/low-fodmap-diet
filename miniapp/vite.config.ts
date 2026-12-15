import {defineConfig} from 'vite';
import aitDevtools from '@apps-in-toss/devtools/unplugin';

const localApi=process.env.MINIAPP_DEV_API_ORIGIN;
if(localApi){
  const url=new URL(localApi);
  if(url.origin!==localApi||url.protocol!=='http:'||!['127.0.0.1','localhost'].includes(url.hostname))throw new Error('Development API must be an exact loopback origin.');
}
const api=localApi??'https://low-fodmap-diet.vercel.app';
export default defineConfig(({command})=>({
  plugins: command==='serve' ? [aitDevtools.vite()] : [],
  resolve: {dedupe: ['react','react-dom','@emotion/react']},
  server: {
    proxy: {
      '^/api/(foods|menus|food-requests)(\\?.*)?$': {
        target: api,
        changeOrigin: true,
        configure(proxy){
          // Local development only. Production uses the registered Toss origin directly.
          proxy.on('proxyReq',request=>request.setHeader('Origin',api));
        },
      },
    },
  },
  build: {target: 'es2020', sourcemap: false},
}));
