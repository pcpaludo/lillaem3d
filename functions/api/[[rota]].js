/* Porta de entrada do servidor da loja no Cloudflare Pages. O código fica em fonte/servidor/. */
import { atender } from '../../fonte/servidor/app.js';

export const onRequest = ({ request, env }) => atender(request, env);
