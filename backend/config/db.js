const dns = require('dns');
const net = require('net');
const mongoose = require('mongoose');

const configureMongoDns = () => {
  const configuredServers = process.env.MONGODB_DNS_SERVERS;

  if (!configuredServers) {
    return;
  }

  const servers = configuredServers
    .split(',')
    .map((server) => server.trim())
    .filter(Boolean);

  if (servers.length === 0) {
    return;
  }

  const invalidServer = servers.find((server) => net.isIP(server) === 0);

  if (invalidServer) {
    throw new Error(
      `Invalid DNS server "${invalidServer}" in MONGODB_DNS_SERVERS`
    );
  }

  dns.setServers(servers);
  console.log(`MongoDB DNS servers configured: ${servers.join(', ')}`);
};

const connectDB = async () => {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error('MONGODB_URI is not defined in the environment variables');
  }

  configureMongoDns();

  mongoose.set('strictQuery', true);

  const connection = await mongoose.connect(uri);

  console.log(
    `MongoDB connected: ${connection.connection.host}/${connection.connection.name}`
  );

  return connection;
};

module.exports = connectDB;
