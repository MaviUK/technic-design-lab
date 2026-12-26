(function(root){const p={
  "schema": "technic-compact-input-travel-source-v1",
  "release": "2026-11",
  "wheelDiameterMm": 56,
  "trackStuds": 24,
  "minimumDesignMarginLdu": 5,
  "rows": [
    {
      "travelStuds": 0.5,
      "attempts": 192,
      "candidates": 6,
      "alternatives": [
        "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-both--40/60/-55/75",
        "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-both--40/60/-25/75",
        "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-negative--40/60/-55/75",
        "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-positive--40/60/-55/75",
        "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-negative--40/60/-25/75",
        "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-positive--40/60/-25/75"
      ],
      "selected": "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-both--40/60/-55/75",
      "groups": [
        108,
        118,
        26,
        28
      ],
      "localSeats": [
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
      "bound": {
        "candidate": "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-both--40/60/-55/75",
        "route": "side-local-stopped",
        "sourcePartCount": 163,
        "sourceVertexOccurrences": 502008,
        "movingParts": 70,
        "verifiedReferenceTransforms": 815,
        "tyreBounds": [
          {
            "side": "negative",
            "angleDegrees": 4.248023,
            "minimumSupportLowerLdu": 62.131463,
            "minimumSupportSampleUpperLdu": 62.628138,
            "intervals": 16
          },
          {
            "side": "positive",
            "angleDegrees": 4.248023,
            "minimumSupportLowerLdu": 62.131463,
            "minimumSupportSampleUpperLdu": 62.628138,
            "intervals": 16
          }
        ],
        "hardwareCeilingLdu": 54.792311,
        "lowestHardware": "negative-front-moving-outer-collar",
        "continuousFrozenPhaseVerticalMarginLowerLdu": 7.339151,
        "intervalCountPerSide": 16,
        "numericalGuardLdu": 0.001,
        "groundClearanceAccepted": false,
        "sourceMotionAccepted": false,
        "physicalFitCertified": false,
        "vehicleInstalled": false
      },
      "cases": [
        {
          "pose": "neutral",
          "partCount": 163,
          "pairs": 13203,
          "coaxial": true,
          "pins": true,
          "stops": [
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
          "coaxial": true,
          "pins": true,
          "stops": [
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
            "planeLdu": 62.132463,
            "lowestNonWheel": "input-middle",
            "lowestNonWheelLdu": 50,
            "conservativeFullAssemblyMarginLdu": 12.132463,
            "groundClearanceAccepted": false
          },
          "nonMating": []
        },
        {
          "pose": "droop",
          "partCount": 163,
          "pairs": 13203,
          "coaxial": true,
          "pins": true,
          "stops": [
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
            "planeLdu": 82.132463,
            "lowestNonWheel": "negative-front-moving-outer-collar",
            "lowestNonWheelLdu": 54.79131,
            "conservativeFullAssemblyMarginLdu": 27.341153,
            "groundClearanceAccepted": false
          },
          "nonMating": []
        },
        {
          "pose": "split",
          "partCount": 163,
          "pairs": 13203,
          "coaxial": true,
          "pins": true,
          "stops": [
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
            "planeLdu": 62.132463,
            "lowestNonWheel": "positive-front-moving-outer-collar",
            "lowestNonWheelLdu": 54.79131,
            "conservativeFullAssemblyMarginLdu": 7.341153,
            "groundClearanceAccepted": false
          },
          "nonMating": []
        },
        {
          "pose": "split-reverse",
          "partCount": 163,
          "pairs": 13203,
          "coaxial": true,
          "pins": true,
          "stops": [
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
            "planeLdu": 62.132463,
            "lowestNonWheel": "negative-front-moving-outer-collar",
            "lowestNonWheelLdu": 54.79131,
            "conservativeFullAssemblyMarginLdu": 7.341153,
            "groundClearanceAccepted": false
          },
          "nonMating": []
        }
      ],
      "minSample": 7.341153,
      "finiteClear": true,
      "passesResearchReserve": true
    },
    {
      "travelStuds": 0.55,
      "attempts": 192,
      "candidates": 6,
      "alternatives": [
        "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-both--40/60/-55/75",
        "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-both--40/60/-25/75",
        "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-negative--40/60/-55/75",
        "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-positive--40/60/-55/75",
        "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-negative--40/60/-25/75",
        "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-positive--40/60/-25/75"
      ],
      "selected": "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-both--40/60/-55/75",
      "groups": [
        108,
        118,
        26,
        28
      ],
      "localSeats": [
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
      "bound": {
        "candidate": "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-both--40/60/-55/75",
        "route": "side-local-stopped",
        "sourcePartCount": 163,
        "sourceVertexOccurrences": 502008,
        "movingParts": 70,
        "verifiedReferenceTransforms": 815,
        "tyreBounds": [
          {
            "side": "negative",
            "angleDegrees": 4.673726,
            "minimumSupportLowerLdu": 61.335525,
            "minimumSupportSampleUpperLdu": 61.884047,
            "intervals": 16
          },
          {
            "side": "positive",
            "angleDegrees": 4.673726,
            "minimumSupportLowerLdu": 61.335525,
            "minimumSupportSampleUpperLdu": 61.884047,
            "intervals": 16
          }
        ],
        "hardwareCeilingLdu": 55.356587,
        "lowestHardware": "negative-front-moving-outer-collar",
        "continuousFrozenPhaseVerticalMarginLowerLdu": 5.978937,
        "intervalCountPerSide": 16,
        "numericalGuardLdu": 0.001,
        "groundClearanceAccepted": false,
        "sourceMotionAccepted": false,
        "physicalFitCertified": false,
        "vehicleInstalled": false
      },
      "cases": [
        {
          "pose": "neutral",
          "partCount": 163,
          "pairs": 13203,
          "coaxial": true,
          "pins": true,
          "stops": [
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
          "coaxial": true,
          "pins": true,
          "stops": [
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
            "planeLdu": 61.336525,
            "lowestNonWheel": "input-middle",
            "lowestNonWheelLdu": 50,
            "conservativeFullAssemblyMarginLdu": 11.336525,
            "groundClearanceAccepted": false
          },
          "nonMating": []
        },
        {
          "pose": "droop",
          "partCount": 163,
          "pairs": 13203,
          "coaxial": true,
          "pins": true,
          "stops": [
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
            "planeLdu": 83.336525,
            "lowestNonWheel": "negative-front-moving-outer-collar",
            "lowestNonWheelLdu": 55.355586,
            "conservativeFullAssemblyMarginLdu": 27.980939,
            "groundClearanceAccepted": false
          },
          "nonMating": []
        },
        {
          "pose": "split",
          "partCount": 163,
          "pairs": 13203,
          "coaxial": true,
          "pins": true,
          "stops": [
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
            "planeLdu": 61.336525,
            "lowestNonWheel": "positive-front-moving-outer-collar",
            "lowestNonWheelLdu": 55.355586,
            "conservativeFullAssemblyMarginLdu": 5.980939,
            "groundClearanceAccepted": false
          },
          "nonMating": []
        },
        {
          "pose": "split-reverse",
          "partCount": 163,
          "pairs": 13203,
          "coaxial": true,
          "pins": true,
          "stops": [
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
            "planeLdu": 61.336525,
            "lowestNonWheel": "negative-front-moving-outer-collar",
            "lowestNonWheelLdu": 55.355586,
            "conservativeFullAssemblyMarginLdu": 5.980939,
            "groundClearanceAccepted": false
          },
          "nonMating": []
        }
      ],
      "minSample": 5.980939,
      "finiteClear": true,
      "passesResearchReserve": true
    },
    {
      "travelStuds": 0.575,
      "attempts": 192,
      "candidates": 6,
      "alternatives": [
        "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-both--40/60/-55/75",
        "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-both--40/60/-25/75",
        "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-negative--40/60/-55/75",
        "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-positive--40/60/-55/75",
        "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-negative--40/60/-25/75",
        "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-positive--40/60/-25/75"
      ],
      "selected": "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-both--40/60/-55/75",
      "groups": [
        108,
        118,
        26,
        28
      ],
      "localSeats": [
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
      "bound": {
        "candidate": "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-both--40/60/-55/75",
        "route": "side-local-stopped",
        "sourcePartCount": 163,
        "sourceVertexOccurrences": 502008,
        "movingParts": 70,
        "verifiedReferenceTransforms": 815,
        "tyreBounds": [
          {
            "side": "negative",
            "angleDegrees": 4.886674,
            "minimumSupportLowerLdu": 60.936104,
            "minimumSupportSampleUpperLdu": 61.510706,
            "intervals": 16
          },
          {
            "side": "positive",
            "angleDegrees": 4.886674,
            "minimumSupportLowerLdu": 60.936104,
            "minimumSupportSampleUpperLdu": 61.510706,
            "intervals": 16
          }
        ],
        "hardwareCeilingLdu": 55.637707,
        "lowestHardware": "negative-front-moving-outer-collar",
        "continuousFrozenPhaseVerticalMarginLowerLdu": 5.298397,
        "intervalCountPerSide": 16,
        "numericalGuardLdu": 0.001,
        "groundClearanceAccepted": false,
        "sourceMotionAccepted": false,
        "physicalFitCertified": false,
        "vehicleInstalled": false
      },
      "cases": [
        {
          "pose": "neutral",
          "partCount": 163,
          "pairs": 13203,
          "coaxial": true,
          "pins": true,
          "stops": [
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
          "coaxial": true,
          "pins": true,
          "stops": [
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
            "planeLdu": 60.937105,
            "lowestNonWheel": "input-middle",
            "lowestNonWheelLdu": 50,
            "conservativeFullAssemblyMarginLdu": 10.937105,
            "groundClearanceAccepted": false
          },
          "nonMating": []
        },
        {
          "pose": "droop",
          "partCount": 163,
          "pairs": 13203,
          "coaxial": true,
          "pins": true,
          "stops": [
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
            "planeLdu": 83.937105,
            "lowestNonWheel": "negative-front-moving-outer-collar",
            "lowestNonWheelLdu": 55.636707,
            "conservativeFullAssemblyMarginLdu": 28.300398,
            "groundClearanceAccepted": false
          },
          "nonMating": []
        },
        {
          "pose": "split",
          "partCount": 163,
          "pairs": 13203,
          "coaxial": true,
          "pins": true,
          "stops": [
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
            "planeLdu": 60.937105,
            "lowestNonWheel": "positive-front-moving-outer-collar",
            "lowestNonWheelLdu": 55.636707,
            "conservativeFullAssemblyMarginLdu": 5.300398,
            "groundClearanceAccepted": false
          },
          "nonMating": []
        },
        {
          "pose": "split-reverse",
          "partCount": 163,
          "pairs": 13203,
          "coaxial": true,
          "pins": true,
          "stops": [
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
            "planeLdu": 60.937105,
            "lowestNonWheel": "negative-front-moving-outer-collar",
            "lowestNonWheelLdu": 55.636707,
            "conservativeFullAssemblyMarginLdu": 5.300398,
            "groundClearanceAccepted": false
          },
          "nonMating": []
        }
      ],
      "minSample": 5.300398,
      "finiteClear": true,
      "passesResearchReserve": true
    },
    {
      "travelStuds": 0.585,
      "attempts": 192,
      "candidates": 6,
      "alternatives": [
        "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-both--40/60/-55/75",
        "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-both--40/60/-25/75",
        "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-negative--40/60/-55/75",
        "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-positive--40/60/-55/75",
        "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-negative--40/60/-25/75",
        "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-positive--40/60/-25/75"
      ],
      "selected": "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-both--40/60/-55/75",
      "groups": [
        108,
        118,
        26,
        28
      ],
      "localSeats": [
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
      "bound": {
        "candidate": "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-both--40/60/-55/75",
        "route": "side-local-stopped",
        "sourcePartCount": 163,
        "sourceVertexOccurrences": 502008,
        "movingParts": 70,
        "verifiedReferenceTransforms": 815,
        "tyreBounds": [
          {
            "side": "negative",
            "angleDegrees": 4.971872,
            "minimumSupportLowerLdu": 60.776064,
            "minimumSupportSampleUpperLdu": 61.361127,
            "intervals": 16
          },
          {
            "side": "positive",
            "angleDegrees": 4.971872,
            "minimumSupportLowerLdu": 60.776064,
            "minimumSupportSampleUpperLdu": 61.361127,
            "intervals": 16
          }
        ],
        "hardwareCeilingLdu": 55.749965,
        "lowestHardware": "negative-front-moving-outer-collar",
        "continuousFrozenPhaseVerticalMarginLowerLdu": 5.026098,
        "intervalCountPerSide": 16,
        "numericalGuardLdu": 0.001,
        "groundClearanceAccepted": false,
        "sourceMotionAccepted": false,
        "physicalFitCertified": false,
        "vehicleInstalled": false
      },
      "cases": [
        {
          "pose": "neutral",
          "partCount": 163,
          "pairs": 13203,
          "coaxial": true,
          "pins": true,
          "stops": [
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
          "coaxial": true,
          "pins": true,
          "stops": [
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
            "planeLdu": 60.777065,
            "lowestNonWheel": "input-middle",
            "lowestNonWheelLdu": 50,
            "conservativeFullAssemblyMarginLdu": 10.777065,
            "groundClearanceAccepted": false
          },
          "nonMating": []
        },
        {
          "pose": "droop",
          "partCount": 163,
          "pairs": 13203,
          "coaxial": true,
          "pins": true,
          "stops": [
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
            "planeLdu": 84.177065,
            "lowestNonWheel": "negative-front-moving-outer-collar",
            "lowestNonWheelLdu": 55.748964,
            "conservativeFullAssemblyMarginLdu": 28.428101,
            "groundClearanceAccepted": false
          },
          "nonMating": []
        },
        {
          "pose": "split",
          "partCount": 163,
          "pairs": 13203,
          "coaxial": true,
          "pins": true,
          "stops": [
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
            "planeLdu": 60.777065,
            "lowestNonWheel": "positive-front-moving-outer-collar",
            "lowestNonWheelLdu": 55.748964,
            "conservativeFullAssemblyMarginLdu": 5.028101,
            "groundClearanceAccepted": false
          },
          "nonMating": []
        },
        {
          "pose": "split-reverse",
          "partCount": 163,
          "pairs": 13203,
          "coaxial": true,
          "pins": true,
          "stops": [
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
            "planeLdu": 60.777065,
            "lowestNonWheel": "negative-front-moving-outer-collar",
            "lowestNonWheelLdu": 55.748964,
            "conservativeFullAssemblyMarginLdu": 5.028101,
            "groundClearanceAccepted": false
          },
          "nonMating": []
        }
      ],
      "minSample": 5.028101,
      "finiteClear": true,
      "passesResearchReserve": true
    },
    {
      "travelStuds": 0.59,
      "attempts": 192,
      "candidates": 6,
      "alternatives": [
        "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-both--40/60/-55/75",
        "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-both--40/60/-25/75",
        "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-negative--40/60/-55/75",
        "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-positive--40/60/-55/75",
        "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-negative--40/60/-25/75",
        "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-positive--40/60/-25/75"
      ],
      "selected": "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-both--40/60/-55/75",
      "groups": [
        108,
        118,
        26,
        28
      ],
      "localSeats": [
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
      "bound": {
        "candidate": "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-both--40/60/-55/75",
        "route": "side-local-stopped",
        "sourcePartCount": 163,
        "sourceVertexOccurrences": 502008,
        "movingParts": 70,
        "verifiedReferenceTransforms": 815,
        "tyreBounds": [
          {
            "side": "negative",
            "angleDegrees": 5.014475,
            "minimumSupportLowerLdu": 60.695986,
            "minimumSupportSampleUpperLdu": 61.286285,
            "intervals": 16
          },
          {
            "side": "positive",
            "angleDegrees": 5.014475,
            "minimumSupportLowerLdu": 60.695986,
            "minimumSupportSampleUpperLdu": 61.286285,
            "intervals": 16
          }
        ],
        "hardwareCeilingLdu": 55.806053,
        "lowestHardware": "negative-front-moving-outer-collar",
        "continuousFrozenPhaseVerticalMarginLowerLdu": 4.889932,
        "intervalCountPerSide": 16,
        "numericalGuardLdu": 0.001,
        "groundClearanceAccepted": false,
        "sourceMotionAccepted": false,
        "physicalFitCertified": false,
        "vehicleInstalled": false
      },
      "cases": [
        {
          "pose": "neutral",
          "partCount": 163,
          "pairs": 13203,
          "coaxial": true,
          "pins": true,
          "stops": [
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
          "coaxial": true,
          "pins": true,
          "stops": [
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
            "planeLdu": 60.696987,
            "lowestNonWheel": "input-middle",
            "lowestNonWheelLdu": 50,
            "conservativeFullAssemblyMarginLdu": 10.696987,
            "groundClearanceAccepted": false
          },
          "nonMating": []
        },
        {
          "pose": "droop",
          "partCount": 163,
          "pairs": 13203,
          "coaxial": true,
          "pins": true,
          "stops": [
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
            "planeLdu": 84.296987,
            "lowestNonWheel": "negative-front-moving-outer-collar",
            "lowestNonWheelLdu": 55.805052,
            "conservativeFullAssemblyMarginLdu": 28.491935,
            "groundClearanceAccepted": false
          },
          "nonMating": []
        },
        {
          "pose": "split",
          "partCount": 163,
          "pairs": 13203,
          "coaxial": true,
          "pins": true,
          "stops": [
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
            "planeLdu": 60.696987,
            "lowestNonWheel": "positive-front-moving-outer-collar",
            "lowestNonWheelLdu": 55.805052,
            "conservativeFullAssemblyMarginLdu": 4.891935,
            "groundClearanceAccepted": false
          },
          "nonMating": []
        },
        {
          "pose": "split-reverse",
          "partCount": 163,
          "pairs": 13203,
          "coaxial": true,
          "pins": true,
          "stops": [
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
            "planeLdu": 60.696987,
            "lowestNonWheel": "negative-front-moving-outer-collar",
            "lowestNonWheelLdu": 55.805052,
            "conservativeFullAssemblyMarginLdu": 4.891935,
            "groundClearanceAccepted": false
          },
          "nonMating": []
        }
      ],
      "minSample": 4.891935,
      "finiteClear": true,
      "passesResearchReserve": false
    },
    {
      "travelStuds": 0.625,
      "attempts": 192,
      "candidates": 6,
      "alternatives": [
        "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-both--40/60/-55/75",
        "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-both--40/60/-25/75",
        "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-negative--40/60/-55/75",
        "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-positive--40/60/-55/75",
        "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-negative--40/60/-25/75",
        "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-positive--40/60/-25/75"
      ],
      "selected": "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-both--40/60/-55/75",
      "groups": [
        108,
        118,
        26,
        28
      ],
      "localSeats": [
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
      "bound": {
        "candidate": "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-both--40/60/-55/75",
        "route": "side-local-stopped",
        "sourcePartCount": 163,
        "sourceVertexOccurrences": 502008,
        "movingParts": 70,
        "verifiedReferenceTransforms": 815,
        "tyreBounds": [
          {
            "side": "negative",
            "angleDegrees": 5.312775,
            "minimumSupportLowerLdu": 60.134353,
            "minimumSupportSampleUpperLdu": 60.761424,
            "intervals": 16
          },
          {
            "side": "positive",
            "angleDegrees": 5.312775,
            "minimumSupportLowerLdu": 60.134353,
            "minimumSupportSampleUpperLdu": 60.761424,
            "intervals": 16
          }
        ],
        "hardwareCeilingLdu": 56.197908,
        "lowestHardware": "negative-front-moving-outer-collar",
        "continuousFrozenPhaseVerticalMarginLowerLdu": 3.936444,
        "intervalCountPerSide": 16,
        "numericalGuardLdu": 0.001,
        "groundClearanceAccepted": false,
        "sourceMotionAccepted": false,
        "physicalFitCertified": false,
        "vehicleInstalled": false
      },
      "cases": [
        {
          "pose": "neutral",
          "partCount": 163,
          "pairs": 13203,
          "coaxial": true,
          "pins": true,
          "stops": [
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
          "coaxial": true,
          "pins": true,
          "stops": [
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
            "planeLdu": 60.135354,
            "lowestNonWheel": "input-middle",
            "lowestNonWheelLdu": 50,
            "conservativeFullAssemblyMarginLdu": 10.135354,
            "groundClearanceAccepted": false
          },
          "nonMating": []
        },
        {
          "pose": "droop",
          "partCount": 163,
          "pairs": 13203,
          "coaxial": true,
          "pins": true,
          "stops": [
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
            "planeLdu": 85.135354,
            "lowestNonWheel": "negative-front-moving-outer-collar",
            "lowestNonWheelLdu": 56.196907,
            "conservativeFullAssemblyMarginLdu": 28.938447,
            "groundClearanceAccepted": false
          },
          "nonMating": []
        },
        {
          "pose": "split",
          "partCount": 163,
          "pairs": 13203,
          "coaxial": true,
          "pins": true,
          "stops": [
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
            "planeLdu": 60.135354,
            "lowestNonWheel": "positive-front-moving-outer-collar",
            "lowestNonWheelLdu": 56.196907,
            "conservativeFullAssemblyMarginLdu": 3.938447,
            "groundClearanceAccepted": false
          },
          "nonMating": []
        },
        {
          "pose": "split-reverse",
          "partCount": 163,
          "pairs": 13203,
          "coaxial": true,
          "pins": true,
          "stops": [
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
            "planeLdu": 60.135354,
            "lowestNonWheel": "negative-front-moving-outer-collar",
            "lowestNonWheelLdu": 56.196907,
            "conservativeFullAssemblyMarginLdu": 3.938447,
            "groundClearanceAccepted": false
          },
          "nonMating": []
        }
      ],
      "minSample": 3.938447,
      "finiteClear": true,
      "passesResearchReserve": false
    },
    {
      "travelStuds": 0.65,
      "attempts": 192,
      "candidates": 6,
      "alternatives": [
        "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-both--40/60/-55/75",
        "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-both--40/60/-25/75",
        "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-negative--40/60/-55/75",
        "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-positive--40/60/-55/75",
        "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-negative--40/60/-25/75",
        "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-positive--40/60/-25/75"
      ],
      "selected": "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-both--40/60/-55/75",
      "groups": [
        108,
        118,
        26,
        28
      ],
      "localSeats": [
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
      "bound": {
        "candidate": "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-both--40/60/-55/75",
        "route": "side-local-stopped",
        "sourcePartCount": 163,
        "sourceVertexOccurrences": 502008,
        "movingParts": 70,
        "verifiedReferenceTransforms": 815,
        "tyreBounds": [
          {
            "side": "negative",
            "angleDegrees": 5.525934,
            "minimumSupportLowerLdu": 59.732022,
            "minimumSupportSampleUpperLdu": 60.385481,
            "intervals": 16
          },
          {
            "side": "positive",
            "angleDegrees": 5.525934,
            "minimumSupportLowerLdu": 59.732022,
            "minimumSupportSampleUpperLdu": 60.385481,
            "intervals": 16
          }
        ],
        "hardwareCeilingLdu": 56.476987,
        "lowestHardware": "negative-front-moving-outer-collar",
        "continuousFrozenPhaseVerticalMarginLowerLdu": 3.255034,
        "intervalCountPerSide": 16,
        "numericalGuardLdu": 0.001,
        "groundClearanceAccepted": false,
        "sourceMotionAccepted": false,
        "physicalFitCertified": false,
        "vehicleInstalled": false
      },
      "cases": [
        {
          "pose": "neutral",
          "partCount": 163,
          "pairs": 13203,
          "coaxial": true,
          "pins": true,
          "stops": [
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
          "coaxial": true,
          "pins": true,
          "stops": [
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
            "planeLdu": 59.733023,
            "lowestNonWheel": "input-middle",
            "lowestNonWheelLdu": 50,
            "conservativeFullAssemblyMarginLdu": 9.733023,
            "groundClearanceAccepted": false
          },
          "nonMating": []
        },
        {
          "pose": "droop",
          "partCount": 163,
          "pairs": 13203,
          "coaxial": true,
          "pins": true,
          "stops": [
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
            "planeLdu": 85.733023,
            "lowestNonWheel": "negative-front-moving-outer-collar",
            "lowestNonWheelLdu": 56.475987,
            "conservativeFullAssemblyMarginLdu": 29.257036,
            "groundClearanceAccepted": false
          },
          "nonMating": []
        },
        {
          "pose": "split",
          "partCount": 163,
          "pairs": 13203,
          "coaxial": true,
          "pins": true,
          "stops": [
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
            "planeLdu": 59.733023,
            "lowestNonWheel": "positive-front-moving-outer-collar",
            "lowestNonWheelLdu": 56.475987,
            "conservativeFullAssemblyMarginLdu": 3.257036,
            "groundClearanceAccepted": false
          },
          "nonMating": []
        },
        {
          "pose": "split-reverse",
          "partCount": 163,
          "pairs": 13203,
          "coaxial": true,
          "pins": true,
          "stops": [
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
            "planeLdu": 59.733023,
            "lowestNonWheel": "negative-front-moving-outer-collar",
            "lowestNonWheelLdu": 56.475987,
            "conservativeFullAssemblyMarginLdu": 3.257036,
            "groundClearanceAccepted": false
          },
          "nonMating": []
        }
      ],
      "minSample": 3.257036,
      "finiteClear": true,
      "passesResearchReserve": false
    },
    {
      "travelStuds": 0.675,
      "attempts": 192,
      "candidates": 6,
      "alternatives": [
        "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-both--40/60/-55/75",
        "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-both--40/60/-25/75",
        "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-negative--40/60/-55/75",
        "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-positive--40/60/-55/75",
        "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-negative--40/60/-25/75",
        "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-positive--40/60/-25/75"
      ],
      "selected": "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-both--40/60/-55/75",
      "groups": [
        108,
        118,
        26,
        28
      ],
      "localSeats": [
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
      "bound": {
        "candidate": "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-both--40/60/-55/75",
        "route": "side-local-stopped",
        "sourcePartCount": 163,
        "sourceVertexOccurrences": 502008,
        "movingParts": 70,
        "verifiedReferenceTransforms": 815,
        "tyreBounds": [
          {
            "side": "negative",
            "angleDegrees": 5.73917,
            "minimumSupportLowerLdu": 59.328719,
            "minimumSupportSampleUpperLdu": 60.008667,
            "intervals": 16
          },
          {
            "side": "positive",
            "angleDegrees": 5.73917,
            "minimumSupportLowerLdu": 59.328719,
            "minimumSupportSampleUpperLdu": 60.008667,
            "intervals": 16
          }
        ],
        "hardwareCeilingLdu": 56.755385,
        "lowestHardware": "negative-front-moving-outer-collar",
        "continuousFrozenPhaseVerticalMarginLowerLdu": 2.573334,
        "intervalCountPerSide": 16,
        "numericalGuardLdu": 0.001,
        "groundClearanceAccepted": false,
        "sourceMotionAccepted": false,
        "physicalFitCertified": false,
        "vehicleInstalled": false
      },
      "cases": [
        {
          "pose": "neutral",
          "partCount": 163,
          "pairs": 13203,
          "coaxial": true,
          "pins": true,
          "stops": [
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
          "coaxial": true,
          "pins": true,
          "stops": [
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
            "planeLdu": 59.32972,
            "lowestNonWheel": "input-middle",
            "lowestNonWheelLdu": 50,
            "conservativeFullAssemblyMarginLdu": 9.32972,
            "groundClearanceAccepted": false
          },
          "nonMating": []
        },
        {
          "pose": "droop",
          "partCount": 163,
          "pairs": 13203,
          "coaxial": true,
          "pins": true,
          "stops": [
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
            "planeLdu": 86.32972,
            "lowestNonWheel": "negative-front-moving-outer-collar",
            "lowestNonWheelLdu": 56.754384,
            "conservativeFullAssemblyMarginLdu": 29.575336,
            "groundClearanceAccepted": false
          },
          "nonMating": []
        },
        {
          "pose": "split",
          "partCount": 163,
          "pairs": 13203,
          "coaxial": true,
          "pins": true,
          "stops": [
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
            "planeLdu": 59.32972,
            "lowestNonWheel": "positive-front-moving-outer-collar",
            "lowestNonWheelLdu": 56.754384,
            "conservativeFullAssemblyMarginLdu": 2.575336,
            "groundClearanceAccepted": false
          },
          "nonMating": []
        },
        {
          "pose": "split-reverse",
          "partCount": 163,
          "pairs": 13203,
          "coaxial": true,
          "pins": true,
          "stops": [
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
            "planeLdu": 59.32972,
            "lowestNonWheel": "negative-front-moving-outer-collar",
            "lowestNonWheelLdu": 56.754384,
            "conservativeFullAssemblyMarginLdu": 2.575336,
            "groundClearanceAccepted": false
          },
          "nonMating": []
        }
      ],
      "minSample": 2.575336,
      "finiteClear": true,
      "passesResearchReserve": false
    },
    {
      "travelStuds": 0.7,
      "attempts": 192,
      "candidates": 6,
      "alternatives": [
        "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-both--40/60/-55/75",
        "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-both--40/60/-25/75",
        "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-negative--40/60/-55/75",
        "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-positive--40/60/-55/75",
        "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-negative--40/60/-25/75",
        "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-positive--40/60/-25/75"
      ],
      "selected": "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-both--40/60/-55/75",
      "groups": [
        108,
        118,
        26,
        28
      ],
      "localSeats": [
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
      "bound": {
        "candidate": "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-both--40/60/-55/75",
        "route": "side-local-stopped",
        "sourcePartCount": 163,
        "sourceVertexOccurrences": 502008,
        "movingParts": 70,
        "verifiedReferenceTransforms": 815,
        "tyreBounds": [
          {
            "side": "negative",
            "angleDegrees": 5.952487,
            "minimumSupportLowerLdu": 58.924442,
            "minimumSupportSampleUpperLdu": 59.630982,
            "intervals": 16
          },
          {
            "side": "positive",
            "angleDegrees": 5.952487,
            "minimumSupportLowerLdu": 58.924442,
            "minimumSupportSampleUpperLdu": 59.630982,
            "intervals": 16
          }
        ],
        "hardwareCeilingLdu": 57.0331,
        "lowestHardware": "negative-front-moving-outer-collar",
        "continuousFrozenPhaseVerticalMarginLowerLdu": 1.891342,
        "intervalCountPerSide": 16,
        "numericalGuardLdu": 0.001,
        "groundClearanceAccepted": false,
        "sourceMotionAccepted": false,
        "physicalFitCertified": false,
        "vehicleInstalled": false
      },
      "cases": [
        {
          "pose": "neutral",
          "partCount": 163,
          "pairs": 13203,
          "coaxial": true,
          "pins": true,
          "stops": [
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
          "coaxial": true,
          "pins": true,
          "stops": [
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
            "planeLdu": 58.925443,
            "lowestNonWheel": "input-middle",
            "lowestNonWheelLdu": 50,
            "conservativeFullAssemblyMarginLdu": 8.925443,
            "groundClearanceAccepted": false
          },
          "nonMating": []
        },
        {
          "pose": "droop",
          "partCount": 163,
          "pairs": 13203,
          "coaxial": true,
          "pins": true,
          "stops": [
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
            "planeLdu": 86.925443,
            "lowestNonWheel": "negative-front-moving-outer-collar",
            "lowestNonWheelLdu": 57.0321,
            "conservativeFullAssemblyMarginLdu": 29.893343,
            "groundClearanceAccepted": false
          },
          "nonMating": []
        },
        {
          "pose": "split",
          "partCount": 163,
          "pairs": 13203,
          "coaxial": true,
          "pins": true,
          "stops": [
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
            "planeLdu": 58.925443,
            "lowestNonWheel": "positive-front-moving-outer-collar",
            "lowestNonWheelLdu": 57.0321,
            "conservativeFullAssemblyMarginLdu": 1.893343,
            "groundClearanceAccepted": false
          },
          "nonMating": []
        },
        {
          "pose": "split-reverse",
          "partCount": 163,
          "pairs": 13203,
          "coaxial": true,
          "pins": true,
          "stops": [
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
            "planeLdu": 58.925443,
            "lowestNonWheel": "negative-front-moving-outer-collar",
            "lowestNonWheelLdu": 57.0321,
            "conservativeFullAssemblyMarginLdu": 1.893343,
            "groundClearanceAccepted": false
          },
          "nonMating": []
        }
      ],
      "minSample": 1.893343,
      "finiteClear": true,
      "passesResearchReserve": false
    }
  ],
  "halfTurnAboutTransverseAxis": [
    {
      "f": {
        "id": "compact-mounted-premium-synthetic",
        "wheelDiameterMm": 81.6,
        "trackStuds": 24
      },
      "alt": {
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
        "hardwareCeilingLdu": 90.001,
        "lowestHardware": "input-middle",
        "continuousFrozenPhaseVerticalMarginLowerLdu": -0.93454,
        "intervalCountPerSide": 16,
        "numericalGuardLdu": 0.001,
        "groundClearanceAccepted": false,
        "sourceMotionAccepted": false,
        "physicalFitCertified": false,
        "vehicleInstalled": false
      },
      "rows": [
        {
          "pose": "neutral",
          "sourcePose": "neutral",
          "partCount": 163,
          "ground": {
            "planeLdu": 101.385368,
            "lowestNonWheel": "input-middle",
            "lowestNonWheelLdu": 90,
            "conservativeFullAssemblyMarginLdu": 11.385368,
            "groundClearanceAccepted": false
          }
        },
        {
          "pose": "bump",
          "sourcePose": "droop",
          "partCount": 163,
          "ground": {
            "planeLdu": 89.06746,
            "lowestNonWheel": "input-middle",
            "lowestNonWheelLdu": 90,
            "conservativeFullAssemblyMarginLdu": -0.93254,
            "groundClearanceAccepted": false
          }
        },
        {
          "pose": "droop",
          "sourcePose": "bump",
          "partCount": 163,
          "ground": {
            "planeLdu": 119.06746,
            "lowestNonWheel": "input-middle",
            "lowestNonWheelLdu": 90,
            "conservativeFullAssemblyMarginLdu": 29.06746,
            "groundClearanceAccepted": false
          }
        },
        {
          "pose": "split",
          "sourcePose": "split-reverse",
          "partCount": 163,
          "ground": {
            "planeLdu": 89.06746,
            "lowestNonWheel": "input-middle",
            "lowestNonWheelLdu": 90,
            "conservativeFullAssemblyMarginLdu": -0.93254,
            "groundClearanceAccepted": false
          }
        },
        {
          "pose": "split-reverse",
          "sourcePose": "split",
          "partCount": 163,
          "ground": {
            "planeLdu": 89.06746,
            "lowestNonWheel": "input-middle",
            "lowestNonWheelLdu": 90,
            "conservativeFullAssemblyMarginLdu": -0.93254,
            "groundClearanceAccepted": false
          }
        }
      ],
      "minSample": -0.93254
    },
    {
      "f": {
        "id": "compact-mounted-utility-synthetic",
        "wheelDiameterMm": 56,
        "trackStuds": 24
      },
      "alt": {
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
        "hardwareCeilingLdu": 90.001,
        "lowestHardware": "input-middle",
        "continuousFrozenPhaseVerticalMarginLowerLdu": -31.888035,
        "intervalCountPerSide": 16,
        "numericalGuardLdu": 0.001,
        "groundClearanceAccepted": false,
        "sourceMotionAccepted": false,
        "physicalFitCertified": false,
        "vehicleInstalled": false
      },
      "rows": [
        {
          "pose": "neutral",
          "sourcePose": "neutral",
          "partCount": 163,
          "ground": {
            "planeLdu": 70.000153,
            "lowestNonWheel": "input-middle",
            "lowestNonWheelLdu": 90,
            "conservativeFullAssemblyMarginLdu": -19.999847,
            "groundClearanceAccepted": false
          }
        },
        {
          "pose": "bump",
          "sourcePose": "droop",
          "partCount": 163,
          "ground": {
            "planeLdu": 58.113966,
            "lowestNonWheel": "input-middle",
            "lowestNonWheelLdu": 90,
            "conservativeFullAssemblyMarginLdu": -31.886034,
            "groundClearanceAccepted": false
          }
        },
        {
          "pose": "droop",
          "sourcePose": "bump",
          "partCount": 163,
          "ground": {
            "planeLdu": 88.113966,
            "lowestNonWheel": "input-middle",
            "lowestNonWheelLdu": 90,
            "conservativeFullAssemblyMarginLdu": -1.886034,
            "groundClearanceAccepted": false
          }
        },
        {
          "pose": "split",
          "sourcePose": "split-reverse",
          "partCount": 163,
          "ground": {
            "planeLdu": 58.113966,
            "lowestNonWheel": "input-middle",
            "lowestNonWheelLdu": 90,
            "conservativeFullAssemblyMarginLdu": -31.886034,
            "groundClearanceAccepted": false
          }
        },
        {
          "pose": "split-reverse",
          "sourcePose": "split",
          "partCount": 163,
          "ground": {
            "planeLdu": 58.113966,
            "lowestNonWheel": "input-middle",
            "lowestNonWheelLdu": 90,
            "conservativeFullAssemblyMarginLdu": -31.886034,
            "groundClearanceAccepted": false
          }
        }
      ],
      "minSample": -31.886034
    }
  ],
  "physicalFitCertified": false,
  "sourceMotionAccepted": false,
  "groundClearanceAccepted": false,
  "vehicleInstalled": false
};if(typeof module==='object'&&module.exports)module.exports=p;else root.TechnicCompactInputTravelSourceProfile=p;})(typeof globalThis!=='undefined'?globalThis:this);
