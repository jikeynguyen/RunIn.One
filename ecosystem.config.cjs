module.exports = {
  apps: [
    {
      name: 'runin-one-web',
      script: './server.mjs',
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      max_memory_restart: '256M',
      env: {
        NODE_ENV: 'production',
        HOST: '127.0.0.1',
        PORT: 4173,
      },
    },
  ],
};
