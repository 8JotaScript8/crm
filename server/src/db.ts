import pg from "pg";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL não definida. Preencha o arquivo server/.env.");
}

// Pool: um conjunto de conexões abertas que são reaproveitadas entre requisições.
export const pool = new pg.Pool({ connectionString });
