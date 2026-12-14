module.exports = {
  apps: [
    {
      name: 'nuxito-haki-bot',
      script: 'src/index.js',
      restart_delay: 5000,
      env: {
        NODE_ENV: 'production',
      },
    },
  ],
};
