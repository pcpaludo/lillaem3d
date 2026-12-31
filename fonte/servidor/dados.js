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
  },
  "vaso-sob-medida": {
   "slug": "vaso-sob-medida",
   "nome": "Vaso montado no site",
   "medida": "vaso",
   "preco": null,
   "pronta": false,
   "limites": [
    [
     3,
     9
    ],
    [
     0,
     180
    ],
    [
     0,
     100
    ],
    [
     0,
     100
    ],
    [
     10,
     25
    ]
   ],
   "conta": {
    "g": [
     0.1577,
     0.2881
    ],
    "h": [
     0.0016,
     0.003,
     0.0072,
     0.55
    ],
    "r": [
     12.5,
     0.242,
     2.662
    ]
   },
   "cores": {
    "branco": {
     "nome": "branco",
     "hex": "#FBF9F5",
     "na": "branca"
    },
    "cinza": {
     "nome": "cinza",
     "hex": "#8C8E92",
     "na": "cinza"
    },
    "preto": {
     "nome": "preto",
     "hex": "#1F1B1D",
     "na": "preta"
    },
    "pele": {
     "nome": "pele",
     "hex": "#EBCDB4",
     "na": "pele"
    },
    "madeira": {
     "nome": "madeira",
     "hex": "#B98A5C",
     "na": "madeira"
    },
    "marrom": {
     "nome": "marrom",
     "hex": "#6A4632",
     "na": "marrom"
    },
    "amarelo": {
     "nome": "amarelo",
     "hex": "#F2C21B",
     "na": "amarela"
    },
    "laranja": {
     "nome": "laranja",
     "hex": "#EC7A2B",
     "na": "laranja"
    },
    "vermelho": {
     "nome": "vermelho",
     "hex": "#C62A2F",
     "na": "vermelha"
    },
    "rosa": {
     "nome": "rosa",
     "hex": "#F0C3CB",
     "na": "rosa"
    },
    "lilas": {
     "nome": "lilás",
     "hex": "#B9A2D0",
     "na": "lilás"
    },
    "roxo": {
     "nome": "roxo",
     "hex": "#5B3A8C",
     "na": "roxa"
    },
    "azul": {
     "nome": "azul",
     "hex": "#2C5AA0",
     "na": "azul"
    },
    "azul-claro": {
     "nome": "azul-claro",
     "hex": "#8CC4E8",
     "na": "azul-claro"
    },
    "verde": {
     "nome": "verde",
     "hex": "#3E7D4C",
     "na": "verde"
    }
   },
   "padrao": "5-90-50-55-20-lilas"
  },
  "chaveiro-com-nome": {
   "slug": "chaveiro-com-nome",
   "nome": "Chaveiro com nome",
   "medida": "chaveiro",
   "preco": null,
   "pronta": false,
   "maximo": 16,
   "tabela": [
    [
     10,
     6000
    ],
    [
     25,
     12000
    ],
    [
     50,
     22500
    ],
    [
     100,
     42500
    ]
   ],
   "teto": 100,
   "cores": {
    "branco": {
     "nome": "branco",
     "hex": "#FBF9F5",
     "na": "branca"
    },
    "cinza": {
     "nome": "cinza",
     "hex": "#8C8E92",
     "na": "cinza"
    },
    "preto": {
     "nome": "preto",
     "hex": "#1F1B1D",
     "na": "preta"
    },
    "pele": {
     "nome": "pele",
     "hex": "#EBCDB4",
     "na": "pele"
    },
    "madeira": {
     "nome": "madeira",
     "hex": "#B98A5C",
     "na": "madeira"
    },
    "marrom": {
     "nome": "marrom",
     "hex": "#6A4632",
     "na": "marrom"
    },
    "amarelo": {
     "nome": "amarelo",
     "hex": "#F2C21B",
     "na": "amarela"
    },
    "laranja": {
     "nome": "laranja",
     "hex": "#EC7A2B",
     "na": "laranja"
    },
    "vermelho": {
     "nome": "vermelho",
     "hex": "#C62A2F",
     "na": "vermelha"
    },
    "rosa": {
     "nome": "rosa",
     "hex": "#F0C3CB",
     "na": "rosa"
    },
    "lilas": {
     "nome": "lilás",
     "hex": "#B9A2D0",
     "na": "lilás"
    },
    "roxo": {
     "nome": "roxo",
     "hex": "#5B3A8C",
     "na": "roxa"
    },
    "azul": {
     "nome": "azul",
     "hex": "#2C5AA0",
     "na": "azul"
    },
    "azul-claro": {
     "nome": "azul-claro",
     "hex": "#8CC4E8",
     "na": "azul-claro"
    },
    "verde": {
     "nome": "verde",
     "hex": "#3E7D4C",
     "na": "verde"
    }
   },
   "caixa": 0,
   "volume": 15,
   "gramas": 7
  }
 }
};
