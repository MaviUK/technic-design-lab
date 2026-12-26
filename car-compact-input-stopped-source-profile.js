(function(root){const p={
  "schema": "technic-compact-input-stopped-source-v1",
  "release": "2026-11",
  "source": {
    "id": "24316",
    "rootSha256": "9dc8ccbeff15c6a7ef20e9109d8d5eac17a4ef9e9a7ff229cec58a56880062f0",
    "bundleSha256": "669d023df7711df7c7cdeadf1b27361721c81fe3124e4886e56a90a2471ab10f",
    "bounds": {
      "min": [
        -29.5,
        -8,
        -8
      ],
      "max": [
        30,
        8,
        8
      ]
    },
    "nativeAxis": [
      1,
      0,
      0
    ],
    "nativeRodSpanLdu": [
      -29.5,
      28
    ],
    "nativeFullKeySpanLdu": [
      -27.5,
      28
    ],
    "nativeStopSpanLdu": [
      28,
      30
    ],
    "headRadialUpperLdu": 8.001,
    "keyRadialReference": "4519",
    "keyRays": [
      6,
      5.226252,
      2.828427,
      5.226252,
      6,
      5.226252,
      2.828427,
      5.226252,
      6,
      5.226252,
      2.828427,
      5.226252,
      6,
      5.226252,
      2.828427,
      5.226252
    ],
    "samples": [
      {
        "nativeX": -27,
        "rays": [
          6,
          5.226252,
          2.828427,
          5.226252,
          6,
          5.226252,
          2.828427,
          5.226252,
          6,
          5.226252,
          2.828427,
          5.226252,
          6,
          5.226252,
          2.828427,
          5.226252
        ]
      },
      {
        "nativeX": -20,
        "rays": [
          6,
          5.226252,
          2.828427,
          5.226252,
          6,
          5.226252,
          2.828427,
          5.226252,
          6,
          5.226252,
          2.828427,
          5.226252,
          6,
          5.226252,
          2.828427,
          5.226252
        ]
      },
      {
        "nativeX": 0,
        "rays": [
          6,
          5.226252,
          2.828427,
          5.226252,
          6,
          5.226252,
          2.828427,
          5.226252,
          6,
          5.226252,
          2.828427,
          5.226252,
          6,
          5.226252,
          2.828427,
          5.226252
        ]
      },
      {
        "nativeX": 20,
        "rays": [
          6,
          5.226252,
          2.828427,
          5.226252,
          6,
          5.226252,
          2.828427,
          5.226252,
          6,
          5.226252,
          2.828427,
          5.226252,
          6,
          5.226252,
          2.828427,
          5.226252
        ]
      },
      {
        "nativeX": 27,
        "rays": [
          6,
          5.226252,
          2.828427,
          5.226252,
          6,
          5.226252,
          2.828427,
          5.226252,
          6,
          5.226252,
          2.828427,
          5.226252,
          6,
          5.226252,
          2.828427,
          5.226252
        ]
      }
    ],
    "headRays": [
      8,
      8.00019,
      7.999923,
      8.00019,
      8,
      8.00019,
      7.999923,
      8.00019,
      8,
      8.00019,
      7.999923,
      8.00019,
      8,
      8.00019,
      7.999923,
      8.00019
    ],
    "physicalFitCertified": false
  },
  "fixtures": [
    {
      "id": "compact-mounted-premium-synthetic",
      "wheelDiameterMm": 81.6,
      "trackStuds": 24,
      "travelStuds": 0.75,
      "search": {
        "attempts": 192,
        "candidates": 6,
        "byMode": {
          "both": 2,
          "negative": 2,
          "positive": 2
        },
        "alternatives": [
          "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-both--40/60/-55/75",
          "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-both--40/60/-25/75",
          "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-negative--40/60/-55/75",
          "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-positive--40/60/-55/75",
          "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-negative--40/60/-25/75",
          "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-positive--40/60/-25/75"
        ],
        "rejections": {
          "First registration graph rejected": 30,
          "New seat overlaps a retained actual key stack": 48,
          "No full-key cradle rail for the retained seats.": 9,
          "Second registration graph rejected": 86,
          "Reserved source corridor rejected": 13
        }
      },
      "selected": {
        "id": "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-both--40/60/-55/75",
        "mode": "both",
        "settings": {
          "negativeAdapterLdu": -40,
          "positiveAdapterLdu": 60,
          "negativeRiserLdu": -55,
          "positiveRiserLdu": 75
        },
        "groups": [
          108,
          118,
          26,
          28
        ],
        "rails": [
          {
            "side": "negative",
            "id": "input-local-rail-negative",
            "part": "24316",
            "lengthStuds": 3,
            "centreLdu": -32,
            "sourceSpanLdu": [
              -62,
              -2.5
            ],
            "fullKeySpanLdu": [
              -60,
              -4.5
            ],
            "marginLdu": 0,
            "seats": [
              {
                "id": "input-local-riser-negative",
                "interval": [
                  -60,
                  -50
                ],
                "minimumFullKeyCoverageMarginLdu": 0
              },
              {
                "id": "input-adapter-negative",
                "interval": [
                  -50,
                  -30
                ],
                "minimumFullKeyCoverageMarginLdu": 10
              },
              {
                "id": "input-local-collar-negative-out",
                "interval": [
                  -30,
                  -20
                ],
                "minimumFullKeyCoverageMarginLdu": 15.5
              }
            ],
            "integralStop": {
              "host": "input-local-riser-negative",
              "faceLdu": -60,
              "headSpanLdu": [
                -62,
                -60
              ],
              "direction": -1
            }
          },
          {
            "side": "positive",
            "id": "input-local-rail-positive",
            "part": "24316",
            "lengthStuds": 3,
            "centreLdu": 52,
            "sourceSpanLdu": [
              22.5,
              82
            ],
            "fullKeySpanLdu": [
              24.5,
              80
            ],
            "marginLdu": 0,
            "seats": [
              {
                "id": "input-local-riser-positive",
                "interval": [
                  70,
                  80
                ],
                "minimumFullKeyCoverageMarginLdu": 0
              },
              {
                "id": "input-adapter-positive",
                "interval": [
                  50,
                  70
                ],
                "minimumFullKeyCoverageMarginLdu": 10
              },
              {
                "id": "input-local-collar-positive-in",
                "interval": [
                  40,
                  50
                ],
                "minimumFullKeyCoverageMarginLdu": 15.5
              }
            ],
            "integralStop": {
              "host": "input-local-riser-positive",
              "faceLdu": 80,
              "headSpanLdu": [
                80,
                82
              ],
              "direction": 1
            }
          }
        ],
        "sourceBoundMarginLdu": 1.909405
      },
      "cases": [
        {
          "pose": "neutral",
          "partCount": 163,
          "pairs": 13203,
          "proof": [
            {
              "riser": "input-local-riser-negative",
              "shaft": "rear-fixed-cradle-rail",
              "coaxial": true
            },
            {
              "riser": "input-local-riser-negative",
              "shaft": "input-local-rail-negative",
              "coaxial": true
            },
            {
              "riser": "input-local-riser-positive",
              "shaft": "rear-fixed-cradle-rail",
              "coaxial": true
            },
            {
              "riser": "input-local-riser-positive",
              "shaft": "input-local-rail-positive",
              "coaxial": true
            }
          ],
          "pins": [
            {
              "pin": "input-adapter-pin-negative",
              "host": "input-root-beam-negative",
              "aligned": true
            },
            {
              "pin": "input-adapter-pin-negative",
              "host": "input-adapter-negative",
              "aligned": true
            },
            {
              "pin": "input-root-pin-negative",
              "host": "input-root-beam-negative",
              "aligned": true
            },
            {
              "pin": "input-root-pin-negative",
              "host": "input-station-a",
              "aligned": true
            },
            {
              "pin": "input-adapter-pin-positive",
              "host": "input-root-beam-positive",
              "aligned": true
            },
            {
              "pin": "input-adapter-pin-positive",
              "host": "input-adapter-positive",
              "aligned": true
            },
            {
              "pin": "input-root-pin-positive",
              "host": "input-root-beam-positive",
              "aligned": true
            },
            {
              "pin": "input-root-pin-positive",
              "host": "input-station-a",
              "aligned": true
            }
          ],
          "stop": [
            {
              "shaft": "input-local-rail-negative",
              "host": "input-local-riser-negative",
              "stopPlane": -60,
              "hostFace": -60,
              "fullKeySpan": [
                -60,
                -4.5
              ],
              "headSpan": [
                -62,
                -60
              ],
              "sourceSpan": [
                -62,
                -2.5
              ]
            },
            {
              "shaft": "input-local-rail-positive",
              "host": "input-local-riser-positive",
              "stopPlane": 80,
              "hostFace": 80,
              "fullKeySpan": [
                24.5,
                80
              ],
              "headSpan": [
                80,
                82
              ],
              "sourceSpan": [
                22.5,
                82
              ]
            }
          ],
          "ground": {
            "planeLdu": 101.385368,
            "lowestNonWheel": "input-middle",
            "lowestNonWheelLdu": 50,
            "conservativeFullAssemblyMarginLdu": 51.385368,
            "groundClearanceAccepted": false
          },
          "nonMating": []
        },
        {
          "pose": "bump",
          "partCount": 163,
          "pairs": 13203,
          "proof": [
            {
              "riser": "input-local-riser-negative",
              "shaft": "rear-fixed-cradle-rail",
              "coaxial": true
            },
            {
              "riser": "input-local-riser-negative",
              "shaft": "input-local-rail-negative",
              "coaxial": true
            },
            {
              "riser": "input-local-riser-positive",
              "shaft": "rear-fixed-cradle-rail",
              "coaxial": true
            },
            {
              "riser": "input-local-riser-positive",
              "shaft": "input-local-rail-positive",
              "coaxial": true
            }
          ],
          "pins": [
            {
              "pin": "input-adapter-pin-negative",
              "host": "input-root-beam-negative",
              "aligned": true
            },
            {
              "pin": "input-adapter-pin-negative",
              "host": "input-adapter-negative",
              "aligned": true
            },
            {
              "pin": "input-root-pin-negative",
              "host": "input-root-beam-negative",
              "aligned": true
            },
            {
              "pin": "input-root-pin-negative",
              "host": "input-station-a",
              "aligned": true
            },
            {
              "pin": "input-adapter-pin-positive",
              "host": "input-root-beam-positive",
              "aligned": true
            },
            {
              "pin": "input-adapter-pin-positive",
              "host": "input-adapter-positive",
              "aligned": true
            },
            {
              "pin": "input-root-pin-positive",
              "host": "input-root-beam-positive",
              "aligned": true
            },
            {
              "pin": "input-root-pin-positive",
              "host": "input-station-a",
              "aligned": true
            }
          ],
          "stop": [
            {
              "shaft": "input-local-rail-negative",
              "host": "input-local-riser-negative",
              "stopPlane": -60,
              "hostFace": -60,
              "fullKeySpan": [
                -60,
                -4.5
              ],
              "headSpan": [
                -62,
                -60
              ],
              "sourceSpan": [
                -62,
                -2.5
              ]
            },
            {
              "shaft": "input-local-rail-positive",
              "host": "input-local-riser-positive",
              "stopPlane": 80,
              "hostFace": 80,
              "fullKeySpan": [
                24.5,
                80
              ],
              "headSpan": [
                80,
                82
              ],
              "sourceSpan": [
                22.5,
                82
              ]
            }
          ],
          "ground": {
            "planeLdu": 89.06746,
            "lowestNonWheel": "input-middle",
            "lowestNonWheelLdu": 50,
            "conservativeFullAssemblyMarginLdu": 39.06746,
            "groundClearanceAccepted": false
          },
          "nonMating": []
        },
        {
          "pose": "droop",
          "partCount": 163,
          "pairs": 13203,
          "proof": [
            {
              "riser": "input-local-riser-negative",
              "shaft": "rear-fixed-cradle-rail",
              "coaxial": true
            },
            {
              "riser": "input-local-riser-negative",
              "shaft": "input-local-rail-negative",
              "coaxial": true
            },
            {
              "riser": "input-local-riser-positive",
              "shaft": "rear-fixed-cradle-rail",
              "coaxial": true
            },
            {
              "riser": "input-local-riser-positive",
              "shaft": "input-local-rail-positive",
              "coaxial": true
            }
          ],
          "pins": [
            {
              "pin": "input-adapter-pin-negative",
              "host": "input-root-beam-negative",
              "aligned": true
            },
            {
              "pin": "input-adapter-pin-negative",
              "host": "input-adapter-negative",
              "aligned": true
            },
            {
              "pin": "input-root-pin-negative",
              "host": "input-root-beam-negative",
              "aligned": true
            },
            {
              "pin": "input-root-pin-negative",
              "host": "input-station-a",
              "aligned": true
            },
            {
              "pin": "input-adapter-pin-positive",
              "host": "input-root-beam-positive",
              "aligned": true
            },
            {
              "pin": "input-adapter-pin-positive",
              "host": "input-adapter-positive",
              "aligned": true
            },
            {
              "pin": "input-root-pin-positive",
              "host": "input-root-beam-positive",
              "aligned": true
            },
            {
              "pin": "input-root-pin-positive",
              "host": "input-station-a",
              "aligned": true
            }
          ],
          "stop": [
            {
              "shaft": "input-local-rail-negative",
              "host": "input-local-riser-negative",
              "stopPlane": -60,
              "hostFace": -60,
              "fullKeySpan": [
                -60,
                -4.5
              ],
              "headSpan": [
                -62,
                -60
              ],
              "sourceSpan": [
                -62,
                -2.5
              ]
            },
            {
              "shaft": "input-local-rail-positive",
              "host": "input-local-riser-positive",
              "stopPlane": 80,
              "hostFace": 80,
              "fullKeySpan": [
                24.5,
                80
              ],
              "headSpan": [
                80,
                82
              ],
              "sourceSpan": [
                22.5,
                82
              ]
            }
          ],
          "ground": {
            "planeLdu": 119.06746,
            "lowestNonWheel": "negative-front-moving-outer-collar",
            "lowestNonWheelLdu": 57.58548,
            "conservativeFullAssemblyMarginLdu": 61.48198,
            "groundClearanceAccepted": false
          },
          "nonMating": []
        },
        {
          "pose": "split",
          "partCount": 163,
          "pairs": 13203,
          "proof": [
            {
              "riser": "input-local-riser-negative",
              "shaft": "rear-fixed-cradle-rail",
              "coaxial": true
            },
            {
              "riser": "input-local-riser-negative",
              "shaft": "input-local-rail-negative",
              "coaxial": true
            },
            {
              "riser": "input-local-riser-positive",
              "shaft": "rear-fixed-cradle-rail",
              "coaxial": true
            },
            {
              "riser": "input-local-riser-positive",
              "shaft": "input-local-rail-positive",
              "coaxial": true
            }
          ],
          "pins": [
            {
              "pin": "input-adapter-pin-negative",
              "host": "input-root-beam-negative",
              "aligned": true
            },
            {
              "pin": "input-adapter-pin-negative",
              "host": "input-adapter-negative",
              "aligned": true
            },
            {
              "pin": "input-root-pin-negative",
              "host": "input-root-beam-negative",
              "aligned": true
            },
            {
              "pin": "input-root-pin-negative",
              "host": "input-station-a",
              "aligned": true
            },
            {
              "pin": "input-adapter-pin-positive",
              "host": "input-root-beam-positive",
              "aligned": true
            },
            {
              "pin": "input-adapter-pin-positive",
              "host": "input-adapter-positive",
              "aligned": true
            },
            {
              "pin": "input-root-pin-positive",
              "host": "input-root-beam-positive",
              "aligned": true
            },
            {
              "pin": "input-root-pin-positive",
              "host": "input-station-a",
              "aligned": true
            }
          ],
          "stop": [
            {
              "shaft": "input-local-rail-negative",
              "host": "input-local-riser-negative",
              "stopPlane": -60,
              "hostFace": -60,
              "fullKeySpan": [
                -60,
                -4.5
              ],
              "headSpan": [
                -62,
                -60
              ],
              "sourceSpan": [
                -62,
                -2.5
              ]
            },
            {
              "shaft": "input-local-rail-positive",
              "host": "input-local-riser-positive",
              "stopPlane": 80,
              "hostFace": 80,
              "fullKeySpan": [
                24.5,
                80
              ],
              "headSpan": [
                80,
                82
              ],
              "sourceSpan": [
                22.5,
                82
              ]
            }
          ],
          "ground": {
            "planeLdu": 89.06746,
            "lowestNonWheel": "positive-front-moving-outer-collar",
            "lowestNonWheelLdu": 57.58548,
            "conservativeFullAssemblyMarginLdu": 31.48198,
            "groundClearanceAccepted": false
          },
          "nonMating": []
        },
        {
          "pose": "split-reverse",
          "partCount": 163,
          "pairs": 13203,
          "proof": [
            {
              "riser": "input-local-riser-negative",
              "shaft": "rear-fixed-cradle-rail",
              "coaxial": true
            },
            {
              "riser": "input-local-riser-negative",
              "shaft": "input-local-rail-negative",
              "coaxial": true
            },
            {
              "riser": "input-local-riser-positive",
              "shaft": "rear-fixed-cradle-rail",
              "coaxial": true
            },
            {
              "riser": "input-local-riser-positive",
              "shaft": "input-local-rail-positive",
              "coaxial": true
            }
          ],
          "pins": [
            {
              "pin": "input-adapter-pin-negative",
              "host": "input-root-beam-negative",
              "aligned": true
            },
            {
              "pin": "input-adapter-pin-negative",
              "host": "input-adapter-negative",
              "aligned": true
            },
            {
              "pin": "input-root-pin-negative",
              "host": "input-root-beam-negative",
              "aligned": true
            },
            {
              "pin": "input-root-pin-negative",
              "host": "input-station-a",
              "aligned": true
            },
            {
              "pin": "input-adapter-pin-positive",
              "host": "input-root-beam-positive",
              "aligned": true
            },
            {
              "pin": "input-adapter-pin-positive",
              "host": "input-adapter-positive",
              "aligned": true
            },
            {
              "pin": "input-root-pin-positive",
              "host": "input-root-beam-positive",
              "aligned": true
            },
            {
              "pin": "input-root-pin-positive",
              "host": "input-station-a",
              "aligned": true
            }
          ],
          "stop": [
            {
              "shaft": "input-local-rail-negative",
              "host": "input-local-riser-negative",
              "stopPlane": -60,
              "hostFace": -60,
              "fullKeySpan": [
                -60,
                -4.5
              ],
              "headSpan": [
                -62,
                -60
              ],
              "sourceSpan": [
                -62,
                -2.5
              ]
            },
            {
              "shaft": "input-local-rail-positive",
              "host": "input-local-riser-positive",
              "stopPlane": 80,
              "hostFace": 80,
              "fullKeySpan": [
                24.5,
                80
              ],
              "headSpan": [
                80,
                82
              ],
              "sourceSpan": [
                22.5,
                82
              ]
            }
          ],
          "ground": {
            "planeLdu": 89.06746,
            "lowestNonWheel": "negative-front-moving-outer-collar",
            "lowestNonWheelLdu": 57.58548,
            "conservativeFullAssemblyMarginLdu": 31.48198,
            "groundClearanceAccepted": false
          },
          "nonMating": []
        }
      ],
      "continuous": {
        "candidate": "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-both--40/60/-55/75",
        "route": "side-local-stopped",
        "sourcePartCount": 163,
        "sourceVertexOccurrences": 490260,
        "movingParts": 70,
        "verifiedReferenceTransforms": 815,
        "tyreBounds": [
          {
            "side": "negative",
            "angleDegrees": 6.37937,
            "minimumSupportLowerLdu": 89.06646,
            "minimumSupportSampleUpperLdu": 89.856818,
            "intervals": 16
          },
          {
            "side": "positive",
            "angleDegrees": 6.37937,
            "minimumSupportLowerLdu": 89.06646,
            "minimumSupportSampleUpperLdu": 89.856818,
            "intervals": 16
          }
        ],
        "hardwareCeilingLdu": 57.586481,
        "lowestHardware": "negative-front-moving-outer-collar",
        "continuousFrozenPhaseVerticalMarginLowerLdu": 31.479979,
        "intervalCountPerSide": 16,
        "numericalGuardLdu": 0.001,
        "groundClearanceAccepted": false,
        "sourceMotionAccepted": false,
        "physicalFitCertified": false,
        "vehicleInstalled": false
      },
      "minSample": 31.48198,
      "finiteSourceNonMateClear": true,
      "verticalDesignScreen": true
    },
    {
      "id": "compact-mounted-utility-synthetic",
      "wheelDiameterMm": 56,
      "trackStuds": 24,
      "travelStuds": 0.75,
      "search": {
        "attempts": 192,
        "candidates": 6,
        "byMode": {
          "both": 2,
          "negative": 2,
          "positive": 2
        },
        "alternatives": [
          "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-both--40/60/-55/75",
          "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-both--40/60/-25/75",
          "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-negative--40/60/-55/75",
          "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-positive--40/60/-55/75",
          "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-negative--40/60/-25/75",
          "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-positive--40/60/-25/75"
        ],
        "rejections": {
          "First registration graph rejected": 30,
          "New seat overlaps a retained actual key stack": 48,
          "No full-key cradle rail for the retained seats.": 9,
          "Second registration graph rejected": 86,
          "Reserved source corridor rejected": 13
        }
      },
      "selected": {
        "id": "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-both--40/60/-55/75",
        "mode": "both",
        "settings": {
          "negativeAdapterLdu": -40,
          "positiveAdapterLdu": 60,
          "negativeRiserLdu": -55,
          "positiveRiserLdu": 75
        },
        "groups": [
          108,
          118,
          26,
          28
        ],
        "rails": [
          {
            "side": "negative",
            "id": "input-local-rail-negative",
            "part": "24316",
            "lengthStuds": 3,
            "centreLdu": -32,
            "sourceSpanLdu": [
              -62,
              -2.5
            ],
            "fullKeySpanLdu": [
              -60,
              -4.5
            ],
            "marginLdu": 0,
            "seats": [
              {
                "id": "input-local-riser-negative",
                "interval": [
                  -60,
                  -50
                ],
                "minimumFullKeyCoverageMarginLdu": 0
              },
              {
                "id": "input-adapter-negative",
                "interval": [
                  -50,
                  -30
                ],
                "minimumFullKeyCoverageMarginLdu": 10
              },
              {
                "id": "input-local-collar-negative-out",
                "interval": [
                  -30,
                  -20
                ],
                "minimumFullKeyCoverageMarginLdu": 15.5
              }
            ],
            "integralStop": {
              "host": "input-local-riser-negative",
              "faceLdu": -60,
              "headSpanLdu": [
                -62,
                -60
              ],
              "direction": -1
            }
          },
          {
            "side": "positive",
            "id": "input-local-rail-positive",
            "part": "24316",
            "lengthStuds": 3,
            "centreLdu": 52,
            "sourceSpanLdu": [
              22.5,
              82
            ],
            "fullKeySpanLdu": [
              24.5,
              80
            ],
            "marginLdu": 0,
            "seats": [
              {
                "id": "input-local-riser-positive",
                "interval": [
                  70,
                  80
                ],
                "minimumFullKeyCoverageMarginLdu": 0
              },
              {
                "id": "input-adapter-positive",
                "interval": [
                  50,
                  70
                ],
                "minimumFullKeyCoverageMarginLdu": 10
              },
              {
                "id": "input-local-collar-positive-in",
                "interval": [
                  40,
                  50
                ],
                "minimumFullKeyCoverageMarginLdu": 15.5
              }
            ],
            "integralStop": {
              "host": "input-local-riser-positive",
              "faceLdu": 80,
              "headSpanLdu": [
                80,
                82
              ],
              "direction": 1
            }
          }
        ],
        "sourceBoundMarginLdu": 1.909405
      },
      "cases": [
        {
          "pose": "neutral",
          "partCount": 163,
          "pairs": 13203,
          "proof": [
            {
              "riser": "input-local-riser-negative",
              "shaft": "rear-fixed-cradle-rail",
              "coaxial": true
            },
            {
              "riser": "input-local-riser-negative",
              "shaft": "input-local-rail-negative",
              "coaxial": true
            },
            {
              "riser": "input-local-riser-positive",
              "shaft": "rear-fixed-cradle-rail",
              "coaxial": true
            },
            {
              "riser": "input-local-riser-positive",
              "shaft": "input-local-rail-positive",
              "coaxial": true
            }
          ],
          "pins": [
            {
              "pin": "input-adapter-pin-negative",
              "host": "input-root-beam-negative",
              "aligned": true
            },
            {
              "pin": "input-adapter-pin-negative",
              "host": "input-adapter-negative",
              "aligned": true
            },
            {
              "pin": "input-root-pin-negative",
              "host": "input-root-beam-negative",
              "aligned": true
            },
            {
              "pin": "input-root-pin-negative",
              "host": "input-station-a",
              "aligned": true
            },
            {
              "pin": "input-adapter-pin-positive",
              "host": "input-root-beam-positive",
              "aligned": true
            },
            {
              "pin": "input-adapter-pin-positive",
              "host": "input-adapter-positive",
              "aligned": true
            },
            {
              "pin": "input-root-pin-positive",
              "host": "input-root-beam-positive",
              "aligned": true
            },
            {
              "pin": "input-root-pin-positive",
              "host": "input-station-a",
              "aligned": true
            }
          ],
          "stop": [
            {
              "shaft": "input-local-rail-negative",
              "host": "input-local-riser-negative",
              "stopPlane": -60,
              "hostFace": -60,
              "fullKeySpan": [
                -60,
                -4.5
              ],
              "headSpan": [
                -62,
                -60
              ],
              "sourceSpan": [
                -62,
                -2.5
              ]
            },
            {
              "shaft": "input-local-rail-positive",
              "host": "input-local-riser-positive",
              "stopPlane": 80,
              "hostFace": 80,
              "fullKeySpan": [
                24.5,
                80
              ],
              "headSpan": [
                80,
                82
              ],
              "sourceSpan": [
                22.5,
                82
              ]
            }
          ],
          "ground": {
            "planeLdu": 70.000153,
            "lowestNonWheel": "input-middle",
            "lowestNonWheelLdu": 50,
            "conservativeFullAssemblyMarginLdu": 20.000153,
            "groundClearanceAccepted": false
          },
          "nonMating": []
        },
        {
          "pose": "bump",
          "partCount": 163,
          "pairs": 13203,
          "proof": [
            {
              "riser": "input-local-riser-negative",
              "shaft": "rear-fixed-cradle-rail",
              "coaxial": true
            },
            {
              "riser": "input-local-riser-negative",
              "shaft": "input-local-rail-negative",
              "coaxial": true
            },
            {
              "riser": "input-local-riser-positive",
              "shaft": "rear-fixed-cradle-rail",
              "coaxial": true
            },
            {
              "riser": "input-local-riser-positive",
              "shaft": "input-local-rail-positive",
              "coaxial": true
            }
          ],
          "pins": [
            {
              "pin": "input-adapter-pin-negative",
              "host": "input-root-beam-negative",
              "aligned": true
            },
            {
              "pin": "input-adapter-pin-negative",
              "host": "input-adapter-negative",
              "aligned": true
            },
            {
              "pin": "input-root-pin-negative",
              "host": "input-root-beam-negative",
              "aligned": true
            },
            {
              "pin": "input-root-pin-negative",
              "host": "input-station-a",
              "aligned": true
            },
            {
              "pin": "input-adapter-pin-positive",
              "host": "input-root-beam-positive",
              "aligned": true
            },
            {
              "pin": "input-adapter-pin-positive",
              "host": "input-adapter-positive",
              "aligned": true
            },
            {
              "pin": "input-root-pin-positive",
              "host": "input-root-beam-positive",
              "aligned": true
            },
            {
              "pin": "input-root-pin-positive",
              "host": "input-station-a",
              "aligned": true
            }
          ],
          "stop": [
            {
              "shaft": "input-local-rail-negative",
              "host": "input-local-riser-negative",
              "stopPlane": -60,
              "hostFace": -60,
              "fullKeySpan": [
                -60,
                -4.5
              ],
              "headSpan": [
                -62,
                -60
              ],
              "sourceSpan": [
                -62,
                -2.5
              ]
            },
            {
              "shaft": "input-local-rail-positive",
              "host": "input-local-riser-positive",
              "stopPlane": 80,
              "hostFace": 80,
              "fullKeySpan": [
                24.5,
                80
              ],
              "headSpan": [
                80,
                82
              ],
              "sourceSpan": [
                22.5,
                82
              ]
            }
          ],
          "ground": {
            "planeLdu": 58.113966,
            "lowestNonWheel": "input-middle",
            "lowestNonWheelLdu": 50,
            "conservativeFullAssemblyMarginLdu": 8.113966,
            "groundClearanceAccepted": false
          },
          "nonMating": []
        },
        {
          "pose": "droop",
          "partCount": 163,
          "pairs": 13203,
          "proof": [
            {
              "riser": "input-local-riser-negative",
              "shaft": "rear-fixed-cradle-rail",
              "coaxial": true
            },
            {
              "riser": "input-local-riser-negative",
              "shaft": "input-local-rail-negative",
              "coaxial": true
            },
            {
              "riser": "input-local-riser-positive",
              "shaft": "rear-fixed-cradle-rail",
              "coaxial": true
            },
            {
              "riser": "input-local-riser-positive",
              "shaft": "input-local-rail-positive",
              "coaxial": true
            }
          ],
          "pins": [
            {
              "pin": "input-adapter-pin-negative",
              "host": "input-root-beam-negative",
              "aligned": true
            },
            {
              "pin": "input-adapter-pin-negative",
              "host": "input-adapter-negative",
              "aligned": true
            },
            {
              "pin": "input-root-pin-negative",
              "host": "input-root-beam-negative",
              "aligned": true
            },
            {
              "pin": "input-root-pin-negative",
              "host": "input-station-a",
              "aligned": true
            },
            {
              "pin": "input-adapter-pin-positive",
              "host": "input-root-beam-positive",
              "aligned": true
            },
            {
              "pin": "input-adapter-pin-positive",
              "host": "input-adapter-positive",
              "aligned": true
            },
            {
              "pin": "input-root-pin-positive",
              "host": "input-root-beam-positive",
              "aligned": true
            },
            {
              "pin": "input-root-pin-positive",
              "host": "input-station-a",
              "aligned": true
            }
          ],
          "stop": [
            {
              "shaft": "input-local-rail-negative",
              "host": "input-local-riser-negative",
              "stopPlane": -60,
              "hostFace": -60,
              "fullKeySpan": [
                -60,
                -4.5
              ],
              "headSpan": [
                -62,
                -60
              ],
              "sourceSpan": [
                -62,
                -2.5
              ]
            },
            {
              "shaft": "input-local-rail-positive",
              "host": "input-local-riser-positive",
              "stopPlane": 80,
              "hostFace": 80,
              "fullKeySpan": [
                24.5,
                80
              ],
              "headSpan": [
                80,
                82
              ],
              "sourceSpan": [
                22.5,
                82
              ]
            }
          ],
          "ground": {
            "planeLdu": 88.113966,
            "lowestNonWheel": "negative-front-moving-outer-collar",
            "lowestNonWheelLdu": 57.58548,
            "conservativeFullAssemblyMarginLdu": 30.528486,
            "groundClearanceAccepted": false
          },
          "nonMating": []
        },
        {
          "pose": "split",
          "partCount": 163,
          "pairs": 13203,
          "proof": [
            {
              "riser": "input-local-riser-negative",
              "shaft": "rear-fixed-cradle-rail",
              "coaxial": true
            },
            {
              "riser": "input-local-riser-negative",
              "shaft": "input-local-rail-negative",
              "coaxial": true
            },
            {
              "riser": "input-local-riser-positive",
              "shaft": "rear-fixed-cradle-rail",
              "coaxial": true
            },
            {
              "riser": "input-local-riser-positive",
              "shaft": "input-local-rail-positive",
              "coaxial": true
            }
          ],
          "pins": [
            {
              "pin": "input-adapter-pin-negative",
              "host": "input-root-beam-negative",
              "aligned": true
            },
            {
              "pin": "input-adapter-pin-negative",
              "host": "input-adapter-negative",
              "aligned": true
            },
            {
              "pin": "input-root-pin-negative",
              "host": "input-root-beam-negative",
              "aligned": true
            },
            {
              "pin": "input-root-pin-negative",
              "host": "input-station-a",
              "aligned": true
            },
            {
              "pin": "input-adapter-pin-positive",
              "host": "input-root-beam-positive",
              "aligned": true
            },
            {
              "pin": "input-adapter-pin-positive",
              "host": "input-adapter-positive",
              "aligned": true
            },
            {
              "pin": "input-root-pin-positive",
              "host": "input-root-beam-positive",
              "aligned": true
            },
            {
              "pin": "input-root-pin-positive",
              "host": "input-station-a",
              "aligned": true
            }
          ],
          "stop": [
            {
              "shaft": "input-local-rail-negative",
              "host": "input-local-riser-negative",
              "stopPlane": -60,
              "hostFace": -60,
              "fullKeySpan": [
                -60,
                -4.5
              ],
              "headSpan": [
                -62,
                -60
              ],
              "sourceSpan": [
                -62,
                -2.5
              ]
            },
            {
              "shaft": "input-local-rail-positive",
              "host": "input-local-riser-positive",
              "stopPlane": 80,
              "hostFace": 80,
              "fullKeySpan": [
                24.5,
                80
              ],
              "headSpan": [
                80,
                82
              ],
              "sourceSpan": [
                22.5,
                82
              ]
            }
          ],
          "ground": {
            "planeLdu": 58.113966,
            "lowestNonWheel": "positive-front-moving-outer-collar",
            "lowestNonWheelLdu": 57.58548,
            "conservativeFullAssemblyMarginLdu": 0.528486,
            "groundClearanceAccepted": false
          },
          "nonMating": []
        },
        {
          "pose": "split-reverse",
          "partCount": 163,
          "pairs": 13203,
          "proof": [
            {
              "riser": "input-local-riser-negative",
              "shaft": "rear-fixed-cradle-rail",
              "coaxial": true
            },
            {
              "riser": "input-local-riser-negative",
              "shaft": "input-local-rail-negative",
              "coaxial": true
            },
            {
              "riser": "input-local-riser-positive",
              "shaft": "rear-fixed-cradle-rail",
              "coaxial": true
            },
            {
              "riser": "input-local-riser-positive",
              "shaft": "input-local-rail-positive",
              "coaxial": true
            }
          ],
          "pins": [
            {
              "pin": "input-adapter-pin-negative",
              "host": "input-root-beam-negative",
              "aligned": true
            },
            {
              "pin": "input-adapter-pin-negative",
              "host": "input-adapter-negative",
              "aligned": true
            },
            {
              "pin": "input-root-pin-negative",
              "host": "input-root-beam-negative",
              "aligned": true
            },
            {
              "pin": "input-root-pin-negative",
              "host": "input-station-a",
              "aligned": true
            },
            {
              "pin": "input-adapter-pin-positive",
              "host": "input-root-beam-positive",
              "aligned": true
            },
            {
              "pin": "input-adapter-pin-positive",
              "host": "input-adapter-positive",
              "aligned": true
            },
            {
              "pin": "input-root-pin-positive",
              "host": "input-root-beam-positive",
              "aligned": true
            },
            {
              "pin": "input-root-pin-positive",
              "host": "input-station-a",
              "aligned": true
            }
          ],
          "stop": [
            {
              "shaft": "input-local-rail-negative",
              "host": "input-local-riser-negative",
              "stopPlane": -60,
              "hostFace": -60,
              "fullKeySpan": [
                -60,
                -4.5
              ],
              "headSpan": [
                -62,
                -60
              ],
              "sourceSpan": [
                -62,
                -2.5
              ]
            },
            {
              "shaft": "input-local-rail-positive",
              "host": "input-local-riser-positive",
              "stopPlane": 80,
              "hostFace": 80,
              "fullKeySpan": [
                24.5,
                80
              ],
              "headSpan": [
                80,
                82
              ],
              "sourceSpan": [
                22.5,
                82
              ]
            }
          ],
          "ground": {
            "planeLdu": 58.113966,
            "lowestNonWheel": "negative-front-moving-outer-collar",
            "lowestNonWheelLdu": 57.58548,
            "conservativeFullAssemblyMarginLdu": 0.528486,
            "groundClearanceAccepted": false
          },
          "nonMating": []
        }
      ],
      "continuous": {
        "candidate": "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-both--40/60/-55/75",
        "route": "side-local-stopped",
        "sourcePartCount": 163,
        "sourceVertexOccurrences": 502008,
        "movingParts": 70,
        "verifiedReferenceTransforms": 815,
        "tyreBounds": [
          {
            "side": "negative",
            "angleDegrees": 6.37937,
            "minimumSupportLowerLdu": 58.112966,
            "minimumSupportSampleUpperLdu": 58.872989,
            "intervals": 16
          },
          {
            "side": "positive",
            "angleDegrees": 6.37937,
            "minimumSupportLowerLdu": 58.112966,
            "minimumSupportSampleUpperLdu": 58.872989,
            "intervals": 16
          }
        ],
        "hardwareCeilingLdu": 57.586481,
        "lowestHardware": "negative-front-moving-outer-collar",
        "continuousFrozenPhaseVerticalMarginLowerLdu": 0.526485,
        "intervalCountPerSide": 16,
        "numericalGuardLdu": 0.001,
        "groundClearanceAccepted": false,
        "sourceMotionAccepted": false,
        "physicalFitCertified": false,
        "vehicleInstalled": false
      },
      "minSample": 0.528486,
      "finiteSourceNonMateClear": true,
      "verticalDesignScreen": false
    }
  ],
  "groundClearanceAccepted": false,
  "sourceMotionAccepted": false,
  "physicalFitCertified": false,
  "vehicleInstalled": false
};if(typeof module==='object'&&module.exports)module.exports=p;else root.TechnicCompactInputStoppedSourceProfile=p;})(typeof globalThis!=='undefined'?globalThis:this);
