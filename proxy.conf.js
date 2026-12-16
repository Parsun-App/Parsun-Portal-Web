const backendUrl = process.env.BACKEND_URL || 'http://localhost:8080';
const websocketUrl = backendUrl.replace(/^http/, 'ws');

const PROXY_CONFIG = {
  '/api': {
    target: backendUrl,
    secure: false,
    changeOrigin: true,
    configure: (proxy, _options) => {
      proxy.on('proxyReq', (proxyReq, req, _res) => {
        const contentType = req.headers['content-type'];
        if (contentType && contentType.includes('multipart/form-data')) {
          const cleanContentType = contentType.replace(/;?\s*charset=[^;]*/gi, '');
          proxyReq.setHeader('Content-Type', cleanContentType);
        }
      });
    },
  },
  '/ws': {
    target: websocketUrl,
    ws: true,
    secure: false,
    changeOrigin: true,
  },
};

module.exports = PROXY_CONFIG;
