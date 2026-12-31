/* Porta de entrada da calculadora de frete no Cloudflare Pages. O código fica em fonte/frete/. */
import { responder } from '../../fonte/frete/servidor.js';

export const onRequest = ({ request, env }) => responder(request, env);
