import type { MountDefinition } from '../core/types';

export const DRAGODINDES: MountDefinition[] = [
  {
    "id": "dd:001",
    "species": "dragodinde",
    "gen": 1,
    "genCode": 0,
    "num": "01",
    "name": "Amande",
    "isPure": true,
    "stats": [
      {
        "value": "400",
        "label": "Vitalité"
      },
      {
        "value": "1700",
        "label": "Initiative"
      }
    ]
  },
  {
    "id": "dd:002",
    "species": "dragodinde",
    "gen": 1,
    "genCode": 0,
    "num": "02",
    "name": "Dorée",
    "isPure": true,
    "stats": [
      {
        "value": "400",
        "label": "Vitalité"
      },
      {
        "value": "2",
        "label": "Invocations"
      }
    ]
  },
  {
    "id": "dd:003",
    "species": "dragodinde",
    "gen": 1,
    "genCode": 0,
    "num": "03",
    "name": "Rousse",
    "isPure": true,
    "stats": [
      {
        "value": "400",
        "label": "Vitalité"
      },
      {
        "value": "60",
        "label": "Soins"
      }
    ]
  },
  {
    "id": "dd:101",
    "species": "dragodinde",
    "gen": 2,
    "genCode": 1,
    "num": "01",
    "name": "Amande et Dorée",
    "isPure": false,
    "stats": [
      {
        "value": "400",
        "label": "Vitalité"
      },
      {
        "value": "1",
        "label": "Invocation"
      },
      {
        "value": "1200",
        "label": "Initiative"
      }
    ],
    "parents": [
      "dd:001",
      "dd:002"
    ]
  },
  {
    "id": "dd:102",
    "species": "dragodinde",
    "gen": 2,
    "genCode": 1,
    "num": "02",
    "name": "Amande et Rousse",
    "isPure": false,
    "stats": [
      {
        "value": "400",
        "label": "Vitalité"
      },
      {
        "value": "60",
        "label": "Soins"
      },
      {
        "value": "1200",
        "label": "Initiative"
      }
    ],
    "parents": [
      "dd:001",
      "dd:003"
    ]
  },
  {
    "id": "dd:103",
    "species": "dragodinde",
    "gen": 2,
    "genCode": 1,
    "num": "03",
    "name": "Dorée et Rousse",
    "isPure": false,
    "stats": [
      {
        "value": "400",
        "label": "Vitalité"
      },
      {
        "value": "1",
        "label": "Invocation"
      },
      {
        "value": "45",
        "label": "Soins"
      }
    ],
    "parents": [
      "dd:002",
      "dd:003"
    ]
  },
  {
    "id": "dd:201",
    "species": "dragodinde",
    "gen": 3,
    "genCode": 2,
    "num": "01",
    "name": "Indigo",
    "isPure": true,
    "stats": [
      {
        "value": "400",
        "label": "Vitalité"
      },
      {
        "value": "120",
        "label": "Chance"
      }
    ],
    "parents": [
      "dd:101",
      "dd:102"
    ]
  },
  {
    "id": "dd:202",
    "species": "dragodinde",
    "gen": 3,
    "genCode": 2,
    "num": "02",
    "name": "Ébène",
    "isPure": true,
    "stats": [
      {
        "value": "400",
        "label": "Vitalité"
      },
      {
        "value": "120",
        "label": "Agilité"
      }
    ],
    "parents": [
      "dd:101",
      "dd:103"
    ]
  },
  {
    "id": "dd:301",
    "species": "dragodinde",
    "gen": 4,
    "genCode": 3,
    "num": "01",
    "name": "Indigo et Rousse",
    "isPure": false,
    "stats": [
      {
        "value": "400",
        "label": "Vitalité"
      },
      {
        "value": "90",
        "label": "Chance"
      },
      {
        "value": "45",
        "label": "Soins"
      }
    ],
    "parents": [
      "dd:201",
      "dd:003"
    ]
  },
  {
    "id": "dd:302",
    "species": "dragodinde",
    "gen": 4,
    "genCode": 3,
    "num": "02",
    "name": "Ébène et Rousse",
    "isPure": false,
    "stats": [
      {
        "value": "400",
        "label": "Vitalité"
      },
      {
        "value": "90",
        "label": "Agilité"
      },
      {
        "value": "45",
        "label": "Soins"
      }
    ],
    "parents": [
      "dd:202",
      "dd:003"
    ]
  },
  {
    "id": "dd:303",
    "species": "dragodinde",
    "gen": 4,
    "genCode": 3,
    "num": "03",
    "name": "Amande et Indigo",
    "isPure": false,
    "stats": [
      {
        "value": "400",
        "label": "Vitalité"
      },
      {
        "value": "90",
        "label": "Chance"
      },
      {
        "value": "1200",
        "label": "Initiative"
      }
    ],
    "parents": [
      "dd:001",
      "dd:201"
    ]
  },
  {
    "id": "dd:304",
    "species": "dragodinde",
    "gen": 4,
    "genCode": 3,
    "num": "04",
    "name": "Amande et Ébène",
    "isPure": false,
    "stats": [
      {
        "value": "400",
        "label": "Vitalité"
      },
      {
        "value": "120",
        "label": "Agilité"
      },
      {
        "value": "1200",
        "label": "Initiative"
      }
    ],
    "parents": [
      "dd:001",
      "dd:202"
    ]
  },
  {
    "id": "dd:305",
    "species": "dragodinde",
    "gen": 4,
    "genCode": 3,
    "num": "05",
    "name": "Dorée et Indigo",
    "isPure": false,
    "stats": [
      {
        "value": "400",
        "label": "Vitalité"
      },
      {
        "value": "90",
        "label": "Chance"
      },
      {
        "value": "1",
        "label": "Invocation"
      }
    ],
    "parents": [
      "dd:002",
      "dd:201"
    ]
  },
  {
    "id": "dd:306",
    "species": "dragodinde",
    "gen": 4,
    "genCode": 3,
    "num": "06",
    "name": "Dorée et Ébène",
    "isPure": false,
    "stats": [
      {
        "value": "400",
        "label": "Vitalité"
      },
      {
        "value": "90",
        "label": "Agilité"
      },
      {
        "value": "1",
        "label": "Invocation"
      }
    ],
    "parents": [
      "dd:002",
      "dd:202"
    ]
  },
  {
    "id": "dd:307",
    "species": "dragodinde",
    "gen": 4,
    "genCode": 3,
    "num": "07",
    "name": "Ébène et Indigo",
    "isPure": false,
    "stats": [
      {
        "value": "400",
        "label": "Vitalité"
      },
      {
        "value": "90",
        "label": "Chance"
      },
      {
        "value": "90",
        "label": "Agilité"
      }
    ],
    "parents": [
      "dd:202",
      "dd:201"
    ]
  },
  {
    "id": "dd:401",
    "species": "dragodinde",
    "gen": 5,
    "genCode": 4,
    "num": "01",
    "name": "Orchidée",
    "isPure": true,
    "stats": [
      {
        "value": "400",
        "label": "Vitalité"
      },
      {
        "value": "120",
        "label": "Intelligence"
      }
    ],
    "parents": [
      "dd:307",
      "dd:103"
    ]
  },
  {
    "id": "dd:402",
    "species": "dragodinde",
    "gen": 5,
    "genCode": 4,
    "num": "02",
    "name": "Pourpre",
    "isPure": true,
    "stats": [
      {
        "value": "400",
        "label": "Vitalité"
      },
      {
        "value": "120",
        "label": "Force"
      }
    ],
    "parents": [
      "dd:307",
      "dd:102"
    ]
  },
  {
    "id": "dd:501",
    "species": "dragodinde",
    "gen": 6,
    "genCode": 5,
    "num": "01",
    "name": "Pourpre et Rousse",
    "isPure": false,
    "stats": [
      {
        "value": "400",
        "label": "Vitalité"
      },
      {
        "value": "90",
        "label": "Force"
      },
      {
        "value": "45",
        "label": "Soins"
      }
    ],
    "parents": [
      "dd:402",
      "dd:003"
    ]
  },
  {
    "id": "dd:502",
    "species": "dragodinde",
    "gen": 6,
    "genCode": 5,
    "num": "02",
    "name": "Orchidée et Rousse",
    "isPure": false,
    "stats": [
      {
        "value": "400",
        "label": "Vitalité"
      },
      {
        "value": "90",
        "label": "Intelligence"
      },
      {
        "value": "45",
        "label": "Soins"
      }
    ],
    "parents": [
      "dd:401",
      "dd:003"
    ]
  },
  {
    "id": "dd:503",
    "species": "dragodinde",
    "gen": 6,
    "genCode": 5,
    "num": "03",
    "name": "Amande et Pourpre",
    "isPure": false,
    "stats": [
      {
        "value": "400",
        "label": "Vitalité"
      },
      {
        "value": "90",
        "label": "Force"
      },
      {
        "value": "1200",
        "label": "Initiative"
      }
    ],
    "parents": [
      "dd:001",
      "dd:402"
    ]
  },
  {
    "id": "dd:504",
    "species": "dragodinde",
    "gen": 6,
    "genCode": 5,
    "num": "04",
    "name": "Amande et Orchidée",
    "isPure": false,
    "stats": [
      {
        "value": "400",
        "label": "Vitalité"
      },
      {
        "value": "90",
        "label": "Intelligence"
      },
      {
        "value": "1200",
        "label": "Initiative"
      }
    ],
    "parents": [
      "dd:001",
      "dd:401"
    ]
  },
  {
    "id": "dd:505",
    "species": "dragodinde",
    "gen": 6,
    "genCode": 5,
    "num": "05",
    "name": "Dorée et Pourpre",
    "isPure": false,
    "stats": [
      {
        "value": "400",
        "label": "Vitalité"
      },
      {
        "value": "90",
        "label": "Force"
      },
      {
        "value": "1",
        "label": "Invocation"
      }
    ],
    "parents": [
      "dd:002",
      "dd:402"
    ]
  },
  {
    "id": "dd:506",
    "species": "dragodinde",
    "gen": 6,
    "genCode": 5,
    "num": "06",
    "name": "Dorée et Orchidée",
    "isPure": false,
    "stats": [
      {
        "value": "400",
        "label": "Vitalité"
      },
      {
        "value": "90",
        "label": "Intelligence"
      },
      {
        "value": "1",
        "label": "Invocation"
      }
    ],
    "parents": [
      "dd:002",
      "dd:401"
    ]
  },
  {
    "id": "dd:507",
    "species": "dragodinde",
    "gen": 6,
    "genCode": 5,
    "num": "07",
    "name": "Indigo et Pourpre",
    "isPure": false,
    "stats": [
      {
        "value": "400",
        "label": "Vitalité"
      },
      {
        "value": "90",
        "label": "Force"
      },
      {
        "value": "90",
        "label": "Chance"
      }
    ],
    "parents": [
      "dd:201",
      "dd:402"
    ]
  },
  {
    "id": "dd:508",
    "species": "dragodinde",
    "gen": 6,
    "genCode": 5,
    "num": "08",
    "name": "Indigo et Orchidée",
    "isPure": false,
    "stats": [
      {
        "value": "400",
        "label": "Vitalité"
      },
      {
        "value": "90",
        "label": "Intelligence"
      },
      {
        "value": "90",
        "label": "Chance"
      }
    ],
    "parents": [
      "dd:201",
      "dd:401"
    ]
  },
  {
    "id": "dd:509",
    "species": "dragodinde",
    "gen": 6,
    "genCode": 5,
    "num": "09",
    "name": "Ébène et Pourpre",
    "isPure": false,
    "stats": [
      {
        "value": "400",
        "label": "Vitalité"
      },
      {
        "value": "90",
        "label": "Force"
      },
      {
        "value": "90",
        "label": "Agilité"
      }
    ],
    "parents": [
      "dd:202",
      "dd:402"
    ]
  },
  {
    "id": "dd:510",
    "species": "dragodinde",
    "gen": 6,
    "genCode": 5,
    "num": "10",
    "name": "Ébène et Orchidée",
    "isPure": false,
    "stats": [
      {
        "value": "400",
        "label": "Vitalité"
      },
      {
        "value": "90",
        "label": "Intelligence"
      },
      {
        "value": "90",
        "label": "Agilité"
      }
    ],
    "parents": [
      "dd:202",
      "dd:401"
    ]
  },
  {
    "id": "dd:511",
    "species": "dragodinde",
    "gen": 6,
    "genCode": 5,
    "num": "11",
    "name": "Orchidée et Pourpre",
    "isPure": false,
    "stats": [
      {
        "value": "400",
        "label": "Vitalité"
      },
      {
        "value": "90",
        "label": "Force"
      },
      {
        "value": "90",
        "label": "Intelligence"
      }
    ],
    "parents": [
      "dd:401",
      "dd:402"
    ]
  },
  {
    "id": "dd:601",
    "species": "dragodinde",
    "gen": 7,
    "genCode": 6,
    "num": "01",
    "name": "Ivoire",
    "isPure": true,
    "stats": [
      {
        "value": "400",
        "label": "Vitalité"
      },
      {
        "value": "90",
        "label": "Puissance"
      }
    ],
    "parents": [
      "dd:511",
      "dd:507"
    ]
  },
  {
    "id": "dd:602",
    "species": "dragodinde",
    "gen": 7,
    "genCode": 6,
    "num": "02",
    "name": "Turquoise",
    "isPure": true,
    "stats": [
      {
        "value": "400",
        "label": "Vitalité"
      },
      {
        "value": "90",
        "label": "Prospection"
      }
    ],
    "parents": [
      "dd:511",
      "dd:510"
    ]
  },
  {
    "id": "dd:701",
    "species": "dragodinde",
    "gen": 8,
    "genCode": 7,
    "num": "01",
    "name": "Ivoire et Rousse",
    "isPure": false,
    "stats": [
      {
        "value": "400",
        "label": "Vitalité"
      },
      {
        "value": "70",
        "label": "Puissance"
      },
      {
        "value": "45",
        "label": "Soins"
      }
    ],
    "parents": [
      "dd:601",
      "dd:003"
    ]
  },
  {
    "id": "dd:702",
    "species": "dragodinde",
    "gen": 8,
    "genCode": 7,
    "num": "02",
    "name": "Turquoise et Rousse",
    "isPure": false,
    "stats": [
      {
        "value": "400",
        "label": "Vitalité"
      },
      {
        "value": "45",
        "label": "Soins"
      },
      {
        "value": "70",
        "label": "Prospection"
      }
    ],
    "parents": [
      "dd:602",
      "dd:003"
    ]
  },
  {
    "id": "dd:703",
    "species": "dragodinde",
    "gen": 8,
    "genCode": 7,
    "num": "03",
    "name": "Amande et Ivoire",
    "isPure": false,
    "stats": [
      {
        "value": "400",
        "label": "Vitalité"
      },
      {
        "value": "70",
        "label": "Puissance"
      },
      {
        "value": "1200",
        "label": "Initiative"
      }
    ],
    "parents": [
      "dd:001",
      "dd:601"
    ]
  },
  {
    "id": "dd:704",
    "species": "dragodinde",
    "gen": 8,
    "genCode": 7,
    "num": "04",
    "name": "Amande et Turquoise",
    "isPure": false,
    "stats": [
      {
        "value": "400",
        "label": "Vitalité"
      },
      {
        "value": "70",
        "label": "Prospection"
      },
      {
        "value": "1200",
        "label": "Initiative"
      }
    ],
    "parents": [
      "dd:001",
      "dd:602"
    ]
  },
  {
    "id": "dd:705",
    "species": "dragodinde",
    "gen": 8,
    "genCode": 7,
    "num": "05",
    "name": "Dorée et Ivoire",
    "isPure": false,
    "stats": [
      {
        "value": "400",
        "label": "Vitalité"
      },
      {
        "value": "70",
        "label": "Puissance"
      },
      {
        "value": "1",
        "label": "Invocation"
      }
    ],
    "parents": [
      "dd:002",
      "dd:601"
    ]
  },
  {
    "id": "dd:706",
    "species": "dragodinde",
    "gen": 8,
    "genCode": 7,
    "num": "06",
    "name": "Dorée et Turquoise",
    "isPure": false,
    "stats": [
      {
        "value": "400",
        "label": "Vitalité"
      },
      {
        "value": "1",
        "label": "Invocation"
      },
      {
        "value": "70",
        "label": "Prospection"
      }
    ],
    "parents": [
      "dd:002",
      "dd:602"
    ]
  },
  {
    "id": "dd:707",
    "species": "dragodinde",
    "gen": 8,
    "genCode": 7,
    "num": "07",
    "name": "Indigo et Ivoire",
    "isPure": false,
    "stats": [
      {
        "value": "400",
        "label": "Vitalité"
      },
      {
        "value": "90",
        "label": "Chance"
      },
      {
        "value": "70",
        "label": "Puissance"
      }
    ],
    "parents": [
      "dd:201",
      "dd:601"
    ]
  },
  {
    "id": "dd:708",
    "species": "dragodinde",
    "gen": 8,
    "genCode": 7,
    "num": "08",
    "name": "Indigo et Turquoise",
    "isPure": false,
    "stats": [
      {
        "value": "400",
        "label": "Vitalité"
      },
      {
        "value": "90",
        "label": "Chance"
      },
      {
        "value": "70",
        "label": "Prospection"
      }
    ],
    "parents": [
      "dd:201",
      "dd:602"
    ]
  },
  {
    "id": "dd:709",
    "species": "dragodinde",
    "gen": 8,
    "genCode": 7,
    "num": "09",
    "name": "Ébène et Ivoire",
    "isPure": false,
    "stats": [
      {
        "value": "400",
        "label": "Vitalité"
      },
      {
        "value": "90",
        "label": "Agilité"
      },
      {
        "value": "70",
        "label": "Puissance"
      }
    ],
    "parents": [
      "dd:202",
      "dd:601"
    ]
  },
  {
    "id": "dd:710",
    "species": "dragodinde",
    "gen": 8,
    "genCode": 7,
    "num": "10",
    "name": "Ébène et Turquoise",
    "isPure": false,
    "stats": [
      {
        "value": "400",
        "label": "Vitalité"
      },
      {
        "value": "90",
        "label": "Agilité"
      },
      {
        "value": "70",
        "label": "Prospection"
      }
    ],
    "parents": [
      "dd:202",
      "dd:602"
    ]
  },
  {
    "id": "dd:711",
    "species": "dragodinde",
    "gen": 8,
    "genCode": 7,
    "num": "11",
    "name": "Ivoire et Pourpre",
    "isPure": false,
    "stats": [
      {
        "value": "400",
        "label": "Vitalité"
      },
      {
        "value": "90",
        "label": "Force"
      },
      {
        "value": "70",
        "label": "Puissance"
      }
    ],
    "parents": [
      "dd:601",
      "dd:402"
    ]
  },
  {
    "id": "dd:712",
    "species": "dragodinde",
    "gen": 8,
    "genCode": 7,
    "num": "12",
    "name": "Turquoise et Pourpre",
    "isPure": false,
    "stats": [
      {
        "value": "400",
        "label": "Vitalité"
      },
      {
        "value": "90",
        "label": "Force"
      },
      {
        "value": "70",
        "label": "Prospection"
      }
    ],
    "parents": [
      "dd:602",
      "dd:402"
    ]
  },
  {
    "id": "dd:713",
    "species": "dragodinde",
    "gen": 8,
    "genCode": 7,
    "num": "13",
    "name": "Ivoire et Orchidée",
    "isPure": false,
    "stats": [
      {
        "value": "400",
        "label": "Vitalité"
      },
      {
        "value": "90",
        "label": "Intelligence"
      },
      {
        "value": "70",
        "label": "Puissance"
      }
    ],
    "parents": [
      "dd:601",
      "dd:401"
    ]
  },
  {
    "id": "dd:714",
    "species": "dragodinde",
    "gen": 8,
    "genCode": 7,
    "num": "14",
    "name": "Turquoise et Orchidée",
    "isPure": false,
    "stats": [
      {
        "value": "400",
        "label": "Vitalité"
      },
      {
        "value": "90",
        "label": "Intelligence"
      },
      {
        "value": "70",
        "label": "Prospection"
      }
    ],
    "parents": [
      "dd:602",
      "dd:401"
    ]
  },
  {
    "id": "dd:715",
    "species": "dragodinde",
    "gen": 8,
    "genCode": 7,
    "num": "15",
    "name": "Ivoire et Turquoise",
    "isPure": false,
    "stats": [
      {
        "value": "400",
        "label": "Vitalité"
      },
      {
        "value": "70",
        "label": "Puissance"
      },
      {
        "value": "70",
        "label": "Prospection"
      }
    ],
    "parents": [
      "dd:601",
      "dd:602"
    ]
  },
  {
    "id": "dd:801",
    "species": "dragodinde",
    "gen": 9,
    "genCode": 8,
    "num": "01",
    "name": "Émeraude",
    "isPure": true,
    "stats": [
      {
        "value": "400",
        "label": "Vitalité"
      },
      {
        "value": "14%",
        "label": "Critique"
      }
    ],
    "parents": [
      "dd:715",
      "dd:711"
    ]
  },
  {
    "id": "dd:802",
    "species": "dragodinde",
    "gen": 9,
    "genCode": 8,
    "num": "02",
    "name": "Prune",
    "isPure": true,
    "stats": [
      {
        "value": "400",
        "label": "Vitalité"
      },
      {
        "value": "2",
        "label": "Portée"
      }
    ],
    "parents": [
      "dd:715",
      "dd:714"
    ]
  },
  {
    "id": "dd:901",
    "species": "dragodinde",
    "gen": 10,
    "genCode": 9,
    "num": "01",
    "name": "Émeraude et Rousse",
    "isPure": false,
    "stats": [
      {
        "value": "400",
        "label": "Vitalité"
      },
      {
        "value": "10%",
        "label": "Critique"
      },
      {
        "value": "45",
        "label": "Soins"
      }
    ],
    "parents": [
      "dd:801",
      "dd:003"
    ]
  },
  {
    "id": "dd:902",
    "species": "dragodinde",
    "gen": 10,
    "genCode": 9,
    "num": "02",
    "name": "Prune et Rousse",
    "isPure": false,
    "stats": [
      {
        "value": "400",
        "label": "Vitalité"
      },
      {
        "value": "1",
        "label": "Portée"
      },
      {
        "value": "45",
        "label": "Soins"
      }
    ],
    "parents": [
      "dd:802",
      "dd:003"
    ]
  },
  {
    "id": "dd:903",
    "species": "dragodinde",
    "gen": 10,
    "genCode": 9,
    "num": "03",
    "name": "Amande et Émeraude",
    "isPure": false,
    "stats": [
      {
        "value": "400",
        "label": "Vitalité"
      },
      {
        "value": "10%",
        "label": "Critique"
      },
      {
        "value": "1200",
        "label": "Initiative"
      }
    ],
    "parents": [
      "dd:001",
      "dd:801"
    ]
  },
  {
    "id": "dd:904",
    "species": "dragodinde",
    "gen": 10,
    "genCode": 9,
    "num": "04",
    "name": "Prune et Amande",
    "isPure": false,
    "stats": [
      {
        "value": "400",
        "label": "Vitalité"
      },
      {
        "value": "1",
        "label": "Portée"
      },
      {
        "value": "1200",
        "label": "Initiative"
      }
    ],
    "parents": [
      "dd:802",
      "dd:001"
    ]
  },
  {
    "id": "dd:905",
    "species": "dragodinde",
    "gen": 10,
    "genCode": 9,
    "num": "05",
    "name": "Dorée et Émeraude",
    "isPure": false,
    "stats": [
      {
        "value": "400",
        "label": "Vitalité"
      },
      {
        "value": "10%",
        "label": "Critique"
      },
      {
        "value": "1",
        "label": "Invocation"
      }
    ],
    "parents": [
      "dd:002",
      "dd:801"
    ]
  },
  {
    "id": "dd:906",
    "species": "dragodinde",
    "gen": 10,
    "genCode": 9,
    "num": "06",
    "name": "Prune et Dorée",
    "isPure": false,
    "stats": [
      {
        "value": "400",
        "label": "Vitalité"
      },
      {
        "value": "1",
        "label": "Portée"
      },
      {
        "value": "1",
        "label": "Invocation"
      }
    ],
    "parents": [
      "dd:802",
      "dd:002"
    ]
  },
  {
    "id": "dd:907",
    "species": "dragodinde",
    "gen": 10,
    "genCode": 9,
    "num": "07",
    "name": "Émeraude et Indigo",
    "isPure": false,
    "stats": [
      {
        "value": "400",
        "label": "Vitalité"
      },
      {
        "value": "90",
        "label": "Chance"
      },
      {
        "value": "10%",
        "label": "Critique"
      }
    ],
    "parents": [
      "dd:801",
      "dd:201"
    ]
  },
  {
    "id": "dd:908",
    "species": "dragodinde",
    "gen": 10,
    "genCode": 9,
    "num": "08",
    "name": "Prune et Indigo",
    "isPure": false,
    "stats": [
      {
        "value": "400",
        "label": "Vitalité"
      },
      {
        "value": "90",
        "label": "Chance"
      },
      {
        "value": "1",
        "label": "Portée"
      }
    ],
    "parents": [
      "dd:802",
      "dd:201"
    ]
  },
  {
    "id": "dd:909",
    "species": "dragodinde",
    "gen": 10,
    "genCode": 9,
    "num": "09",
    "name": "Ébène et Émeraude",
    "isPure": false,
    "stats": [
      {
        "value": "400",
        "label": "Vitalité"
      },
      {
        "value": "90",
        "label": "Agilité"
      },
      {
        "value": "10%",
        "label": "Critique"
      }
    ],
    "parents": [
      "dd:202",
      "dd:801"
    ]
  },
  {
    "id": "dd:910",
    "species": "dragodinde",
    "gen": 10,
    "genCode": 9,
    "num": "10",
    "name": "Prune et Ébène",
    "isPure": false,
    "stats": [
      {
        "value": "400",
        "label": "Vitalité"
      },
      {
        "value": "90",
        "label": "Agilité"
      },
      {
        "value": "1",
        "label": "Portée"
      }
    ],
    "parents": [
      "dd:802",
      "dd:202"
    ]
  },
  {
    "id": "dd:911",
    "species": "dragodinde",
    "gen": 10,
    "genCode": 9,
    "num": "11",
    "name": "Émeraude et Pourpre",
    "isPure": false,
    "stats": [
      {
        "value": "400",
        "label": "Vitalité"
      },
      {
        "value": "90",
        "label": "Force"
      },
      {
        "value": "10%",
        "label": "Critique"
      }
    ],
    "parents": [
      "dd:801",
      "dd:402"
    ]
  },
  {
    "id": "dd:912",
    "species": "dragodinde",
    "gen": 10,
    "genCode": 9,
    "num": "12",
    "name": "Prune et Pourpre",
    "isPure": false,
    "stats": [
      {
        "value": "400",
        "label": "Vitalité"
      },
      {
        "value": "90",
        "label": "Force"
      },
      {
        "value": "1",
        "label": "Portée"
      }
    ],
    "parents": [
      "dd:802",
      "dd:402"
    ]
  },
  {
    "id": "dd:913",
    "species": "dragodinde",
    "gen": 10,
    "genCode": 9,
    "num": "13",
    "name": "Émeraude et Orchidée",
    "isPure": false,
    "stats": [
      {
        "value": "400",
        "label": "Vitalité"
      },
      {
        "value": "90",
        "label": "Intelligence"
      },
      {
        "value": "10%",
        "label": "Critique"
      }
    ],
    "parents": [
      "dd:801",
      "dd:401"
    ]
  },
  {
    "id": "dd:914",
    "species": "dragodinde",
    "gen": 10,
    "genCode": 9,
    "num": "14",
    "name": "Prune et Orchidée",
    "isPure": false,
    "stats": [
      {
        "value": "400",
        "label": "Vitalité"
      },
      {
        "value": "90",
        "label": "Intelligence"
      },
      {
        "value": "1",
        "label": "Portée"
      }
    ],
    "parents": [
      "dd:802",
      "dd:401"
    ]
  },
  {
    "id": "dd:915",
    "species": "dragodinde",
    "gen": 10,
    "genCode": 9,
    "num": "15",
    "name": "Émeraude et Ivoire",
    "isPure": false,
    "stats": [
      {
        "value": "400",
        "label": "Vitalité"
      },
      {
        "value": "70",
        "label": "Puissance"
      },
      {
        "value": "10%",
        "label": "Critique"
      }
    ],
    "parents": [
      "dd:801",
      "dd:601"
    ]
  },
  {
    "id": "dd:916",
    "species": "dragodinde",
    "gen": 10,
    "genCode": 9,
    "num": "16",
    "name": "Prune et Ivoire",
    "isPure": false,
    "stats": [
      {
        "value": "400",
        "label": "Vitalité"
      },
      {
        "value": "70",
        "label": "Puissance"
      },
      {
        "value": "1",
        "label": "Portée"
      }
    ],
    "parents": [
      "dd:802",
      "dd:601"
    ]
  },
  {
    "id": "dd:917",
    "species": "dragodinde",
    "gen": 10,
    "genCode": 9,
    "num": "17",
    "name": "Émeraude et Turquoise",
    "isPure": false,
    "stats": [
      {
        "value": "400",
        "label": "Vitalité"
      },
      {
        "value": "10%",
        "label": "Critique"
      },
      {
        "value": "70",
        "label": "Prospection"
      }
    ],
    "parents": [
      "dd:801",
      "dd:602"
    ]
  },
  {
    "id": "dd:918",
    "species": "dragodinde",
    "gen": 10,
    "genCode": 9,
    "num": "18",
    "name": "Prune et Turquoise",
    "isPure": false,
    "stats": [
      {
        "value": "400",
        "label": "Vitalité"
      },
      {
        "value": "1",
        "label": "Portée"
      },
      {
        "value": "70",
        "label": "Prospection"
      }
    ],
    "parents": [
      "dd:802",
      "dd:602"
    ]
  },
  {
    "id": "dd:919",
    "species": "dragodinde",
    "gen": 10,
    "genCode": 9,
    "num": "19",
    "name": "Prune et Émeraude",
    "isPure": false,
    "stats": [
      {
        "value": "400",
        "label": "Vitalité"
      },
      {
        "value": "10%",
        "label": "Critique"
      },
      {
        "value": "1",
        "label": "Portée"
      }
    ],
    "parents": [
      "dd:802",
      "dd:801"
    ]
  }
];
