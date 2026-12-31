#!/usr/bin/env bash
# Sobe o site com o servidor da loja nesta máquina e prova tudo, com serviços de mentira. Nada sai para o Mercado Pago, a SuperFrete, o ntfy nem o Resend.
#   ./prova.sh            servidor (porta PORTA_BASE+1, chaves de mentira) e telas (porta PORTA_BASE, loja em teste sem chave). PORTA_BASE vale 8788 e MOCK vale 9911 se não disser outra coisa
#   ./prova.sh servidor   só o servidor
# Precisa de Node 22, Python com playwright, e de: npm i wrangler@4 axe-core@4 numa pasta fora do repositório, dita em FERRAMENTAS.
set -u
AQUI=$(cd "$(dirname "$0")" && pwd); RAIZ=$(cd "$AQUI/../../.." && pwd); FERRAMENTAS=${FERRAMENTAS:-/home/claude/loja-ferramentas}; export FERRAMENTAS NO_PROXY=localhost,127.0.0.1
BASE=${PORTA_BASE:-8788}; COM=$((BASE + 1)); export MOCK=${MOCK:-9911}
PIDS=(); trap 'kill "${PIDS[@]}" 2>/dev/null' EXIT
node "$AQUI/mock.mjs" >/dev/null 2>&1 & PIDS+=($!)
sobe() { local porta=$1; shift; local pasta; pasta=$(mktemp -d); (cd "$RAIZ" && exec "$FERRAMENTAS/node_modules/.bin/wrangler" pages dev --port "$porta" --ip 127.0.0.1 --persist-to "$pasta" --binding CEP_API=http://127.0.0.1:$MOCK "$@" >"/tmp/loja-$porta.log" 2>&1) & PIDS+=($!); for _ in $(seq 60); do curl -s --noproxy '*' -o /dev/null "localhost:$porta/" && return; sleep 1; done; echo "não subiu: /tmp/loja-$porta.log"; exit 1; }
sobe $COM --d1 DB --binding MP_API=http://127.0.0.1:$MOCK --binding MP_ACCESS_TOKEN=token-mp --binding SUPERFRETE_API=http://127.0.0.1:$MOCK --binding SUPERFRETE_TOKEN=token-frete --binding PAINEL_SENHA=senha-de-teste-123 --binding MP_WEBHOOK_SECRET=segredo-do-aviso \
  --binding NTFY_API=http://127.0.0.1:$MOCK/ntfy --binding AVISO_CANAL=canal-de-prova-da-lilla-1234 --binding RESEND_API=http://127.0.0.1:$MOCK/resend --binding RESEND_API_KEY=token-email --binding "EMAIL_DE=Lilla em 3D <pedidos@prova.test>" --binding EMAIL_DONOS=donos@prova.test \
  --binding "REMETENTE_NOME=Remetente de Prova" --binding REMETENTE_DOC=52998224725 --binding 'REMETENTE_ENDERECO={"rua":"Rua de Prova","numero":"1","bairro":"Centro","cidade":"Sinop","uf":"MT","cep":"78550-000","telefone":"66999990000"}'
python3 "$AQUI/servidor.py" http://localhost:$COM || exit 1
for t in "$AQUI"/prova_*.py; do [ -e "$t" ] && { echo "== $(basename "$t")"; python3 "$t" http://localhost:$COM || RUIM=1; }; done; [ "${RUIM:-0}" = 1 ] && exit 1
[ "${1:-}" = servidor ] && exit 0
sobe $BASE
python3 "$AQUI/caminho.py" http://localhost:$BASE && python3 "$AQUI/acesso.py" http://localhost:$BASE
