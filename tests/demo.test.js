import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { EXEMPLOS, limitarEnvios } from '../server/demo.js';
import { configuracaoBanco } from '../scripts/lib/db.js';

test('arquivos de exemplo existem e são todos fictícios', () => {
  for (const [nome, e] of Object.entries(EXEMPLOS)) {
    assert.ok(existsSync(e.caminho), nome);
    assert.ok(!e.caminho.includes('/docs/'), `${nome} não pode vir da pasta privada docs/`);
  }
});

test('limite de envios bloqueia depois do máximo', () => {
  const mw = limitarEnvios({ max: 2, janelaMs: 60000 });
  const res = { status(c) { this.codigo = c; return this; }, json() { return this; } };
  let passou = 0;
  for (let i = 0; i < 3; i++) mw({ ip: '1.2.3.4' }, res, () => passou++);
  assert.equal(passou, 2);
  assert.equal(res.codigo, 429);
});

test('DATABASE_URL tem prioridade e exige SSL', () => {
  const antes = process.env.DATABASE_URL;
  process.env.DATABASE_URL = 'postgresql://u:p@exemplo.neon.tech/db?sslmode=require';
  const c = configuracaoBanco();
  assert.ok(!c.connectionString.includes("sslmode")); // SSL vem do objeto abaixo
  assert.equal(c.ssl.rejectUnauthorized, true);
  if (antes === undefined) delete process.env.DATABASE_URL; else process.env.DATABASE_URL = antes;
});
