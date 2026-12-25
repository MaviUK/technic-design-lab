/* Generated source dimensions and neutral component poses; see scripts/cad-differential-source.cjs. */
(function(root,factory){const p=factory();if(typeof module==='object'&&module.exports)module.exports=p;else root.TechnicDifferentialSourceProfile=p;})(typeof globalThis!=='undefined'?globalThis:this,function(){return {
  "schema": "technic-source-differential-profile-v1",
  "release": "2026-11",
  "source": "https://library.ldraw.org/parts/11789",
  "sourceShortcut": "65414c01",
  "author": "Philippe Hurbain (assembly, casing, crown); Jeroen Ottens and LDraw contributors (internal bevel gear)",
  "license": "CC BY 4.0; original DAT credit and license headers retained in pinned source artifact",
  "parts": {
    "6589": {
      "rootSha256": "8064a6eff49d283d98f2a6d8a0f6bdf9873e5a8c5059d9511eeaa8e2a4d4d3e5",
      "bundleSha256": "27ae9a4b509c338be3b26cceedd900f8ce690724a5df22ddb7b37fa1f65b066e",
      "triangles": 1252,
      "centerLdu": [
        0,
        0,
        2
      ],
      "sizeLdu": [
        32,
        32,
        10
      ]
    },
    "65413": {
      "rootSha256": "9d7b7204924a8de13bcefa34193463e043cf742bfb8401377b9cd9aef0a26668",
      "bundleSha256": "ff3443e1b97ad43d850f431e2ecd2190293e6f6494ebeba9388b7c948a891c07",
      "triangles": 2926,
      "centerLdu": [
        0,
        0,
        0
      ],
      "sizeLdu": [
        73.604,
        73.604,
        20
      ]
    },
    "65414": {
      "rootSha256": "02db0ee69d79e12f7df3788d20d590e6c933158f325a52a5fe9eddf64914f79f",
      "bundleSha256": "378692b8c7ac107f8d10fc84c45f9921ecda9d149d75132c051433cb3c50662e",
      "triangles": 1402,
      "centerLdu": [
        0,
        0.272169,
        18.5
      ],
      "sizeLdu": [
        52.4866,
        51.944338,
        57
      ]
    }
  },
  "records": [
    {
      "id": "casing",
      "modelId": "65414",
      "position": [
        0,
        0,
        -20
      ],
      "matrix": [
        1,
        0,
        0,
        0,
        1,
        0,
        0,
        0,
        1
      ],
      "boundsLdu": {
        "min": [
          -26.243299,
          -25.700001,
          -30
        ],
        "max": [
          26.243299,
          26.244339,
          27
        ]
      }
    },
    {
      "id": "crown",
      "modelId": "65413",
      "position": [
        0,
        0,
        20
      ],
      "matrix": [
        1,
        0,
        0,
        0,
        1,
        0,
        0,
        0,
        1
      ],
      "boundsLdu": {
        "min": [
          -36.801998,
          -36.801998,
          10
        ],
        "max": [
          36.801998,
          36.801998,
          30
        ]
      }
    },
    {
      "id": "side-positive",
      "modelId": "6589",
      "position": [
        0,
        0,
        17
      ],
      "matrix": [
        -1,
        0,
        0,
        0,
        1,
        0,
        0,
        0,
        -1
      ],
      "boundsLdu": {
        "min": [
          -16,
          -16,
          10
        ],
        "max": [
          16,
          16,
          20
        ]
      }
    },
    {
      "id": "side-negative",
      "modelId": "6589",
      "position": [
        0,
        0,
        -17
      ],
      "matrix": [
        1,
        0,
        0,
        0,
        1,
        0,
        0,
        0,
        1
      ],
      "boundsLdu": {
        "min": [
          -16,
          -16,
          -20
        ],
        "max": [
          16,
          16,
          -10
        ]
      }
    },
    {
      "id": "planet-a",
      "modelId": "6589",
      "position": [
        0,
        -17,
        0
      ],
      "matrix": [
        -0.96593,
        -0.25882,
        0,
        0,
        0,
        1,
        -0.25882,
        0.96593,
        0
      ],
      "boundsLdu": {
        "min": [
          -15.999591,
          -20,
          -15.999591
        ],
        "max": [
          15.999591,
          -10,
          15.999591
        ]
      }
    },
    {
      "id": "planet-b",
      "modelId": "6589",
      "position": [
        14.7224,
        8.5,
        0
      ],
      "matrix": [
        0.48296,
        0.12941,
        -0.86603,
        -0.83652,
        -0.22414,
        -0.5,
        -0.25882,
        0.96593,
        0
      ],
      "boundsLdu": {
        "min": [
          2.38171,
          -7.38432,
          -15.999591
        ],
        "max": [
          23.320279,
          22.356034,
          15.999591
        ]
      }
    },
    {
      "id": "planet-c",
      "modelId": "6589",
      "position": [
        -14.7224,
        8.5,
        0
      ],
      "matrix": [
        0.48296,
        0.12941,
        0.86603,
        0.83652,
        0.22414,
        -0.5,
        -0.25882,
        0.96593,
        0
      ],
      "boundsLdu": {
        "min": [
          -23.320279,
          -7.38432,
          -15.999591
        ],
        "max": [
          -2.38171,
          22.356034,
          15.999591
        ]
      }
    }
  ],
  "envelopeLdu": {
    "min": [
      -36.801998,
      -36.801998,
      -30
    ],
    "max": [
      36.801998,
      36.801998,
      30
    ]
  },
  "outputSockets": [
    {
      "nativeSign": -1,
      "sideGearId": "side-negative",
      "outerMouthLdu": 30,
      "keyEntryLdu": 17,
      "keyNominalInnerLdu": 10,
      "sampledBlindStopLdu": 9.5,
      "interiorRays": 29,
      "offKeyRays": 4,
      "nominalTipLdu": 10.5,
      "nominalKeyOverlapLdu": 6.5,
      "nominalSampledBottomGapLdu": 1,
      "interiorRayHitsAtNominal": 0
    },
    {
      "nativeSign": 1,
      "sideGearId": "side-positive",
      "outerMouthLdu": 30,
      "keyEntryLdu": 17,
      "keyNominalInnerLdu": 10,
      "sampledBlindStopLdu": 8,
      "interiorRays": 29,
      "offKeyRays": 4,
      "nominalTipLdu": 10.5,
      "nominalKeyOverlapLdu": 6.5,
      "nominalSampledBottomGapLdu": 2.5,
      "interiorRayHitsAtNominal": 0
    }
  ],
  "physicalFitCertified": false,
  "scope": "Pinned source nominal component poses and sampled interior axial rays only; not tooth contact, source solid Boolean, rotation fit or measured clearance."
};});
