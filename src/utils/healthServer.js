import http from 'node:http';

/**
 * Start a lightweight HTTP health-check server so cloud platforms (Render, Koyeb, Railway, Fly.io)
 * can verify the bot is alive and keep it running.
 * @param {import('discord.js').Client} client
 * @param {number} port
 */
export function startHealthServer(client, port = Number(process.env.PORT) || 3000) {
  const server = http.createServer((req, res) => {
    if (req.url === '/' || req.url === '/health') {
      const payload = JSON.stringify({
        status: 'ok',
        botReady: client.isReady(),
        botTag: client.user?.tag || null,
        uptimeSeconds: Math.floor(process.uptime()),
      });
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(payload);
      return;
    }

    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not Found');
  });

  server.listen(port, '0.0.0.0', () => {
    console.log(`[Health] HTTP server listening on port ${port}`);
  });

  return server;
}
