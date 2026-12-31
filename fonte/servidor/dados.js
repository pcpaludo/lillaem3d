/* Feito por fonte/build.py a partir de fonte/dados/loja.json e pecas.json. Não edite aqui. */
export const LOJA = {
 "nome": "Lilla em 3D",
 "site": "https://lillaem3d.com.br",
 "dominio": "lillaem3d.com.br",
 "modo": "teste",
 "cidade": "Sinop",
 "uf": "MT",
 "cep": "78550000",
 "whatsapp": "5566992096109",
 "vendedor": false,
 "maximo": 9,
 "prazo": {
  "pronta": 1,
  "encomenda": 3
 },
 "sinop": {
  "retirar": 0,
  "entregar": 0
 },
 "caixas": [
  [
   17,
   12,
   4,
   40
  ],
  [
   20,
   15,
   10,
   90
  ],
  [
   20,
   15,
   15,
   110
  ],
  [
   30,
   20,
   20,
   200
  ],
  [
   40,
   30,
   30,
   350
  ]
 ],
 "produtos": {
  "mini-jesus-com-ovelhinha": {
   "slug": "mini-jesus-com-ovelhinha",
   "nome": "Mini Jesus com ovelhinha",
   "preco": null,
   "pronta": true,
   "caixa": 0,
   "volume": 130,
   "gramas": 9,
   "opcoes": {
    "lista": [
     {
      "id": "1",
      "nome": "1 peça",
      "preco": 1500,
      "pecas": 1
     },
     {
      "id": "3",
      "nome": "Kit com 3",
      "preco": 3490,
      "pecas": 3
     },
     {
      "id": "5",
      "nome": "Kit com 5",
      "preco": 4990,
      "pecas": 5
     }
    ]
   }
  },
  "cruz-florida-com-nome": {
   "slug": "cruz-florida-com-nome",
   "nome": "Cruz florida com nome",
   "preco": 3000,
   "pronta": false,
   "caixa": 1,
   "volume": 1500,
   "gramas": 56,
   "campo": {
    "maximo": 12,
    "liso": "Quero sem nome"
   }
  },
  "suporte-de-controle-onda": {
   "slug": "suporte-de-controle-onda",
   "nome": "Suporte de controle Onda com nome",
   "preco": 3500,
   "pronta": false,
   "caixa": 2,
   "volume": 4000,
   "gramas": 97,
   "campo": {
    "maximo": 13,
    "liso": "Quero sem nome"
   }
  },
  "porta-controle-de-parede": {
   "slug": "porta-controle-de-parede",
   "nome": "Porta-controle de parede, 3 lugares",
   "preco": 3000,
   "pronta": false,
   "caixa": 1,
   "volume": 1700,
   "gramas": 66,
   "selos": {
    "lugares": 3,
    "lista": {
     "tv": "TV",
     "ar": "Ar",
     "som": "Som",
     "luz": "Luz"
    }
   }
  },
  "estojo-com-nome": {
   "slug": "estojo-com-nome",
   "nome": "Estojo com o seu nome",
   "preco": 3000,
   "pronta": false,
   "caixa": 1,
   "volume": 900,
   "gramas": 70,
   "campo": {
    "maximo": 13,
    "liso": "Quero sem nome"
   }
  }
 }
};
