import type { MountDefinition } from '../core/types';

export const VOLKORNES: MountDefinition[] = [
  {
    "id": "vk:001",
    "species": "volkorne",
    "gen": 1,
    "genCode": 0,
    "num": "01",
    "name": "Ébène",
    "isPure": true,
    "stats": [
      {
        "value": "90",
        "label": "Agilité"
      },
      {
        "value": "1",
        "label": "PA"
      }
    ]
  },
  {
    "id": "vk:002",
    "species": "volkorne",
    "gen": 1,
    "genCode": 0,
    "num": "02",
    "name": "Indigo",
    "isPure": true,
    "stats": [
      {
        "value": "90",
        "label": "Chance"
      },
      {
        "value": "1",
        "label": "PA"
      }
    ]
  },
  {
    "id": "vk:003",
    "species": "volkorne",
    "gen": 1,
    "genCode": 0,
    "num": "03",
    "name": "Pourpre",
    "isPure": true,
    "stats": [
      {
        "value": "90",
        "label": "Force"
      },
      {
        "value": "1",
        "label": "PA"
      }
    ]
  },
  {
    "id": "vk:004",
    "species": "volkorne",
    "gen": 1,
    "genCode": 0,
    "num": "04",
    "name": "Orchidée",
    "isPure": true,
    "stats": [
      {
        "value": "90",
        "label": "Intelligence"
      },
      {
        "value": "1",
        "label": "PA"
      }
    ]
  },
  {
    "id": "vk:101",
    "species": "volkorne",
    "gen": 2,
    "genCode": 1,
    "num": "01",
    "name": "Pourpre et Orchidée",
    "isPure": false,
    "stats": [
      {
        "value": "70",
        "label": "Force"
      },
      {
        "value": "70",
        "label": "Intelligence"
      },
      {
        "value": "1",
        "label": "PA"
      }
    ],
    "parents": [
      "vk:003",
      "vk:004"
    ]
  },
  {
    "id": "vk:102",
    "species": "volkorne",
    "gen": 2,
    "genCode": 1,
    "num": "02",
    "name": "Pourpre et Indigo",
    "isPure": false,
    "stats": [
      {
        "value": "70",
        "label": "Force"
      },
      {
        "value": "70",
        "label": "Chance"
      },
      {
        "value": "1",
        "label": "PA"
      }
    ],
    "parents": [
      "vk:003",
      "vk:002"
    ]
  },
  {
    "id": "vk:103",
    "species": "volkorne",
    "gen": 2,
    "genCode": 1,
    "num": "03",
    "name": "Pourpre et Ébène",
    "isPure": false,
    "stats": [
      {
        "value": "70",
        "label": "Force"
      },
      {
        "value": "70",
        "label": "Agilité"
      },
      {
        "value": "1",
        "label": "PA"
      }
    ],
    "parents": [
      "vk:003",
      "vk:001"
    ]
  },
  {
    "id": "vk:104",
    "species": "volkorne",
    "gen": 2,
    "genCode": 1,
    "num": "04",
    "name": "Orchidée et Indigo",
    "isPure": false,
    "stats": [
      {
        "value": "70",
        "label": "Intelligence"
      },
      {
        "value": "70",
        "label": "Chance"
      },
      {
        "value": "1",
        "label": "PA"
      }
    ],
    "parents": [
      "vk:004",
      "vk:002"
    ]
  },
  {
    "id": "vk:105",
    "species": "volkorne",
    "gen": 2,
    "genCode": 1,
    "num": "05",
    "name": "Orchidée et Ébène",
    "isPure": false,
    "stats": [
      {
        "value": "70",
        "label": "Intelligence"
      },
      {
        "value": "70",
        "label": "Agilité"
      },
      {
        "value": "1",
        "label": "PA"
      }
    ],
    "parents": [
      "vk:004",
      "vk:001"
    ]
  },
  {
    "id": "vk:106",
    "species": "volkorne",
    "gen": 2,
    "genCode": 1,
    "num": "06",
    "name": "Indigo et Ébène",
    "isPure": false,
    "stats": [
      {
        "value": "70",
        "label": "Chance"
      },
      {
        "value": "70",
        "label": "Agilité"
      },
      {
        "value": "1",
        "label": "PA"
      }
    ],
    "parents": [
      "vk:002",
      "vk:001"
    ]
  },
  {
    "id": "vk:201",
    "species": "volkorne",
    "gen": 3,
    "genCode": 2,
    "num": "01",
    "name": "Roux",
    "isPure": true,
    "stats": [
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "70",
        "label": "Dommages Poussée"
      }
    ],
    "parents": [
      "vk:101",
      "vk:102"
    ],
    "altParents": [
      [
        "vk:101",
        "vk:103"
      ],
      [
        "vk:103",
        "vk:102"
      ]
    ]
  },
  {
    "id": "vk:202",
    "species": "volkorne",
    "gen": 3,
    "genCode": 2,
    "num": "02",
    "name": "Amande",
    "isPure": true,
    "stats": [
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "90",
        "label": "Résistances Poussée"
      }
    ],
    "parents": [
      "vk:103",
      "vk:105"
    ],
    "altParents": [
      [
        "vk:103",
        "vk:106"
      ],
      [
        "vk:106",
        "vk:105"
      ]
    ]
  },
  {
    "id": "vk:203",
    "species": "volkorne",
    "gen": 3,
    "genCode": 2,
    "num": "03",
    "name": "Ivoire",
    "isPure": true,
    "stats": [
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "40",
        "label": "Retrait PA"
      }
    ],
    "parents": [
      "vk:102",
      "vk:106"
    ],
    "altParents": [
      [
        "vk:102",
        "vk:104"
      ],
      [
        "vk:104",
        "vk:106"
      ]
    ]
  },
  {
    "id": "vk:204",
    "species": "volkorne",
    "gen": 3,
    "genCode": 2,
    "num": "04",
    "name": "Turquoise",
    "isPure": true,
    "stats": [
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "40",
        "label": "Retrait PM"
      }
    ],
    "parents": [
      "vk:101",
      "vk:105"
    ],
    "altParents": [
      [
        "vk:101",
        "vk:104"
      ],
      [
        "vk:104",
        "vk:105"
      ]
    ]
  },
  {
    "id": "vk:301",
    "species": "volkorne",
    "gen": 4,
    "genCode": 3,
    "num": "01",
    "name": "Amande et Pourpre",
    "isPure": false,
    "stats": [
      {
        "value": "70",
        "label": "Force"
      },
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "70",
        "label": "Résistances Poussée"
      }
    ],
    "parents": [
      "vk:202",
      "vk:003"
    ]
  },
  {
    "id": "vk:302",
    "species": "volkorne",
    "gen": 4,
    "genCode": 3,
    "num": "02",
    "name": "Amande et Orchidée",
    "isPure": false,
    "stats": [
      {
        "value": "70",
        "label": "Intelligence"
      },
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "70",
        "label": "Résistances Poussée"
      }
    ],
    "parents": [
      "vk:202",
      "vk:004"
    ]
  },
  {
    "id": "vk:303",
    "species": "volkorne",
    "gen": 4,
    "genCode": 3,
    "num": "03",
    "name": "Amande et Indigo",
    "isPure": false,
    "stats": [
      {
        "value": "70",
        "label": "Chance"
      },
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "70",
        "label": "Résistances Poussée"
      }
    ],
    "parents": [
      "vk:202",
      "vk:002"
    ]
  },
  {
    "id": "vk:304",
    "species": "volkorne",
    "gen": 4,
    "genCode": 3,
    "num": "04",
    "name": "Amande et Ébène",
    "isPure": false,
    "stats": [
      {
        "value": "70",
        "label": "Agilité"
      },
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "70",
        "label": "Résistances Poussée"
      }
    ],
    "parents": [
      "vk:202",
      "vk:001"
    ]
  },
  {
    "id": "vk:305",
    "species": "volkorne",
    "gen": 4,
    "genCode": 3,
    "num": "05",
    "name": "Amande et Roux",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "50",
        "label": "Dommages Poussée"
      },
      {
        "value": "70",
        "label": "Résistances Poussée"
      }
    ],
    "parents": [
      "vk:202",
      "vk:201"
    ]
  },
  {
    "id": "vk:306",
    "species": "volkorne",
    "gen": 4,
    "genCode": 3,
    "num": "06",
    "name": "Amande et Ivoire",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "30",
        "label": "Retrait PA"
      },
      {
        "value": "70",
        "label": "Résistances Poussée"
      }
    ],
    "parents": [
      "vk:202",
      "vk:203"
    ]
  },
  {
    "id": "vk:307",
    "species": "volkorne",
    "gen": 4,
    "genCode": 3,
    "num": "07",
    "name": "Amande et Turquoise",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "30",
        "label": "Retrait PM"
      },
      {
        "value": "70",
        "label": "Résistances Poussée"
      }
    ],
    "parents": [
      "vk:202",
      "vk:204"
    ]
  },
  {
    "id": "vk:308",
    "species": "volkorne",
    "gen": 4,
    "genCode": 3,
    "num": "08",
    "name": "Roux et Pourpre",
    "isPure": false,
    "stats": [
      {
        "value": "70",
        "label": "Force"
      },
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "50",
        "label": "Dommages Poussée"
      }
    ],
    "parents": [
      "vk:201",
      "vk:003"
    ]
  },
  {
    "id": "vk:309",
    "species": "volkorne",
    "gen": 4,
    "genCode": 3,
    "num": "09",
    "name": "Roux et Orchidée",
    "isPure": false,
    "stats": [
      {
        "value": "70",
        "label": "Intelligence"
      },
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "50",
        "label": "Dommages Poussée"
      }
    ],
    "parents": [
      "vk:201",
      "vk:004"
    ]
  },
  {
    "id": "vk:310",
    "species": "volkorne",
    "gen": 4,
    "genCode": 3,
    "num": "10",
    "name": "Roux et Indigo",
    "isPure": false,
    "stats": [
      {
        "value": "70",
        "label": "Chance"
      },
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "50",
        "label": "Dommages Poussée"
      }
    ],
    "parents": [
      "vk:201",
      "vk:002"
    ]
  },
  {
    "id": "vk:311",
    "species": "volkorne",
    "gen": 4,
    "genCode": 3,
    "num": "11",
    "name": "Roux et Ébène",
    "isPure": false,
    "stats": [
      {
        "value": "70",
        "label": "Agilité"
      },
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "50",
        "label": "Dommages Poussée"
      }
    ],
    "parents": [
      "vk:201",
      "vk:001"
    ]
  },
  {
    "id": "vk:312",
    "species": "volkorne",
    "gen": 4,
    "genCode": 3,
    "num": "12",
    "name": "Roux et Ivoire",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "30",
        "label": "Retrait PA"
      },
      {
        "value": "50",
        "label": "Dommages Poussée"
      }
    ],
    "parents": [
      "vk:201",
      "vk:203"
    ]
  },
  {
    "id": "vk:313",
    "species": "volkorne",
    "gen": 4,
    "genCode": 3,
    "num": "13",
    "name": "Roux et Turquoise",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "30",
        "label": "Retrait PM"
      },
      {
        "value": "50",
        "label": "Dommages Poussée"
      }
    ],
    "parents": [
      "vk:201",
      "vk:204"
    ]
  },
  {
    "id": "vk:314",
    "species": "volkorne",
    "gen": 4,
    "genCode": 3,
    "num": "14",
    "name": "Ivoire et Pourpre",
    "isPure": false,
    "stats": [
      {
        "value": "70",
        "label": "Force"
      },
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "30",
        "label": "Retrait PA"
      }
    ],
    "parents": [
      "vk:203",
      "vk:003"
    ]
  },
  {
    "id": "vk:315",
    "species": "volkorne",
    "gen": 4,
    "genCode": 3,
    "num": "15",
    "name": "Ivoire et Orchidée",
    "isPure": false,
    "stats": [
      {
        "value": "70",
        "label": "Intelligence"
      },
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "30",
        "label": "Retrait PA"
      }
    ],
    "parents": [
      "vk:203",
      "vk:004"
    ]
  },
  {
    "id": "vk:316",
    "species": "volkorne",
    "gen": 4,
    "genCode": 3,
    "num": "16",
    "name": "Ivoire et Indigo",
    "isPure": false,
    "stats": [
      {
        "value": "70",
        "label": "Chance"
      },
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "30",
        "label": "Retrait PA"
      }
    ],
    "parents": [
      "vk:203",
      "vk:002"
    ]
  },
  {
    "id": "vk:317",
    "species": "volkorne",
    "gen": 4,
    "genCode": 3,
    "num": "17",
    "name": "Ivoire et Ébène",
    "isPure": false,
    "stats": [
      {
        "value": "70",
        "label": "Agilité"
      },
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "30",
        "label": "Retrait PA"
      }
    ],
    "parents": [
      "vk:203",
      "vk:001"
    ]
  },
  {
    "id": "vk:318",
    "species": "volkorne",
    "gen": 4,
    "genCode": 3,
    "num": "18",
    "name": "Ivoire et Turquoise",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "30",
        "label": "Retrait PA"
      },
      {
        "value": "30",
        "label": "Retrait PM"
      }
    ],
    "parents": [
      "vk:203",
      "vk:204"
    ]
  },
  {
    "id": "vk:319",
    "species": "volkorne",
    "gen": 4,
    "genCode": 3,
    "num": "19",
    "name": "Turquoise et Pourpre",
    "isPure": false,
    "stats": [
      {
        "value": "70",
        "label": "Force"
      },
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "30",
        "label": "Retrait PM"
      }
    ],
    "parents": [
      "vk:204",
      "vk:003"
    ]
  },
  {
    "id": "vk:320",
    "species": "volkorne",
    "gen": 4,
    "genCode": 3,
    "num": "20",
    "name": "Turquoise et Orchidée",
    "isPure": false,
    "stats": [
      {
        "value": "70",
        "label": "Intelligence"
      },
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "30",
        "label": "Retrait PM"
      }
    ],
    "parents": [
      "vk:204",
      "vk:004"
    ]
  },
  {
    "id": "vk:321",
    "species": "volkorne",
    "gen": 4,
    "genCode": 3,
    "num": "21",
    "name": "Turquoise et Indigo",
    "isPure": false,
    "stats": [
      {
        "value": "70",
        "label": "Chance"
      },
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "30",
        "label": "Retrait PM"
      }
    ],
    "parents": [
      "vk:204",
      "vk:002"
    ]
  },
  {
    "id": "vk:322",
    "species": "volkorne",
    "gen": 4,
    "genCode": 3,
    "num": "22",
    "name": "Turquoise et Ébène",
    "isPure": false,
    "stats": [
      {
        "value": "70",
        "label": "Agilité"
      },
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "30",
        "label": "Retrait PM"
      }
    ],
    "parents": [
      "vk:204",
      "vk:001"
    ]
  },
  {
    "id": "vk:401",
    "species": "volkorne",
    "gen": 5,
    "genCode": 4,
    "num": "01",
    "name": "Prune",
    "isPure": true,
    "stats": [
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "60",
        "label": "Résistances Critiques"
      }
    ],
    "parents": [
      "vk:305",
      "vk:301"
    ],
    "altParents": [
      [
        "vk:305",
        "vk:302"
      ],
      [
        "vk:305",
        "vk:303"
      ],
      [
        "vk:305",
        "vk:304"
      ],
      [
        "vk:305",
        "vk:307"
      ],
      [
        "vk:305",
        "vk:306"
      ],
      [
        "vk:305",
        "vk:308"
      ],
      [
        "vk:305",
        "vk:309"
      ],
      [
        "vk:305",
        "vk:310"
      ],
      [
        "vk:305",
        "vk:311"
      ],
      [
        "vk:305",
        "vk:312"
      ],
      [
        "vk:305",
        "vk:313"
      ]
    ]
  },
  {
    "id": "vk:402",
    "species": "volkorne",
    "gen": 5,
    "genCode": 4,
    "num": "02",
    "name": "Émeraude",
    "isPure": true,
    "stats": [
      {
        "value": "9%",
        "label": "Critique"
      },
      {
        "value": "1",
        "label": "PA"
      }
    ],
    "parents": [
      "vk:318",
      "vk:315"
    ],
    "altParents": [
      [
        "vk:318",
        "vk:316"
      ],
      [
        "vk:318",
        "vk:317"
      ],
      [
        "vk:318",
        "vk:314"
      ],
      [
        "vk:318",
        "vk:306"
      ],
      [
        "vk:318",
        "vk:312"
      ],
      [
        "vk:318",
        "vk:313"
      ],
      [
        "vk:318",
        "vk:320"
      ],
      [
        "vk:318",
        "vk:319"
      ],
      [
        "vk:318",
        "vk:321"
      ],
      [
        "vk:318",
        "vk:322"
      ],
      [
        "vk:318",
        "vk:307"
      ]
    ]
  },
  {
    "id": "vk:501",
    "species": "volkorne",
    "gen": 6,
    "genCode": 5,
    "num": "01",
    "name": "Prune et Pourpre",
    "isPure": false,
    "stats": [
      {
        "value": "70",
        "label": "Force"
      },
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "45",
        "label": "Résistances Critiques"
      }
    ],
    "parents": [
      "vk:401",
      "vk:003"
    ]
  },
  {
    "id": "vk:502",
    "species": "volkorne",
    "gen": 6,
    "genCode": 5,
    "num": "02",
    "name": "Prune et Orchidée",
    "isPure": false,
    "stats": [
      {
        "value": "70",
        "label": "Intelligence"
      },
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "45",
        "label": "Résistances Critiques"
      }
    ],
    "parents": [
      "vk:401",
      "vk:004"
    ]
  },
  {
    "id": "vk:503",
    "species": "volkorne",
    "gen": 6,
    "genCode": 5,
    "num": "03",
    "name": "Prune et Indigo",
    "isPure": false,
    "stats": [
      {
        "value": "70",
        "label": "Chance"
      },
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "45",
        "label": "Résistances Critiques"
      }
    ],
    "parents": [
      "vk:401",
      "vk:002"
    ]
  },
  {
    "id": "vk:504",
    "species": "volkorne",
    "gen": 6,
    "genCode": 5,
    "num": "04",
    "name": "Prune et Ébène",
    "isPure": false,
    "stats": [
      {
        "value": "70",
        "label": "Agilité"
      },
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "45",
        "label": "Résistances Critiques"
      }
    ],
    "parents": [
      "vk:401",
      "vk:001"
    ]
  },
  {
    "id": "vk:505",
    "species": "volkorne",
    "gen": 6,
    "genCode": 5,
    "num": "05",
    "name": "Prune et Amande",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "45",
        "label": "Résistances Critiques"
      },
      {
        "value": "70",
        "label": "Résistances Poussée"
      }
    ],
    "parents": [
      "vk:401",
      "vk:202"
    ]
  },
  {
    "id": "vk:506",
    "species": "volkorne",
    "gen": 6,
    "genCode": 5,
    "num": "06",
    "name": "Prune et Roux",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "45",
        "label": "Résistances Critiques"
      },
      {
        "value": "50",
        "label": "Dommages Poussée"
      }
    ],
    "parents": [
      "vk:401",
      "vk:201"
    ]
  },
  {
    "id": "vk:507",
    "species": "volkorne",
    "gen": 6,
    "genCode": 5,
    "num": "07",
    "name": "Prune et Ivoire",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "30",
        "label": "Retrait PA"
      },
      {
        "value": "45",
        "label": "Résistances Critiques"
      }
    ],
    "parents": [
      "vk:401",
      "vk:203"
    ]
  },
  {
    "id": "vk:508",
    "species": "volkorne",
    "gen": 6,
    "genCode": 5,
    "num": "08",
    "name": "Prune et Turquoise",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "30",
        "label": "Retrait PM"
      },
      {
        "value": "45",
        "label": "Résistances Critiques"
      }
    ],
    "parents": [
      "vk:401",
      "vk:204"
    ]
  },
  {
    "id": "vk:509",
    "species": "volkorne",
    "gen": 6,
    "genCode": 5,
    "num": "09",
    "name": "Prune et Émeraude",
    "isPure": false,
    "stats": [
      {
        "value": "7%",
        "label": "Critique"
      },
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "45",
        "label": "Résistances Critiques"
      }
    ],
    "parents": [
      "vk:401",
      "vk:402"
    ]
  },
  {
    "id": "vk:510",
    "species": "volkorne",
    "gen": 6,
    "genCode": 5,
    "num": "10",
    "name": "Émeraude et Pourpre",
    "isPure": false,
    "stats": [
      {
        "value": "70",
        "label": "Force"
      },
      {
        "value": "7%",
        "label": "Critique"
      },
      {
        "value": "1",
        "label": "PA"
      }
    ],
    "parents": [
      "vk:402",
      "vk:003"
    ]
  },
  {
    "id": "vk:511",
    "species": "volkorne",
    "gen": 6,
    "genCode": 5,
    "num": "11",
    "name": "Émeraude et Orchidée",
    "isPure": false,
    "stats": [
      {
        "value": "70",
        "label": "Intelligence"
      },
      {
        "value": "7%",
        "label": "Critique"
      },
      {
        "value": "1",
        "label": "PA"
      }
    ],
    "parents": [
      "vk:402",
      "vk:004"
    ]
  },
  {
    "id": "vk:512",
    "species": "volkorne",
    "gen": 6,
    "genCode": 5,
    "num": "12",
    "name": "Émeraude et Indigo",
    "isPure": false,
    "stats": [
      {
        "value": "70",
        "label": "Chance"
      },
      {
        "value": "7%",
        "label": "Critique"
      },
      {
        "value": "1",
        "label": "PA"
      }
    ],
    "parents": [
      "vk:402",
      "vk:002"
    ]
  },
  {
    "id": "vk:513",
    "species": "volkorne",
    "gen": 6,
    "genCode": 5,
    "num": "13",
    "name": "Émeraude et Ébène",
    "isPure": false,
    "stats": [
      {
        "value": "70",
        "label": "Agilité"
      },
      {
        "value": "7%",
        "label": "Critique"
      },
      {
        "value": "1",
        "label": "PA"
      }
    ],
    "parents": [
      "vk:402",
      "vk:001"
    ]
  },
  {
    "id": "vk:514",
    "species": "volkorne",
    "gen": 6,
    "genCode": 5,
    "num": "14",
    "name": "Émeraude et Amande",
    "isPure": false,
    "stats": [
      {
        "value": "7%",
        "label": "Critique"
      },
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "70",
        "label": "Résistances Poussée"
      }
    ],
    "parents": [
      "vk:402",
      "vk:202"
    ]
  },
  {
    "id": "vk:515",
    "species": "volkorne",
    "gen": 6,
    "genCode": 5,
    "num": "15",
    "name": "Émeraude et Roux",
    "isPure": false,
    "stats": [
      {
        "value": "7%",
        "label": "Critique"
      },
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "50",
        "label": "Dommages Poussée"
      }
    ],
    "parents": [
      "vk:402",
      "vk:201"
    ]
  },
  {
    "id": "vk:516",
    "species": "volkorne",
    "gen": 6,
    "genCode": 5,
    "num": "16",
    "name": "Émeraude et Ivoire",
    "isPure": false,
    "stats": [
      {
        "value": "7%",
        "label": "Critique"
      },
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "30",
        "label": "Retrait PA"
      }
    ],
    "parents": [
      "vk:402",
      "vk:203"
    ]
  },
  {
    "id": "vk:517",
    "species": "volkorne",
    "gen": 6,
    "genCode": 5,
    "num": "17",
    "name": "Émeraude et Turquoise",
    "isPure": false,
    "stats": [
      {
        "value": "7%",
        "label": "Critique"
      },
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "30",
        "label": "Retrait PM"
      }
    ],
    "parents": [
      "vk:402",
      "vk:204"
    ]
  },
  {
    "id": "vk:601",
    "species": "volkorne",
    "gen": 7,
    "genCode": 6,
    "num": "01",
    "name": "Doré",
    "isPure": true,
    "stats": [
      {
        "value": "250",
        "label": "Vitalité"
      },
      {
        "value": "1",
        "label": "PA"
      }
    ],
    "parents": [
      "vk:501",
      "vk:515"
    ],
    "altParents": [
      [
        "vk:502",
        "vk:517"
      ],
      [
        "vk:503",
        "vk:516"
      ],
      [
        "vk:504",
        "vk:514"
      ],
      [
        "vk:505",
        "vk:513"
      ],
      [
        "vk:508",
        "vk:511"
      ],
      [
        "vk:506",
        "vk:510"
      ],
      [
        "vk:507",
        "vk:512"
      ]
    ]
  },
  {
    "id": "vk:701",
    "species": "volkorne",
    "gen": 8,
    "genCode": 7,
    "num": "01",
    "name": "Doré et Pourpre",
    "isPure": false,
    "stats": [
      {
        "value": "200",
        "label": "Vitalité"
      },
      {
        "value": "70",
        "label": "Force"
      },
      {
        "value": "1",
        "label": "PA"
      }
    ],
    "parents": [
      "vk:601",
      "vk:003"
    ]
  },
  {
    "id": "vk:702",
    "species": "volkorne",
    "gen": 8,
    "genCode": 7,
    "num": "02",
    "name": "Doré et Orchidée",
    "isPure": false,
    "stats": [
      {
        "value": "200",
        "label": "Vitalité"
      },
      {
        "value": "70",
        "label": "Intelligence"
      },
      {
        "value": "1",
        "label": "PA"
      }
    ],
    "parents": [
      "vk:601",
      "vk:004"
    ]
  },
  {
    "id": "vk:703",
    "species": "volkorne",
    "gen": 8,
    "genCode": 7,
    "num": "03",
    "name": "Doré et Indigo",
    "isPure": false,
    "stats": [
      {
        "value": "200",
        "label": "Vitalité"
      },
      {
        "value": "70",
        "label": "Chance"
      },
      {
        "value": "1",
        "label": "PA"
      }
    ],
    "parents": [
      "vk:601",
      "vk:002"
    ]
  },
  {
    "id": "vk:704",
    "species": "volkorne",
    "gen": 8,
    "genCode": 7,
    "num": "04",
    "name": "Doré et Ébène",
    "isPure": false,
    "stats": [
      {
        "value": "200",
        "label": "Vitalité"
      },
      {
        "value": "70",
        "label": "Agilité"
      },
      {
        "value": "1",
        "label": "PA"
      }
    ],
    "parents": [
      "vk:601",
      "vk:001"
    ]
  },
  {
    "id": "vk:705",
    "species": "volkorne",
    "gen": 8,
    "genCode": 7,
    "num": "05",
    "name": "Doré et Roux",
    "isPure": false,
    "stats": [
      {
        "value": "200",
        "label": "Vitalité"
      },
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "50",
        "label": "Dommages Poussée"
      }
    ],
    "parents": [
      "vk:601",
      "vk:201"
    ]
  },
  {
    "id": "vk:706",
    "species": "volkorne",
    "gen": 8,
    "genCode": 7,
    "num": "06",
    "name": "Doré et Amande",
    "isPure": false,
    "stats": [
      {
        "value": "200",
        "label": "Vitalité"
      },
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "70",
        "label": "Résistances Poussée"
      }
    ],
    "parents": [
      "vk:601",
      "vk:202"
    ]
  },
  {
    "id": "vk:707",
    "species": "volkorne",
    "gen": 8,
    "genCode": 7,
    "num": "07",
    "name": "Doré et Ivoire",
    "isPure": false,
    "stats": [
      {
        "value": "200",
        "label": "Vitalité"
      },
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "30",
        "label": "Retrait PA"
      }
    ],
    "parents": [
      "vk:601",
      "vk:203"
    ]
  },
  {
    "id": "vk:708",
    "species": "volkorne",
    "gen": 8,
    "genCode": 7,
    "num": "08",
    "name": "Doré et Turquoise",
    "isPure": false,
    "stats": [
      {
        "value": "200",
        "label": "Vitalité"
      },
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "30",
        "label": "Retrait PM"
      }
    ],
    "parents": [
      "vk:601",
      "vk:204"
    ]
  },
  {
    "id": "vk:709",
    "species": "volkorne",
    "gen": 8,
    "genCode": 7,
    "num": "09",
    "name": "Doré et Prune",
    "isPure": false,
    "stats": [
      {
        "value": "200",
        "label": "Vitalité"
      },
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "45",
        "label": "Résistances Critiques"
      }
    ],
    "parents": [
      "vk:601",
      "vk:401"
    ]
  },
  {
    "id": "vk:710",
    "species": "volkorne",
    "gen": 8,
    "genCode": 7,
    "num": "10",
    "name": "Doré et Émeraude",
    "isPure": false,
    "stats": [
      {
        "value": "200",
        "label": "Vitalité"
      },
      {
        "value": "7%",
        "label": "Critique"
      },
      {
        "value": "1",
        "label": "PA"
      }
    ],
    "parents": [
      "vk:601",
      "vk:402"
    ]
  },
  {
    "id": "vk:801",
    "species": "volkorne",
    "gen": 9,
    "genCode": 8,
    "num": "01",
    "name": "Jade",
    "isPure": true,
    "stats": [
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "14%",
        "label": "Résistance Terre"
      }
    ],
    "parents": [
      "vk:701",
      "vk:509"
    ],
    "altParents": [
      [
        "vk:709",
        "vk:705"
      ]
    ]
  },
  {
    "id": "vk:802",
    "species": "volkorne",
    "gen": 9,
    "genCode": 8,
    "num": "02",
    "name": "Rubis",
    "isPure": true,
    "stats": [
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "14%",
        "label": "Résistance Feu"
      }
    ],
    "parents": [
      "vk:702",
      "vk:509"
    ],
    "altParents": [
      [
        "vk:709",
        "vk:706"
      ]
    ]
  },
  {
    "id": "vk:803",
    "species": "volkorne",
    "gen": 9,
    "genCode": 8,
    "num": "03",
    "name": "Saphir",
    "isPure": true,
    "stats": [
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "14%",
        "label": "Résistance Eau"
      }
    ],
    "parents": [
      "vk:703",
      "vk:509"
    ],
    "altParents": [
      [
        "vk:710",
        "vk:708"
      ]
    ]
  },
  {
    "id": "vk:804",
    "species": "volkorne",
    "gen": 9,
    "genCode": 8,
    "num": "04",
    "name": "Améthyste",
    "isPure": true,
    "stats": [
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "14%",
        "label": "Résistance Air"
      }
    ],
    "parents": [
      "vk:704",
      "vk:509"
    ],
    "altParents": [
      [
        "vk:710",
        "vk:707"
      ]
    ]
  },
  {
    "id": "vk:901",
    "species": "volkorne",
    "gen": 10,
    "genCode": 9,
    "num": "01",
    "name": "Jade et Pourpre",
    "isPure": false,
    "stats": [
      {
        "value": "70",
        "label": "Force"
      },
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "8%",
        "label": "Résistance Terre"
      }
    ],
    "parents": [
      "vk:801",
      "vk:003"
    ]
  },
  {
    "id": "vk:902",
    "species": "volkorne",
    "gen": 10,
    "genCode": 9,
    "num": "02",
    "name": "Jade et Orchidée",
    "isPure": false,
    "stats": [
      {
        "value": "70",
        "label": "Intelligence"
      },
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "8%",
        "label": "Résistance Terre"
      }
    ],
    "parents": [
      "vk:801",
      "vk:004"
    ]
  },
  {
    "id": "vk:903",
    "species": "volkorne",
    "gen": 10,
    "genCode": 9,
    "num": "03",
    "name": "Jade et Indigo",
    "isPure": false,
    "stats": [
      {
        "value": "70",
        "label": "Chance"
      },
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "8%",
        "label": "Résistance Terre"
      }
    ],
    "parents": [
      "vk:801",
      "vk:002"
    ]
  },
  {
    "id": "vk:904",
    "species": "volkorne",
    "gen": 10,
    "genCode": 9,
    "num": "04",
    "name": "Jade et Ébène",
    "isPure": false,
    "stats": [
      {
        "value": "70",
        "label": "Agilité"
      },
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "8%",
        "label": "Résistance Terre"
      }
    ],
    "parents": [
      "vk:801",
      "vk:001"
    ]
  },
  {
    "id": "vk:905",
    "species": "volkorne",
    "gen": 10,
    "genCode": 9,
    "num": "05",
    "name": "Jade et Amande",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "8%",
        "label": "Résistance Terre"
      },
      {
        "value": "70",
        "label": "Résistances Poussée"
      }
    ],
    "parents": [
      "vk:801",
      "vk:202"
    ]
  },
  {
    "id": "vk:906",
    "species": "volkorne",
    "gen": 10,
    "genCode": 9,
    "num": "06",
    "name": "Jade et Roux",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "8%",
        "label": "Résistance Terre"
      },
      {
        "value": "50",
        "label": "Dommages Poussée"
      }
    ],
    "parents": [
      "vk:801",
      "vk:201"
    ]
  },
  {
    "id": "vk:907",
    "species": "volkorne",
    "gen": 10,
    "genCode": 9,
    "num": "07",
    "name": "Jade et Ivoire",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "8%",
        "label": "Résistance Terre"
      },
      {
        "value": "30",
        "label": "Retrait PA"
      }
    ],
    "parents": [
      "vk:801",
      "vk:203"
    ]
  },
  {
    "id": "vk:908",
    "species": "volkorne",
    "gen": 10,
    "genCode": 9,
    "num": "08",
    "name": "Jade et Turquoise",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "8%",
        "label": "Résistance Terre"
      },
      {
        "value": "30",
        "label": "Retrait PM"
      }
    ],
    "parents": [
      "vk:801",
      "vk:204"
    ]
  },
  {
    "id": "vk:909",
    "species": "volkorne",
    "gen": 10,
    "genCode": 9,
    "num": "09",
    "name": "Jade et Prune",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "8%",
        "label": "Résistance Terre"
      },
      {
        "value": "45",
        "label": "Résistances Critiques"
      }
    ],
    "parents": [
      "vk:801",
      "vk:401"
    ]
  },
  {
    "id": "vk:910",
    "species": "volkorne",
    "gen": 10,
    "genCode": 9,
    "num": "10",
    "name": "Jade et Émeraude",
    "isPure": false,
    "stats": [
      {
        "value": "7%",
        "label": "Critique"
      },
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "8%",
        "label": "Résistance Terre"
      }
    ],
    "parents": [
      "vk:801",
      "vk:402"
    ]
  },
  {
    "id": "vk:911",
    "species": "volkorne",
    "gen": 10,
    "genCode": 9,
    "num": "11",
    "name": "Jade et Doré",
    "isPure": false,
    "stats": [
      {
        "value": "200",
        "label": "Vitalité"
      },
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "8%",
        "label": "Résistance Terre"
      }
    ],
    "parents": [
      "vk:801",
      "vk:601"
    ]
  },
  {
    "id": "vk:912",
    "species": "volkorne",
    "gen": 10,
    "genCode": 9,
    "num": "12",
    "name": "Jade et Rubis",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "8%",
        "label": "Résistance Terre"
      },
      {
        "value": "8%",
        "label": "Résistance Feu"
      }
    ],
    "parents": [
      "vk:801",
      "vk:802"
    ]
  },
  {
    "id": "vk:913",
    "species": "volkorne",
    "gen": 10,
    "genCode": 9,
    "num": "13",
    "name": "Jade et Saphir",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "8%",
        "label": "Résistance Terre"
      },
      {
        "value": "8%",
        "label": "Résistance Eau"
      }
    ],
    "parents": [
      "vk:801",
      "vk:803"
    ]
  },
  {
    "id": "vk:914",
    "species": "volkorne",
    "gen": 10,
    "genCode": 9,
    "num": "14",
    "name": "Jade et Améthyste",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "8%",
        "label": "Résistance Terre"
      },
      {
        "value": "8%",
        "label": "Résistance Air"
      }
    ],
    "parents": [
      "vk:801",
      "vk:804"
    ]
  },
  {
    "id": "vk:915",
    "species": "volkorne",
    "gen": 10,
    "genCode": 9,
    "num": "15",
    "name": "Rubis et Pourpre",
    "isPure": false,
    "stats": [
      {
        "value": "70",
        "label": "Force"
      },
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "8%",
        "label": "Résistance Feu"
      }
    ],
    "parents": [
      "vk:802",
      "vk:003"
    ]
  },
  {
    "id": "vk:916",
    "species": "volkorne",
    "gen": 10,
    "genCode": 9,
    "num": "16",
    "name": "Rubis et Orchidée",
    "isPure": false,
    "stats": [
      {
        "value": "70",
        "label": "Intelligence"
      },
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "8%",
        "label": "Résistance Feu"
      }
    ],
    "parents": [
      "vk:802",
      "vk:004"
    ]
  },
  {
    "id": "vk:917",
    "species": "volkorne",
    "gen": 10,
    "genCode": 9,
    "num": "17",
    "name": "Rubis et Indigo",
    "isPure": false,
    "stats": [
      {
        "value": "70",
        "label": "Chance"
      },
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "8%",
        "label": "Résistance Feu"
      }
    ],
    "parents": [
      "vk:802",
      "vk:002"
    ]
  },
  {
    "id": "vk:918",
    "species": "volkorne",
    "gen": 10,
    "genCode": 9,
    "num": "18",
    "name": "Rubis et Ébène",
    "isPure": false,
    "stats": [
      {
        "value": "70",
        "label": "Agilité"
      },
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "8%",
        "label": "Résistance Feu"
      }
    ],
    "parents": [
      "vk:802",
      "vk:001"
    ]
  },
  {
    "id": "vk:919",
    "species": "volkorne",
    "gen": 10,
    "genCode": 9,
    "num": "19",
    "name": "Rubis et Amande",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "8%",
        "label": "Résistance Feu"
      },
      {
        "value": "70",
        "label": "Résistances Poussée"
      }
    ],
    "parents": [
      "vk:802",
      "vk:202"
    ]
  },
  {
    "id": "vk:920",
    "species": "volkorne",
    "gen": 10,
    "genCode": 9,
    "num": "20",
    "name": "Rubis et Roux",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "8%",
        "label": "Résistance Feu"
      },
      {
        "value": "50",
        "label": "Dommages Poussée"
      }
    ],
    "parents": [
      "vk:802",
      "vk:201"
    ]
  },
  {
    "id": "vk:921",
    "species": "volkorne",
    "gen": 10,
    "genCode": 9,
    "num": "21",
    "name": "Rubis et Ivoire",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "8%",
        "label": "Résistance Feu"
      },
      {
        "value": "30",
        "label": "Retrait PA"
      }
    ],
    "parents": [
      "vk:802",
      "vk:203"
    ]
  },
  {
    "id": "vk:922",
    "species": "volkorne",
    "gen": 10,
    "genCode": 9,
    "num": "22",
    "name": "Rubis et Turquoise",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "8%",
        "label": "Résistance Feu"
      },
      {
        "value": "30",
        "label": "Retrait PM"
      }
    ],
    "parents": [
      "vk:802",
      "vk:204"
    ]
  },
  {
    "id": "vk:923",
    "species": "volkorne",
    "gen": 10,
    "genCode": 9,
    "num": "23",
    "name": "Rubis et Prune",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "8%",
        "label": "Résistance Feu"
      },
      {
        "value": "45",
        "label": "Résistances Critiques"
      }
    ],
    "parents": [
      "vk:802",
      "vk:401"
    ]
  },
  {
    "id": "vk:924",
    "species": "volkorne",
    "gen": 10,
    "genCode": 9,
    "num": "24",
    "name": "Rubis et Émeraude",
    "isPure": false,
    "stats": [
      {
        "value": "7%",
        "label": "Critique"
      },
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "8%",
        "label": "Résistance Feu"
      }
    ],
    "parents": [
      "vk:802",
      "vk:402"
    ]
  },
  {
    "id": "vk:925",
    "species": "volkorne",
    "gen": 10,
    "genCode": 9,
    "num": "25",
    "name": "Rubis et Doré",
    "isPure": false,
    "stats": [
      {
        "value": "200",
        "label": "Vitalité"
      },
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "8%",
        "label": "Résistance Feu"
      }
    ],
    "parents": [
      "vk:802",
      "vk:601"
    ]
  },
  {
    "id": "vk:926",
    "species": "volkorne",
    "gen": 10,
    "genCode": 9,
    "num": "26",
    "name": "Rubis et Saphir",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "8%",
        "label": "Résistance Feu"
      },
      {
        "value": "8%",
        "label": "Résistance Eau"
      }
    ],
    "parents": [
      "vk:802",
      "vk:803"
    ]
  },
  {
    "id": "vk:927",
    "species": "volkorne",
    "gen": 10,
    "genCode": 9,
    "num": "27",
    "name": "Rubis et Améthyste",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "8%",
        "label": "Résistance Feu"
      },
      {
        "value": "8%",
        "label": "Résistance Air"
      }
    ],
    "parents": [
      "vk:802",
      "vk:804"
    ]
  },
  {
    "id": "vk:928",
    "species": "volkorne",
    "gen": 10,
    "genCode": 9,
    "num": "28",
    "name": "Saphir et Pourpre",
    "isPure": false,
    "stats": [
      {
        "value": "70",
        "label": "Force"
      },
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "8%",
        "label": "Résistance Eau"
      }
    ],
    "parents": [
      "vk:803",
      "vk:003"
    ]
  },
  {
    "id": "vk:929",
    "species": "volkorne",
    "gen": 10,
    "genCode": 9,
    "num": "29",
    "name": "Saphir et Orchidée",
    "isPure": false,
    "stats": [
      {
        "value": "70",
        "label": "Intelligence"
      },
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "8%",
        "label": "Résistance Eau"
      }
    ],
    "parents": [
      "vk:803",
      "vk:004"
    ]
  },
  {
    "id": "vk:930",
    "species": "volkorne",
    "gen": 10,
    "genCode": 9,
    "num": "30",
    "name": "Saphir et Indigo",
    "isPure": false,
    "stats": [
      {
        "value": "70",
        "label": "Chance"
      },
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "8%",
        "label": "Résistance Eau"
      }
    ],
    "parents": [
      "vk:803",
      "vk:002"
    ]
  },
  {
    "id": "vk:931",
    "species": "volkorne",
    "gen": 10,
    "genCode": 9,
    "num": "31",
    "name": "Saphir et Ébène",
    "isPure": false,
    "stats": [
      {
        "value": "70",
        "label": "Agilité"
      },
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "8%",
        "label": "Résistance Eau"
      }
    ],
    "parents": [
      "vk:803",
      "vk:001"
    ]
  },
  {
    "id": "vk:932",
    "species": "volkorne",
    "gen": 10,
    "genCode": 9,
    "num": "32",
    "name": "Saphir et Amande",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "8%",
        "label": "Résistance Eau"
      },
      {
        "value": "70",
        "label": "Résistances Poussée"
      }
    ],
    "parents": [
      "vk:803",
      "vk:202"
    ]
  },
  {
    "id": "vk:933",
    "species": "volkorne",
    "gen": 10,
    "genCode": 9,
    "num": "33",
    "name": "Saphir et Roux",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "8%",
        "label": "Résistance Eau"
      },
      {
        "value": "50",
        "label": "Dommages Poussée"
      }
    ],
    "parents": [
      "vk:803",
      "vk:201"
    ]
  },
  {
    "id": "vk:934",
    "species": "volkorne",
    "gen": 10,
    "genCode": 9,
    "num": "34",
    "name": "Saphir et Ivoire",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "8%",
        "label": "Résistance Eau"
      },
      {
        "value": "30",
        "label": "Retrait PA"
      }
    ],
    "parents": [
      "vk:803",
      "vk:203"
    ]
  },
  {
    "id": "vk:935",
    "species": "volkorne",
    "gen": 10,
    "genCode": 9,
    "num": "35",
    "name": "Saphir et Turquoise",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "8%",
        "label": "Résistance Eau"
      },
      {
        "value": "30",
        "label": "Retrait PM"
      }
    ],
    "parents": [
      "vk:803",
      "vk:204"
    ]
  },
  {
    "id": "vk:936",
    "species": "volkorne",
    "gen": 10,
    "genCode": 9,
    "num": "36",
    "name": "Saphir et Prune",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "8%",
        "label": "Résistance Eau"
      },
      {
        "value": "45",
        "label": "Résistances Critiques"
      }
    ],
    "parents": [
      "vk:803",
      "vk:401"
    ]
  },
  {
    "id": "vk:937",
    "species": "volkorne",
    "gen": 10,
    "genCode": 9,
    "num": "37",
    "name": "Saphir et Émeraude",
    "isPure": false,
    "stats": [
      {
        "value": "7%",
        "label": "Critique"
      },
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "8%",
        "label": "Résistance Eau"
      }
    ],
    "parents": [
      "vk:803",
      "vk:402"
    ]
  },
  {
    "id": "vk:938",
    "species": "volkorne",
    "gen": 10,
    "genCode": 9,
    "num": "38",
    "name": "Saphir et Doré",
    "isPure": false,
    "stats": [
      {
        "value": "200",
        "label": "Vitalité"
      },
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "8%",
        "label": "Résistance Eau"
      }
    ],
    "parents": [
      "vk:803",
      "vk:601"
    ]
  },
  {
    "id": "vk:939",
    "species": "volkorne",
    "gen": 10,
    "genCode": 9,
    "num": "39",
    "name": "Saphir et Améthyste",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "8%",
        "label": "Résistance Eau"
      },
      {
        "value": "8%",
        "label": "Résistance Air"
      }
    ],
    "parents": [
      "vk:803",
      "vk:804"
    ]
  },
  {
    "id": "vk:940",
    "species": "volkorne",
    "gen": 10,
    "genCode": 9,
    "num": "40",
    "name": "Améthyste et Pourpre",
    "isPure": false,
    "stats": [
      {
        "value": "70",
        "label": "Force"
      },
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "8%",
        "label": "Résistance Air"
      }
    ],
    "parents": [
      "vk:804",
      "vk:003"
    ]
  },
  {
    "id": "vk:941",
    "species": "volkorne",
    "gen": 10,
    "genCode": 9,
    "num": "41",
    "name": "Améthyste et Orchidée",
    "isPure": false,
    "stats": [
      {
        "value": "70",
        "label": "Intelligence"
      },
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "8%",
        "label": "Résistance Air"
      }
    ],
    "parents": [
      "vk:804",
      "vk:004"
    ]
  },
  {
    "id": "vk:942",
    "species": "volkorne",
    "gen": 10,
    "genCode": 9,
    "num": "42",
    "name": "Améthyste et Indigo",
    "isPure": false,
    "stats": [
      {
        "value": "70",
        "label": "Chance"
      },
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "8%",
        "label": "Résistance Air"
      }
    ],
    "parents": [
      "vk:804",
      "vk:002"
    ]
  },
  {
    "id": "vk:943",
    "species": "volkorne",
    "gen": 10,
    "genCode": 9,
    "num": "43",
    "name": "Améthyste et Ébène",
    "isPure": false,
    "stats": [
      {
        "value": "70",
        "label": "Agilité"
      },
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "8%",
        "label": "Résistance Air"
      }
    ],
    "parents": [
      "vk:804",
      "vk:001"
    ]
  },
  {
    "id": "vk:944",
    "species": "volkorne",
    "gen": 10,
    "genCode": 9,
    "num": "44",
    "name": "Améthyste et Amande",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "8%",
        "label": "Résistance Air"
      },
      {
        "value": "70",
        "label": "Résistances Poussée"
      }
    ],
    "parents": [
      "vk:804",
      "vk:202"
    ]
  },
  {
    "id": "vk:945",
    "species": "volkorne",
    "gen": 10,
    "genCode": 9,
    "num": "45",
    "name": "Améthyste et Roux",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "8%",
        "label": "Résistance Air"
      },
      {
        "value": "50",
        "label": "Dommages Poussée"
      }
    ],
    "parents": [
      "vk:804",
      "vk:201"
    ]
  },
  {
    "id": "vk:946",
    "species": "volkorne",
    "gen": 10,
    "genCode": 9,
    "num": "46",
    "name": "Améthyste et Ivoire",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "8%",
        "label": "Résistance Air"
      },
      {
        "value": "30",
        "label": "Retrait PA"
      }
    ],
    "parents": [
      "vk:804",
      "vk:203"
    ]
  },
  {
    "id": "vk:947",
    "species": "volkorne",
    "gen": 10,
    "genCode": 9,
    "num": "47",
    "name": "Améthyste et Turquoise",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "8%",
        "label": "Résistance Air"
      },
      {
        "value": "30",
        "label": "Retrait PM"
      }
    ],
    "parents": [
      "vk:804",
      "vk:204"
    ]
  },
  {
    "id": "vk:948",
    "species": "volkorne",
    "gen": 10,
    "genCode": 9,
    "num": "48",
    "name": "Améthyste et Prune",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "8%",
        "label": "Résistance Air"
      },
      {
        "value": "45",
        "label": "Résistances Critiques"
      }
    ],
    "parents": [
      "vk:804",
      "vk:401"
    ]
  },
  {
    "id": "vk:949",
    "species": "volkorne",
    "gen": 10,
    "genCode": 9,
    "num": "49",
    "name": "Améthyste et Émeraude",
    "isPure": false,
    "stats": [
      {
        "value": "7%",
        "label": "Critique"
      },
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "8%",
        "label": "Résistance Air"
      }
    ],
    "parents": [
      "vk:804",
      "vk:402"
    ]
  },
  {
    "id": "vk:950",
    "species": "volkorne",
    "gen": 10,
    "genCode": 9,
    "num": "50",
    "name": "Améthyste et Doré",
    "isPure": false,
    "stats": [
      {
        "value": "200",
        "label": "Vitalité"
      },
      {
        "value": "1",
        "label": "PA"
      },
      {
        "value": "8%",
        "label": "Résistance Air"
      }
    ],
    "parents": [
      "vk:804",
      "vk:601"
    ]
  }
];
