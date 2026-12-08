const mongoose = require('mongoose');

const conectarDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log(` MongoDB conectado: ${conn.connection.host} | BD: ${conn.connection.name}`);
  } catch (error) {
    console.error(` Error de conexion a MongoDB: ${error.message}`);
    process.exit(1);
  }
};

module.exports = conectarDB;