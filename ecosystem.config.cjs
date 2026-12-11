module.exports = {
  apps: [
    {
      name: 'ashram-backend',
      script: 'server/index.js',
      instances: 1,
      exec_mode: 'fork',
      watch: false, // Critical: disable watcher to prevent infinite restart loops on DB & uploads
      max_memory_restart: '350M',
      node_args: '--max-old-space-size=350',
      env: {
        NODE_ENV: 'production',
        PORT: 4000
      },
      error_file: 'logs/pm2-error.log',
      out_file: 'logs/pm2-out.log',
      time: true,
      restart_delay: 2000,
      max_restarts: 10,
      min_uptime: '10s'
    }
  ]
};
