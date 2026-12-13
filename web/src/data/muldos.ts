import type { MountDefinition } from '../core/types';

export const MULDOS: MountDefinition[] = [
  {
    "id": "ml:001",
    "species": "muldo",
    "gen": 1,
    "genCode": 0,
    "num": "01",
    "name": "Ébène",
    "isPure": true,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "18%",
        "label": "Résistance Air"
      }
    ]
  },
  {
    "id": "ml:002",
    "species": "muldo",
    "gen": 1,
    "genCode": 0,
    "num": "02",
    "name": "Indigo",
    "isPure": true,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "18%",
        "label": "Résistance Eau"
      }
    ]
  },
  {
    "id": "ml:003",
    "species": "muldo",
    "gen": 1,
    "genCode": 0,
    "num": "03",
    "name": "Pourpre",
    "isPure": true,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "18%",
        "label": "Résistance Terre"
      }
    ]
  },
  {
    "id": "ml:004",
    "species": "muldo",
    "gen": 1,
    "genCode": 0,
    "num": "04",
    "name": "Orchidée",
    "isPure": true,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "18%",
        "label": "Résistance Feu"
      }
    ]
  },
  {
    "id": "ml:005",
    "species": "muldo",
    "gen": 1,
    "genCode": 0,
    "num": "05",
    "name": "Doré",
    "isPure": true,
    "stats": [
      {
        "value": "70",
        "label": "Puissance"
      },
      {
        "value": "1",
        "label": "PM"
      }
    ]
  },
  {
    "id": "ml:101",
    "species": "muldo",
    "gen": 2,
    "genCode": 1,
    "num": "01",
    "name": "Doré et Pourpre",
    "isPure": false,
    "stats": [
      {
        "value": "60",
        "label": "Puissance"
      },
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "10%",
        "label": "Résistance Terre"
      }
    ],
    "parents": [
      "ml:005",
      "ml:003"
    ]
  },
  {
    "id": "ml:102",
    "species": "muldo",
    "gen": 2,
    "genCode": 1,
    "num": "02",
    "name": "Indigo et Pourpre",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "10%",
        "label": "Résistance Terre"
      },
      {
        "value": "10%",
        "label": "Résistance Eau"
      }
    ],
    "parents": [
      "ml:002",
      "ml:003"
    ]
  },
  {
    "id": "ml:103",
    "species": "muldo",
    "gen": 2,
    "genCode": 1,
    "num": "03",
    "name": "Ébène et Pourpre",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "10%",
        "label": "Résistance Terre"
      },
      {
        "value": "10%",
        "label": "Résistance Air"
      }
    ],
    "parents": [
      "ml:001",
      "ml:003"
    ]
  },
  {
    "id": "ml:104",
    "species": "muldo",
    "gen": 2,
    "genCode": 1,
    "num": "04",
    "name": "Orchidée et Pourpre",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "10%",
        "label": "Résistance Terre"
      },
      {
        "value": "10%",
        "label": "Résistance Feu"
      }
    ],
    "parents": [
      "ml:004",
      "ml:003"
    ]
  },
  {
    "id": "ml:105",
    "species": "muldo",
    "gen": 2,
    "genCode": 1,
    "num": "05",
    "name": "Doré et Orchidée",
    "isPure": false,
    "stats": [
      {
        "value": "60",
        "label": "Puissance"
      },
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "10%",
        "label": "Résistance Feu"
      }
    ],
    "parents": [
      "ml:005",
      "ml:004"
    ]
  },
  {
    "id": "ml:106",
    "species": "muldo",
    "gen": 2,
    "genCode": 1,
    "num": "06",
    "name": "Indigo et Orchidée",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "10%",
        "label": "Résistance Feu"
      },
      {
        "value": "10%",
        "label": "Résistance Eau"
      }
    ],
    "parents": [
      "ml:002",
      "ml:004"
    ]
  },
  {
    "id": "ml:107",
    "species": "muldo",
    "gen": 2,
    "genCode": 1,
    "num": "07",
    "name": "Ébène et Orchidée",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "10%",
        "label": "Résistance Feu"
      },
      {
        "value": "10%",
        "label": "Résistance Air"
      }
    ],
    "parents": [
      "ml:001",
      "ml:004"
    ]
  },
  {
    "id": "ml:108",
    "species": "muldo",
    "gen": 2,
    "genCode": 1,
    "num": "08",
    "name": "Doré et Ébène",
    "isPure": false,
    "stats": [
      {
        "value": "60",
        "label": "Puissance"
      },
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "10%",
        "label": "Résistance Air"
      }
    ],
    "parents": [
      "ml:005",
      "ml:001"
    ]
  },
  {
    "id": "ml:109",
    "species": "muldo",
    "gen": 2,
    "genCode": 1,
    "num": "09",
    "name": "Doré et Indigo",
    "isPure": false,
    "stats": [
      {
        "value": "60",
        "label": "Puissance"
      },
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "10%",
        "label": "Résistance Eau"
      }
    ],
    "parents": [
      "ml:005",
      "ml:002"
    ]
  },
  {
    "id": "ml:110",
    "species": "muldo",
    "gen": 2,
    "genCode": 1,
    "num": "10",
    "name": "Ébène et Indigo",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "10%",
        "label": "Résistance Eau"
      },
      {
        "value": "10%",
        "label": "Résistance Air"
      }
    ],
    "parents": [
      "ml:001",
      "ml:002"
    ]
  },
  {
    "id": "ml:201",
    "species": "muldo",
    "gen": 3,
    "genCode": 2,
    "num": "01",
    "name": "Roux",
    "isPure": true,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "50",
        "label": "Tacle"
      }
    ],
    "parents": [
      "ml:101",
      "ml:109"
    ],
    "altParents": [
      [
        "ml:101",
        "ml:108"
      ],
      [
        "ml:101",
        "ml:105"
      ],
      [
        "ml:105",
        "ml:109"
      ],
      [
        "ml:105",
        "ml:108"
      ],
      [
        "ml:108",
        "ml:109"
      ]
    ]
  },
  {
    "id": "ml:202",
    "species": "muldo",
    "gen": 3,
    "genCode": 2,
    "num": "02",
    "name": "Amande",
    "isPure": true,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "50",
        "label": "Fuite"
      }
    ],
    "parents": [
      "ml:102",
      "ml:107"
    ],
    "altParents": [
      [
        "ml:103",
        "ml:106"
      ],
      [
        "ml:104",
        "ml:110"
      ]
    ]
  },
  {
    "id": "ml:301",
    "species": "muldo",
    "gen": 4,
    "genCode": 3,
    "num": "01",
    "name": "Doré et Amande",
    "isPure": false,
    "stats": [
      {
        "value": "60",
        "label": "Puissance"
      },
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "40",
        "label": "Fuite"
      }
    ],
    "parents": [
      "ml:005",
      "ml:202"
    ]
  },
  {
    "id": "ml:302",
    "species": "muldo",
    "gen": 4,
    "genCode": 3,
    "num": "02",
    "name": "Ébène et Amande",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "10%",
        "label": "Résistance Air"
      },
      {
        "value": "40",
        "label": "Fuite"
      }
    ],
    "parents": [
      "ml:001",
      "ml:202"
    ]
  },
  {
    "id": "ml:303",
    "species": "muldo",
    "gen": 4,
    "genCode": 3,
    "num": "03",
    "name": "Indigo et Amande",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "10%",
        "label": "Résistance Eau"
      },
      {
        "value": "40",
        "label": "Fuite"
      }
    ],
    "parents": [
      "ml:002",
      "ml:202"
    ]
  },
  {
    "id": "ml:304",
    "species": "muldo",
    "gen": 4,
    "genCode": 3,
    "num": "04",
    "name": "Orchidée et Amande",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "10%",
        "label": "Résistance Feu"
      },
      {
        "value": "40",
        "label": "Fuite"
      }
    ],
    "parents": [
      "ml:004",
      "ml:202"
    ]
  },
  {
    "id": "ml:305",
    "species": "muldo",
    "gen": 4,
    "genCode": 3,
    "num": "05",
    "name": "Pourpre et Amande",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "10%",
        "label": "Résistance Terre"
      },
      {
        "value": "40",
        "label": "Fuite"
      }
    ],
    "parents": [
      "ml:003",
      "ml:202"
    ]
  },
  {
    "id": "ml:306",
    "species": "muldo",
    "gen": 4,
    "genCode": 3,
    "num": "06",
    "name": "Roux et Amande",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "40",
        "label": "Tacle"
      },
      {
        "value": "40",
        "label": "Fuite"
      }
    ],
    "parents": [
      "ml:201",
      "ml:202"
    ]
  },
  {
    "id": "ml:307",
    "species": "muldo",
    "gen": 4,
    "genCode": 3,
    "num": "07",
    "name": "Roux et Doré",
    "isPure": false,
    "stats": [
      {
        "value": "60",
        "label": "Puissance"
      },
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "40",
        "label": "Tacle"
      }
    ],
    "parents": [
      "ml:201",
      "ml:005"
    ]
  },
  {
    "id": "ml:308",
    "species": "muldo",
    "gen": 4,
    "genCode": 3,
    "num": "08",
    "name": "Roux et Ébène",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "10%",
        "label": "Résistance Air"
      },
      {
        "value": "40",
        "label": "Tacle"
      }
    ],
    "parents": [
      "ml:201",
      "ml:001"
    ]
  },
  {
    "id": "ml:309",
    "species": "muldo",
    "gen": 4,
    "genCode": 3,
    "num": "09",
    "name": "Roux et Indigo",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "10%",
        "label": "Résistance Eau"
      },
      {
        "value": "40",
        "label": "Tacle"
      }
    ],
    "parents": [
      "ml:201",
      "ml:002"
    ]
  },
  {
    "id": "ml:310",
    "species": "muldo",
    "gen": 4,
    "genCode": 3,
    "num": "10",
    "name": "Roux et Orchidée",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "10%",
        "label": "Résistance Feu"
      },
      {
        "value": "40",
        "label": "Tacle"
      }
    ],
    "parents": [
      "ml:201",
      "ml:004"
    ]
  },
  {
    "id": "ml:311",
    "species": "muldo",
    "gen": 4,
    "genCode": 3,
    "num": "11",
    "name": "Roux et Pourpre",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "10%",
        "label": "Résistance Terre"
      },
      {
        "value": "40",
        "label": "Tacle"
      }
    ],
    "parents": [
      "ml:201",
      "ml:003"
    ]
  },
  {
    "id": "ml:401",
    "species": "muldo",
    "gen": 5,
    "genCode": 4,
    "num": "01",
    "name": "Ivoire",
    "isPure": true,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "50",
        "label": "Esquive PA"
      }
    ],
    "parents": [
      "ml:307",
      "ml:302"
    ],
    "altParents": [
      [
        "ml:307",
        "ml:303"
      ],
      [
        "ml:307",
        "ml:304"
      ],
      [
        "ml:307",
        "ml:305"
      ],
      [
        "ml:306",
        "ml:302"
      ],
      [
        "ml:306",
        "ml:305"
      ],
      [
        "ml:306",
        "ml:303"
      ],
      [
        "ml:306",
        "ml:304"
      ]
    ]
  },
  {
    "id": "ml:402",
    "species": "muldo",
    "gen": 5,
    "genCode": 4,
    "num": "02",
    "name": "Turquoise",
    "isPure": true,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "50",
        "label": "Esquive PM"
      }
    ],
    "parents": [
      "ml:301",
      "ml:308"
    ],
    "altParents": [
      [
        "ml:301",
        "ml:310"
      ],
      [
        "ml:301",
        "ml:311"
      ],
      [
        "ml:301",
        "ml:309"
      ],
      [
        "ml:306",
        "ml:308"
      ],
      [
        "ml:306",
        "ml:309"
      ],
      [
        "ml:306",
        "ml:310"
      ],
      [
        "ml:306",
        "ml:311"
      ]
    ]
  },
  {
    "id": "ml:501",
    "species": "muldo",
    "gen": 6,
    "genCode": 5,
    "num": "01",
    "name": "Pourpre et Ivoire",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "10%",
        "label": "Résistance Terre"
      },
      {
        "value": "40",
        "label": "Esquive PA"
      }
    ],
    "parents": [
      "ml:003",
      "ml:401"
    ]
  },
  {
    "id": "ml:502",
    "species": "muldo",
    "gen": 6,
    "genCode": 5,
    "num": "02",
    "name": "Orchidée et Ivoire",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "10%",
        "label": "Résistance Feu"
      },
      {
        "value": "40",
        "label": "Esquive PA"
      }
    ],
    "parents": [
      "ml:004",
      "ml:401"
    ]
  },
  {
    "id": "ml:503",
    "species": "muldo",
    "gen": 6,
    "genCode": 5,
    "num": "03",
    "name": "Indigo et Ivoire",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "10%",
        "label": "Résistance Eau"
      },
      {
        "value": "40",
        "label": "Esquive PA"
      }
    ],
    "parents": [
      "ml:002",
      "ml:401"
    ]
  },
  {
    "id": "ml:504",
    "species": "muldo",
    "gen": 6,
    "genCode": 5,
    "num": "04",
    "name": "Ébène et Ivoire",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "10%",
        "label": "Résistance Air"
      },
      {
        "value": "40",
        "label": "Esquive PA"
      }
    ],
    "parents": [
      "ml:001",
      "ml:401"
    ]
  },
  {
    "id": "ml:505",
    "species": "muldo",
    "gen": 6,
    "genCode": 5,
    "num": "05",
    "name": "Doré et Ivoire",
    "isPure": false,
    "stats": [
      {
        "value": "60",
        "label": "Puissance"
      },
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "40",
        "label": "Esquive PA"
      }
    ],
    "parents": [
      "ml:005",
      "ml:401"
    ]
  },
  {
    "id": "ml:506",
    "species": "muldo",
    "gen": 6,
    "genCode": 5,
    "num": "06",
    "name": "Roux et Ivoire",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "40",
        "label": "Tacle"
      },
      {
        "value": "40",
        "label": "Esquive PA"
      }
    ],
    "parents": [
      "ml:201",
      "ml:401"
    ]
  },
  {
    "id": "ml:507",
    "species": "muldo",
    "gen": 6,
    "genCode": 5,
    "num": "07",
    "name": "Amande et Ivoire",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "40",
        "label": "Fuite"
      },
      {
        "value": "40",
        "label": "Esquive PA"
      }
    ],
    "parents": [
      "ml:202",
      "ml:401"
    ]
  },
  {
    "id": "ml:508",
    "species": "muldo",
    "gen": 6,
    "genCode": 5,
    "num": "08",
    "name": "Turquoise et Ivoire",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "40",
        "label": "Esquive PA"
      },
      {
        "value": "40",
        "label": "Esquive PM"
      }
    ],
    "parents": [
      "ml:402",
      "ml:401"
    ]
  },
  {
    "id": "ml:509",
    "species": "muldo",
    "gen": 6,
    "genCode": 5,
    "num": "09",
    "name": "Turquoise et Pourpre",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "10%",
        "label": "Résistance Terre"
      },
      {
        "value": "40",
        "label": "Esquive PM"
      }
    ],
    "parents": [
      "ml:402",
      "ml:003"
    ]
  },
  {
    "id": "ml:510",
    "species": "muldo",
    "gen": 6,
    "genCode": 5,
    "num": "10",
    "name": "Turquoise et Orchidée",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "10%",
        "label": "Résistance Feu"
      },
      {
        "value": "40",
        "label": "Esquive PM"
      }
    ],
    "parents": [
      "ml:402",
      "ml:004"
    ]
  },
  {
    "id": "ml:511",
    "species": "muldo",
    "gen": 6,
    "genCode": 5,
    "num": "11",
    "name": "Turquoise et Indigo",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "10%",
        "label": "Résistance Eau"
      },
      {
        "value": "40",
        "label": "Esquive PM"
      }
    ],
    "parents": [
      "ml:402",
      "ml:002"
    ]
  },
  {
    "id": "ml:512",
    "species": "muldo",
    "gen": 6,
    "genCode": 5,
    "num": "12",
    "name": "Turquoise et Ébène",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "10%",
        "label": "Résistance Air"
      },
      {
        "value": "40",
        "label": "Esquive PM"
      }
    ],
    "parents": [
      "ml:402",
      "ml:001"
    ]
  },
  {
    "id": "ml:513",
    "species": "muldo",
    "gen": 6,
    "genCode": 5,
    "num": "13",
    "name": "Turquoise et Roux",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "40",
        "label": "Tacle"
      },
      {
        "value": "40",
        "label": "Esquive PM"
      }
    ],
    "parents": [
      "ml:402",
      "ml:201"
    ]
  },
  {
    "id": "ml:514",
    "species": "muldo",
    "gen": 6,
    "genCode": 5,
    "num": "14",
    "name": "Turquoise et Amande",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "40",
        "label": "Fuite"
      },
      {
        "value": "40",
        "label": "Esquive PM"
      }
    ],
    "parents": [
      "ml:402",
      "ml:202"
    ]
  },
  {
    "id": "ml:515",
    "species": "muldo",
    "gen": 6,
    "genCode": 5,
    "num": "15",
    "name": "Turquoise et Doré",
    "isPure": false,
    "stats": [
      {
        "value": "60",
        "label": "Puissance"
      },
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "40",
        "label": "Esquive PM"
      }
    ],
    "parents": [
      "ml:402",
      "ml:005"
    ]
  },
  {
    "id": "ml:601",
    "species": "muldo",
    "gen": 7,
    "genCode": 6,
    "num": "01",
    "name": "Prune",
    "isPure": true,
    "stats": [
      {
        "value": "12%",
        "label": "Critique"
      },
      {
        "value": "1",
        "label": "PM"
      }
    ],
    "parents": [
      "ml:504",
      "ml:509"
    ],
    "altParents": [
      [
        "ml:503",
        "ml:510"
      ],
      [
        "ml:502",
        "ml:511"
      ],
      [
        "ml:501",
        "ml:512"
      ]
    ]
  },
  {
    "id": "ml:602",
    "species": "muldo",
    "gen": 7,
    "genCode": 6,
    "num": "02",
    "name": "Émeraude",
    "isPure": true,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "40",
        "label": "Dommages Critiques"
      }
    ],
    "parents": [
      "ml:508",
      "ml:515"
    ],
    "altParents": [
      [
        "ml:508",
        "ml:513"
      ],
      [
        "ml:508",
        "ml:507"
      ],
      [
        "ml:508",
        "ml:505"
      ],
      [
        "ml:508",
        "ml:514"
      ],
      [
        "ml:514",
        "ml:506"
      ],
      [
        "ml:514",
        "ml:505"
      ],
      [
        "ml:505",
        "ml:513"
      ]
    ]
  },
  {
    "id": "ml:701",
    "species": "muldo",
    "gen": 8,
    "genCode": 7,
    "num": "01",
    "name": "Prune et Pourpre",
    "isPure": false,
    "stats": [
      {
        "value": "8%",
        "label": "Critique"
      },
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "10%",
        "label": "Résistance Terre"
      }
    ],
    "parents": [
      "ml:601",
      "ml:003"
    ]
  },
  {
    "id": "ml:702",
    "species": "muldo",
    "gen": 8,
    "genCode": 7,
    "num": "02",
    "name": "Prune et Orchidée",
    "isPure": false,
    "stats": [
      {
        "value": "8%",
        "label": "Critique"
      },
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "10%",
        "label": "Résistance Feu"
      }
    ],
    "parents": [
      "ml:601",
      "ml:004"
    ]
  },
  {
    "id": "ml:703",
    "species": "muldo",
    "gen": 8,
    "genCode": 7,
    "num": "03",
    "name": "Prune et Indigo",
    "isPure": false,
    "stats": [
      {
        "value": "8%",
        "label": "Critique"
      },
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "10%",
        "label": "Résistance Eau"
      }
    ],
    "parents": [
      "ml:601",
      "ml:002"
    ]
  },
  {
    "id": "ml:704",
    "species": "muldo",
    "gen": 8,
    "genCode": 7,
    "num": "04",
    "name": "Prune et Ébène",
    "isPure": false,
    "stats": [
      {
        "value": "8%",
        "label": "Critique"
      },
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "10%",
        "label": "Résistance Air"
      }
    ],
    "parents": [
      "ml:601",
      "ml:001"
    ]
  },
  {
    "id": "ml:705",
    "species": "muldo",
    "gen": 8,
    "genCode": 7,
    "num": "05",
    "name": "Prune et Doré",
    "isPure": false,
    "stats": [
      {
        "value": "60",
        "label": "Puissance"
      },
      {
        "value": "8%",
        "label": "Critique"
      },
      {
        "value": "1",
        "label": "PM"
      }
    ],
    "parents": [
      "ml:601",
      "ml:005"
    ]
  },
  {
    "id": "ml:706",
    "species": "muldo",
    "gen": 8,
    "genCode": 7,
    "num": "06",
    "name": "Prune et Roux",
    "isPure": false,
    "stats": [
      {
        "value": "8%",
        "label": "Critique"
      },
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "40",
        "label": "Tacle"
      }
    ],
    "parents": [
      "ml:601",
      "ml:201"
    ]
  },
  {
    "id": "ml:707",
    "species": "muldo",
    "gen": 8,
    "genCode": 7,
    "num": "07",
    "name": "Prune et Amande",
    "isPure": false,
    "stats": [
      {
        "value": "8%",
        "label": "Critique"
      },
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "40",
        "label": "Fuite"
      }
    ],
    "parents": [
      "ml:601",
      "ml:202"
    ]
  },
  {
    "id": "ml:708",
    "species": "muldo",
    "gen": 8,
    "genCode": 7,
    "num": "08",
    "name": "Prune et Ivoire",
    "isPure": false,
    "stats": [
      {
        "value": "8%",
        "label": "Critique"
      },
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "40",
        "label": "Esquive PA"
      }
    ],
    "parents": [
      "ml:601",
      "ml:401"
    ]
  },
  {
    "id": "ml:709",
    "species": "muldo",
    "gen": 8,
    "genCode": 7,
    "num": "09",
    "name": "Prune et Turquoise",
    "isPure": false,
    "stats": [
      {
        "value": "8%",
        "label": "Critique"
      },
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "40",
        "label": "Esquive PM"
      }
    ],
    "parents": [
      "ml:601",
      "ml:402"
    ]
  },
  {
    "id": "ml:710",
    "species": "muldo",
    "gen": 8,
    "genCode": 7,
    "num": "10",
    "name": "Prune et Émeraude",
    "isPure": false,
    "stats": [
      {
        "value": "8%",
        "label": "Critique"
      },
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "30",
        "label": "Dommages Critiques"
      }
    ],
    "parents": [
      "ml:601",
      "ml:602"
    ]
  },
  {
    "id": "ml:711",
    "species": "muldo",
    "gen": 8,
    "genCode": 7,
    "num": "11",
    "name": "Pourpre et Émeraude",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "10%",
        "label": "Résistance Terre"
      },
      {
        "value": "30",
        "label": "Dommages Critiques"
      }
    ],
    "parents": [
      "ml:003",
      "ml:602"
    ]
  },
  {
    "id": "ml:712",
    "species": "muldo",
    "gen": 8,
    "genCode": 7,
    "num": "12",
    "name": "Orchidée et Émeraude",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "10%",
        "label": "Résistance Feu"
      },
      {
        "value": "30",
        "label": "Dommages Critiques"
      }
    ],
    "parents": [
      "ml:004",
      "ml:602"
    ]
  },
  {
    "id": "ml:713",
    "species": "muldo",
    "gen": 8,
    "genCode": 7,
    "num": "13",
    "name": "Indigo et Émeraude",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "10%",
        "label": "Résistance Eau"
      },
      {
        "value": "30",
        "label": "Dommages Critiques"
      }
    ],
    "parents": [
      "ml:002",
      "ml:602"
    ]
  },
  {
    "id": "ml:714",
    "species": "muldo",
    "gen": 8,
    "genCode": 7,
    "num": "14",
    "name": "Ébène et Émeraude",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "10%",
        "label": "Résistance Air"
      },
      {
        "value": "30",
        "label": "Dommages Critiques"
      }
    ],
    "parents": [
      "ml:001",
      "ml:602"
    ]
  },
  {
    "id": "ml:715",
    "species": "muldo",
    "gen": 8,
    "genCode": 7,
    "num": "15",
    "name": "Doré et Émeraude",
    "isPure": false,
    "stats": [
      {
        "value": "60",
        "label": "Puissance"
      },
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "30",
        "label": "Dommages Critiques"
      }
    ],
    "parents": [
      "ml:005",
      "ml:602"
    ]
  },
  {
    "id": "ml:716",
    "species": "muldo",
    "gen": 8,
    "genCode": 7,
    "num": "16",
    "name": "Roux et Émeraude",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "40",
        "label": "Tacle"
      },
      {
        "value": "30",
        "label": "Dommages Critiques"
      }
    ],
    "parents": [
      "ml:201",
      "ml:602"
    ]
  },
  {
    "id": "ml:717",
    "species": "muldo",
    "gen": 8,
    "genCode": 7,
    "num": "17",
    "name": "Amande et Émeraude",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "40",
        "label": "Fuite"
      },
      {
        "value": "30",
        "label": "Dommages Critiques"
      }
    ],
    "parents": [
      "ml:202",
      "ml:602"
    ]
  },
  {
    "id": "ml:718",
    "species": "muldo",
    "gen": 8,
    "genCode": 7,
    "num": "18",
    "name": "Ivoire et Émeraude",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "40",
        "label": "Esquive PA"
      },
      {
        "value": "30",
        "label": "Dommages Critiques"
      }
    ],
    "parents": [
      "ml:401",
      "ml:602"
    ]
  },
  {
    "id": "ml:719",
    "species": "muldo",
    "gen": 8,
    "genCode": 7,
    "num": "19",
    "name": "Turquoise et Émeraude",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "40",
        "label": "Esquive PM"
      },
      {
        "value": "30",
        "label": "Dommages Critiques"
      }
    ],
    "parents": [
      "ml:402",
      "ml:602"
    ]
  },
  {
    "id": "ml:801",
    "species": "muldo",
    "gen": 9,
    "genCode": 8,
    "num": "01",
    "name": "Ambre",
    "isPure": true,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "40",
        "label": "Dommages Terre"
      }
    ],
    "parents": [
      "ml:711",
      "ml:716"
    ],
    "altParents": [
      [
        "ml:712",
        "ml:717"
      ],
      [
        "ml:713",
        "ml:718"
      ],
      [
        "ml:714",
        "ml:719"
      ],
      [
        "ml:715",
        "ml:710"
      ]
    ]
  },
  {
    "id": "ml:802",
    "species": "muldo",
    "gen": 9,
    "genCode": 8,
    "num": "02",
    "name": "Corail",
    "isPure": true,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "40",
        "label": "Dommages Feu"
      }
    ],
    "parents": [
      "ml:701",
      "ml:706"
    ],
    "altParents": [
      [
        "ml:702",
        "ml:707"
      ],
      [
        "ml:703",
        "ml:708"
      ],
      [
        "ml:704",
        "ml:709"
      ],
      [
        "ml:705",
        "ml:710"
      ]
    ]
  },
  {
    "id": "ml:803",
    "species": "muldo",
    "gen": 9,
    "genCode": 8,
    "num": "03",
    "name": "Azur",
    "isPure": true,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "40",
        "label": "Dommages Eau"
      }
    ],
    "parents": [
      "ml:711",
      "ml:706"
    ],
    "altParents": [
      [
        "ml:712",
        "ml:707"
      ],
      [
        "ml:713",
        "ml:708"
      ],
      [
        "ml:714",
        "ml:709"
      ],
      [
        "ml:715",
        "ml:708"
      ]
    ]
  },
  {
    "id": "ml:804",
    "species": "muldo",
    "gen": 9,
    "genCode": 8,
    "num": "04",
    "name": "Aigue-marine",
    "isPure": true,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "40",
        "label": "Dommages Air"
      }
    ],
    "parents": [
      "ml:701",
      "ml:716"
    ],
    "altParents": [
      [
        "ml:702",
        "ml:717"
      ],
      [
        "ml:703",
        "ml:718"
      ],
      [
        "ml:704",
        "ml:719"
      ],
      [
        "ml:705",
        "ml:719"
      ]
    ]
  },
  {
    "id": "ml:901",
    "species": "muldo",
    "gen": 10,
    "genCode": 9,
    "num": "01",
    "name": "Ambre et Doré",
    "isPure": false,
    "stats": [
      {
        "value": "60",
        "label": "Puissance"
      },
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "30",
        "label": "Dommages Terre"
      }
    ],
    "parents": [
      "ml:801",
      "ml:005"
    ]
  },
  {
    "id": "ml:902",
    "species": "muldo",
    "gen": 10,
    "genCode": 9,
    "num": "02",
    "name": "Ambre et Ébène",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "30",
        "label": "Dommages Terre"
      },
      {
        "value": "10%",
        "label": "Résistance Air"
      }
    ],
    "parents": [
      "ml:801",
      "ml:001"
    ]
  },
  {
    "id": "ml:903",
    "species": "muldo",
    "gen": 10,
    "genCode": 9,
    "num": "03",
    "name": "Ambre et Indigo",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "30",
        "label": "Dommages Terre"
      },
      {
        "value": "10%",
        "label": "Résistance Eau"
      }
    ],
    "parents": [
      "ml:801",
      "ml:002"
    ]
  },
  {
    "id": "ml:904",
    "species": "muldo",
    "gen": 10,
    "genCode": 9,
    "num": "04",
    "name": "Ambre et Pourpre",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "30",
        "label": "Dommages Terre"
      },
      {
        "value": "10%",
        "label": "Résistance Terre"
      }
    ],
    "parents": [
      "ml:801",
      "ml:003"
    ]
  },
  {
    "id": "ml:905",
    "species": "muldo",
    "gen": 10,
    "genCode": 9,
    "num": "05",
    "name": "Ambre et Orchidée",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "30",
        "label": "Dommages Terre"
      },
      {
        "value": "10%",
        "label": "Résistance Feu"
      }
    ],
    "parents": [
      "ml:801",
      "ml:004"
    ]
  },
  {
    "id": "ml:906",
    "species": "muldo",
    "gen": 10,
    "genCode": 9,
    "num": "06",
    "name": "Ambre et Amande",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "30",
        "label": "Dommages Terre"
      },
      {
        "value": "40",
        "label": "Fuite"
      }
    ],
    "parents": [
      "ml:801",
      "ml:202"
    ]
  },
  {
    "id": "ml:907",
    "species": "muldo",
    "gen": 10,
    "genCode": 9,
    "num": "07",
    "name": "Ambre et Roux",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "30",
        "label": "Dommages Terre"
      },
      {
        "value": "40",
        "label": "Tacle"
      }
    ],
    "parents": [
      "ml:801",
      "ml:201"
    ]
  },
  {
    "id": "ml:908",
    "species": "muldo",
    "gen": 10,
    "genCode": 9,
    "num": "08",
    "name": "Ambre et Ivoire",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "30",
        "label": "Dommages Terre"
      },
      {
        "value": "40",
        "label": "Esquive PA"
      }
    ],
    "parents": [
      "ml:801",
      "ml:401"
    ]
  },
  {
    "id": "ml:909",
    "species": "muldo",
    "gen": 10,
    "genCode": 9,
    "num": "09",
    "name": "Ambre et Turquoise",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "30",
        "label": "Dommages Terre"
      },
      {
        "value": "40",
        "label": "Esquive PM"
      }
    ],
    "parents": [
      "ml:801",
      "ml:402"
    ]
  },
  {
    "id": "ml:910",
    "species": "muldo",
    "gen": 10,
    "genCode": 9,
    "num": "10",
    "name": "Ambre et Émeraude",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "30",
        "label": "Dommages Terre"
      },
      {
        "value": "30",
        "label": "Dommages Critiques"
      }
    ],
    "parents": [
      "ml:801",
      "ml:602"
    ]
  },
  {
    "id": "ml:911",
    "species": "muldo",
    "gen": 10,
    "genCode": 9,
    "num": "11",
    "name": "Ambre et Prune",
    "isPure": false,
    "stats": [
      {
        "value": "8%",
        "label": "Critique"
      },
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "30",
        "label": "Dommages Terre"
      }
    ],
    "parents": [
      "ml:801",
      "ml:601"
    ]
  },
  {
    "id": "ml:912",
    "species": "muldo",
    "gen": 10,
    "genCode": 9,
    "num": "12",
    "name": "Ambre et Corail",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "30",
        "label": "Dommages Terre"
      },
      {
        "value": "30",
        "label": "Dommages Feu"
      }
    ],
    "parents": [
      "ml:801",
      "ml:802"
    ]
  },
  {
    "id": "ml:913",
    "species": "muldo",
    "gen": 10,
    "genCode": 9,
    "num": "13",
    "name": "Ambre et Azur",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "30",
        "label": "Dommages Terre"
      },
      {
        "value": "30",
        "label": "Dommages Eau"
      }
    ],
    "parents": [
      "ml:801",
      "ml:803"
    ]
  },
  {
    "id": "ml:914",
    "species": "muldo",
    "gen": 10,
    "genCode": 9,
    "num": "14",
    "name": "Ambre et Aigue-marine",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "30",
        "label": "Dommages Terre"
      },
      {
        "value": "30",
        "label": "Dommages Air"
      }
    ],
    "parents": [
      "ml:801",
      "ml:804"
    ]
  },
  {
    "id": "ml:915",
    "species": "muldo",
    "gen": 10,
    "genCode": 9,
    "num": "15",
    "name": "Corail et Doré",
    "isPure": false,
    "stats": [
      {
        "value": "60",
        "label": "Puissance"
      },
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "30",
        "label": "Dommages Feu"
      }
    ],
    "parents": [
      "ml:802",
      "ml:005"
    ]
  },
  {
    "id": "ml:916",
    "species": "muldo",
    "gen": 10,
    "genCode": 9,
    "num": "16",
    "name": "Corail et Ébène",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "30",
        "label": "Dommages Feu"
      },
      {
        "value": "10%",
        "label": "Résistance Air"
      }
    ],
    "parents": [
      "ml:802",
      "ml:001"
    ]
  },
  {
    "id": "ml:917",
    "species": "muldo",
    "gen": 10,
    "genCode": 9,
    "num": "17",
    "name": "Corail et Indigo",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "30",
        "label": "Dommages Feu"
      },
      {
        "value": "10%",
        "label": "Résistance Eau"
      }
    ],
    "parents": [
      "ml:802",
      "ml:002"
    ]
  },
  {
    "id": "ml:918",
    "species": "muldo",
    "gen": 10,
    "genCode": 9,
    "num": "18",
    "name": "Corail et Pourpre",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "30",
        "label": "Dommages Feu"
      },
      {
        "value": "10%",
        "label": "Résistance Terre"
      }
    ],
    "parents": [
      "ml:802",
      "ml:003"
    ]
  },
  {
    "id": "ml:919",
    "species": "muldo",
    "gen": 10,
    "genCode": 9,
    "num": "19",
    "name": "Corail et Orchidée",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "30",
        "label": "Dommages Feu"
      },
      {
        "value": "10%",
        "label": "Résistance Feu"
      }
    ],
    "parents": [
      "ml:802",
      "ml:004"
    ]
  },
  {
    "id": "ml:920",
    "species": "muldo",
    "gen": 10,
    "genCode": 9,
    "num": "20",
    "name": "Corail et Amande",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "30",
        "label": "Dommages Feu"
      },
      {
        "value": "40",
        "label": "Fuite"
      }
    ],
    "parents": [
      "ml:802",
      "ml:202"
    ]
  },
  {
    "id": "ml:921",
    "species": "muldo",
    "gen": 10,
    "genCode": 9,
    "num": "21",
    "name": "Corail et Roux",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "30",
        "label": "Dommages Feu"
      },
      {
        "value": "40",
        "label": "Tacle"
      }
    ],
    "parents": [
      "ml:802",
      "ml:201"
    ]
  },
  {
    "id": "ml:922",
    "species": "muldo",
    "gen": 10,
    "genCode": 9,
    "num": "22",
    "name": "Corail et Ivoire",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "30",
        "label": "Dommages Feu"
      },
      {
        "value": "40",
        "label": "Esquive PA"
      }
    ],
    "parents": [
      "ml:802",
      "ml:401"
    ]
  },
  {
    "id": "ml:923",
    "species": "muldo",
    "gen": 10,
    "genCode": 9,
    "num": "23",
    "name": "Corail et Turquoise",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "30",
        "label": "Dommages Feu"
      },
      {
        "value": "40",
        "label": "Esquive PM"
      }
    ],
    "parents": [
      "ml:802",
      "ml:402"
    ]
  },
  {
    "id": "ml:924",
    "species": "muldo",
    "gen": 10,
    "genCode": 9,
    "num": "24",
    "name": "Corail et Émeraude",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "30",
        "label": "Dommages Feu"
      },
      {
        "value": "30",
        "label": "Dommages Critiques"
      }
    ],
    "parents": [
      "ml:802",
      "ml:602"
    ]
  },
  {
    "id": "ml:925",
    "species": "muldo",
    "gen": 10,
    "genCode": 9,
    "num": "25",
    "name": "Corail et Prune",
    "isPure": false,
    "stats": [
      {
        "value": "8%",
        "label": "Critique"
      },
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "30",
        "label": "Dommages Feu"
      }
    ],
    "parents": [
      "ml:802",
      "ml:601"
    ]
  },
  {
    "id": "ml:926",
    "species": "muldo",
    "gen": 10,
    "genCode": 9,
    "num": "26",
    "name": "Corail et Azur",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "30",
        "label": "Dommages Feu"
      },
      {
        "value": "30",
        "label": "Dommages Eau"
      }
    ],
    "parents": [
      "ml:802",
      "ml:803"
    ]
  },
  {
    "id": "ml:927",
    "species": "muldo",
    "gen": 10,
    "genCode": 9,
    "num": "27",
    "name": "Corail et Aigue-marine",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "30",
        "label": "Dommages Feu"
      },
      {
        "value": "30",
        "label": "Dommages Air"
      }
    ],
    "parents": [
      "ml:802",
      "ml:804"
    ]
  },
  {
    "id": "ml:928",
    "species": "muldo",
    "gen": 10,
    "genCode": 9,
    "num": "28",
    "name": "Azur et Doré",
    "isPure": false,
    "stats": [
      {
        "value": "60",
        "label": "Puissance"
      },
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "30",
        "label": "Dommages Eau"
      }
    ],
    "parents": [
      "ml:803",
      "ml:005"
    ]
  },
  {
    "id": "ml:929",
    "species": "muldo",
    "gen": 10,
    "genCode": 9,
    "num": "29",
    "name": "Azur et Ébène",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "30",
        "label": "Dommages Eau"
      },
      {
        "value": "10%",
        "label": "Résistance Air"
      }
    ],
    "parents": [
      "ml:803",
      "ml:001"
    ]
  },
  {
    "id": "ml:930",
    "species": "muldo",
    "gen": 10,
    "genCode": 9,
    "num": "30",
    "name": "Azur et Indigo",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "30",
        "label": "Dommages Eau"
      },
      {
        "value": "10%",
        "label": "Résistance Eau"
      }
    ],
    "parents": [
      "ml:803",
      "ml:002"
    ]
  },
  {
    "id": "ml:931",
    "species": "muldo",
    "gen": 10,
    "genCode": 9,
    "num": "31",
    "name": "Azur et Pourpre",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "30",
        "label": "Dommages Eau"
      },
      {
        "value": "10%",
        "label": "Résistance Terre"
      }
    ],
    "parents": [
      "ml:803",
      "ml:003"
    ]
  },
  {
    "id": "ml:932",
    "species": "muldo",
    "gen": 10,
    "genCode": 9,
    "num": "32",
    "name": "Azur et Orchidée",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "30",
        "label": "Dommages Eau"
      },
      {
        "value": "10%",
        "label": "Résistance Feu"
      }
    ],
    "parents": [
      "ml:803",
      "ml:004"
    ]
  },
  {
    "id": "ml:933",
    "species": "muldo",
    "gen": 10,
    "genCode": 9,
    "num": "33",
    "name": "Azur et Amande",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "30",
        "label": "Dommages Eau"
      },
      {
        "value": "40",
        "label": "Fuite"
      }
    ],
    "parents": [
      "ml:803",
      "ml:202"
    ]
  },
  {
    "id": "ml:934",
    "species": "muldo",
    "gen": 10,
    "genCode": 9,
    "num": "34",
    "name": "Azur et Roux",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "30",
        "label": "Dommages Eau"
      },
      {
        "value": "40",
        "label": "Tacle"
      }
    ],
    "parents": [
      "ml:803",
      "ml:201"
    ]
  },
  {
    "id": "ml:935",
    "species": "muldo",
    "gen": 10,
    "genCode": 9,
    "num": "35",
    "name": "Azur et Ivoire",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "30",
        "label": "Dommages Eau"
      },
      {
        "value": "40",
        "label": "Esquive PA"
      }
    ],
    "parents": [
      "ml:803",
      "ml:401"
    ]
  },
  {
    "id": "ml:936",
    "species": "muldo",
    "gen": 10,
    "genCode": 9,
    "num": "36",
    "name": "Azur et Turquoise",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "30",
        "label": "Dommages Eau"
      },
      {
        "value": "40",
        "label": "Esquive PM"
      }
    ],
    "parents": [
      "ml:803",
      "ml:402"
    ]
  },
  {
    "id": "ml:937",
    "species": "muldo",
    "gen": 10,
    "genCode": 9,
    "num": "37",
    "name": "Azur et Émeraude",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "30",
        "label": "Dommages Eau"
      },
      {
        "value": "30",
        "label": "Dommages Critiques"
      }
    ],
    "parents": [
      "ml:803",
      "ml:602"
    ]
  },
  {
    "id": "ml:938",
    "species": "muldo",
    "gen": 10,
    "genCode": 9,
    "num": "38",
    "name": "Azur et Prune",
    "isPure": false,
    "stats": [
      {
        "value": "8%",
        "label": "Critique"
      },
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "30",
        "label": "Dommages Eau"
      }
    ],
    "parents": [
      "ml:803",
      "ml:601"
    ]
  },
  {
    "id": "ml:939",
    "species": "muldo",
    "gen": 10,
    "genCode": 9,
    "num": "39",
    "name": "Azur et Aigue-marine",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "30",
        "label": "Dommages Eau"
      },
      {
        "value": "30",
        "label": "Dommages Air"
      }
    ],
    "parents": [
      "ml:803",
      "ml:804"
    ]
  },
  {
    "id": "ml:940",
    "species": "muldo",
    "gen": 10,
    "genCode": 9,
    "num": "40",
    "name": "Aigue-marine et Doré",
    "isPure": false,
    "stats": [
      {
        "value": "60",
        "label": "Puissance"
      },
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "30",
        "label": "Dommages Air"
      }
    ],
    "parents": [
      "ml:804",
      "ml:005"
    ]
  },
  {
    "id": "ml:941",
    "species": "muldo",
    "gen": 10,
    "genCode": 9,
    "num": "41",
    "name": "Aigue-marine et Ébène",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "30",
        "label": "Dommages Air"
      },
      {
        "value": "10%",
        "label": "Résistance Air"
      }
    ],
    "parents": [
      "ml:804",
      "ml:001"
    ]
  },
  {
    "id": "ml:942",
    "species": "muldo",
    "gen": 10,
    "genCode": 9,
    "num": "42",
    "name": "Aigue-marine et Indigo",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "30",
        "label": "Dommages Air"
      },
      {
        "value": "10%",
        "label": "Résistance Eau"
      }
    ],
    "parents": [
      "ml:804",
      "ml:002"
    ]
  },
  {
    "id": "ml:943",
    "species": "muldo",
    "gen": 10,
    "genCode": 9,
    "num": "43",
    "name": "Aigue-marine et Pourpre",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "30",
        "label": "Dommages Air"
      },
      {
        "value": "10%",
        "label": "Résistance Terre"
      }
    ],
    "parents": [
      "ml:804",
      "ml:003"
    ]
  },
  {
    "id": "ml:944",
    "species": "muldo",
    "gen": 10,
    "genCode": 9,
    "num": "44",
    "name": "Aigue-marine et Orchidée",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "30",
        "label": "Dommages Air"
      },
      {
        "value": "10%",
        "label": "Résistance Feu"
      }
    ],
    "parents": [
      "ml:804",
      "ml:004"
    ]
  },
  {
    "id": "ml:945",
    "species": "muldo",
    "gen": 10,
    "genCode": 9,
    "num": "45",
    "name": "Aigue-marine et Amande",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "30",
        "label": "Dommages Air"
      },
      {
        "value": "40",
        "label": "Fuite"
      }
    ],
    "parents": [
      "ml:804",
      "ml:202"
    ]
  },
  {
    "id": "ml:946",
    "species": "muldo",
    "gen": 10,
    "genCode": 9,
    "num": "46",
    "name": "Aigue-marine et Roux",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "30",
        "label": "Dommages Air"
      },
      {
        "value": "40",
        "label": "Tacle"
      }
    ],
    "parents": [
      "ml:804",
      "ml:201"
    ]
  },
  {
    "id": "ml:947",
    "species": "muldo",
    "gen": 10,
    "genCode": 9,
    "num": "47",
    "name": "Aigue-marine et Ivoire",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "30",
        "label": "Dommages Air"
      },
      {
        "value": "40",
        "label": "Esquive PA"
      }
    ],
    "parents": [
      "ml:804",
      "ml:401"
    ]
  },
  {
    "id": "ml:948",
    "species": "muldo",
    "gen": 10,
    "genCode": 9,
    "num": "48",
    "name": "Aigue-marine et Turquoise",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "30",
        "label": "Dommages Air"
      },
      {
        "value": "40",
        "label": "Esquive PM"
      }
    ],
    "parents": [
      "ml:804",
      "ml:402"
    ]
  },
  {
    "id": "ml:949",
    "species": "muldo",
    "gen": 10,
    "genCode": 9,
    "num": "49",
    "name": "Aigue-marine et Émeraude",
    "isPure": false,
    "stats": [
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "30",
        "label": "Dommages Air"
      },
      {
        "value": "30",
        "label": "Dommages Critiques"
      }
    ],
    "parents": [
      "ml:804",
      "ml:602"
    ]
  },
  {
    "id": "ml:950",
    "species": "muldo",
    "gen": 10,
    "genCode": 9,
    "num": "50",
    "name": "Aigue-marine et Prune",
    "isPure": false,
    "stats": [
      {
        "value": "8%",
        "label": "Critique"
      },
      {
        "value": "1",
        "label": "PM"
      },
      {
        "value": "30",
        "label": "Dommages Air"
      }
    ],
    "parents": [
      "ml:804",
      "ml:601"
    ]
  }
];
