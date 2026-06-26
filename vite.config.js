import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [
    {
      name: 'reload-vehicle-config',
      configureServer(server) {
        const configPath = 'public/config/vehicles.json';
        server.watcher.add(configPath);
        server.watcher.on('change', (file) => {
          if (file.endsWith(configPath)) {
            server.ws.send({ type: 'full-reload' });
          }
        });
      },
    },
  ],
});
