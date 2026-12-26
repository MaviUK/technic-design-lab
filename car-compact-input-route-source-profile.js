(function(root){const p={
  "schema": "technic-compact-input-route-source-v2",
  "release": "2026-11",
  "fixtures": [
    {
      "id": "compact-mounted-premium-synthetic",
      "wheelDiameterMm": 81.6,
      "trackStuds": 24,
      "travelStuds": 0.75,
      "continuous": {
        "candidate": "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input--40/60/-55/45/-45/55",
        "route": "downward-offset",
        "sourcePartCount": 172,
        "sourceVertexOccurrences": 502524,
        "movingParts": 70,
        "verifiedReferenceTransforms": 860,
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
        "hardwareCeilingLdu": 69.001,
        "lowestHardware": "input-adapter-negative",
        "continuousFrozenPhaseVerticalMarginLowerLdu": 20.06546,
        "intervalCountPerSide": 16,
        "numericalGuardLdu": 0.001,
        "groundClearanceAccepted": false,
        "sourceMotionAccepted": false,
        "physicalFitCertified": false,
        "vehicleInstalled": false
      },
      "localSearch": {
        "attempts": 64,
        "candidates": 2,
        "rejections": {
          "First registration graph rejected": 10,
          "New seat overlaps a retained actual key stack": 16,
          "No full-key cradle rail for the retained seats.": 3,
          "Second registration graph rejected": 27,
          "Reserved source corridor rejected": 6
        }
      },
      "localCases": [
        {
          "candidate": "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local--40/60/-55/75",
          "pose": "neutral",
          "partCount": 165,
          "pairs": 13530,
          "minimumGroundMarginLdu": 51.385368,
          "nonMating": []
        },
        {
          "candidate": "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local--40/60/-55/75",
          "pose": "droop",
          "partCount": 165,
          "pairs": 13530,
          "minimumGroundMarginLdu": 61.48198,
          "nonMating": [
            {
              "pair": [
                "positive-rear-moving-rail",
                "input-local-rail-positive"
              ],
              "kind": "new-input-non-mating",
              "trianglePairs": 114
            }
          ]
        },
        {
          "candidate": "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local--40/60/-25/75",
          "pose": "neutral",
          "partCount": 167,
          "pairs": 13861,
          "minimumGroundMarginLdu": 51.385368,
          "nonMating": []
        },
        {
          "candidate": "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local--40/60/-25/75",
          "pose": "droop",
          "partCount": 167,
          "pairs": 13861,
          "minimumGroundMarginLdu": 61.48198,
          "nonMating": [
            {
              "pair": [
                "positive-rear-moving-rail",
                "input-local-rail-positive"
              ],
              "kind": "new-input-non-mating",
              "trianglePairs": 114
            }
          ]
        }
      ],
      "directMount": {
        "candidates": 0,
        "attempts": [
          {
            "fixed": 50,
            "status": "withheld",
            "reason": "Exact neutral mapped mounting graph rejected.",
            "issues": [
              {
                "code": "BODY_OVERLAP",
                "parts": [
                  "negative-front-fixed-arm",
                  "negative-front-moving-inner-collar"
                ]
              },
              {
                "code": "BODY_OVERLAP",
                "parts": [
                  "negative-rear-fixed-arm",
                  "negative-rear-moving-inner-collar"
                ]
              },
              {
                "code": "BODY_OVERLAP",
                "parts": [
                  "positive-front-fixed-arm",
                  "positive-front-moving-inner-collar"
                ]
              },
              {
                "code": "BODY_OVERLAP",
                "parts": [
                  "positive-rear-fixed-arm",
                  "positive-rear-moving-inner-collar"
                ]
              }
            ],
            "marginLdu": null
          },
          {
            "fixed": 50,
            "status": "withheld",
            "reason": "No full-key shaft for front-fixed-cradle-rail",
            "issues": [],
            "marginLdu": null
          },
          {
            "fixed": 55,
            "status": "withheld",
            "reason": "Mounted structure intrudes into conservative wheel, case or reserved input corridor.",
            "issues": [],
            "marginLdu": -1.5
          },
          {
            "fixed": 60,
            "status": "withheld",
            "reason": "Mounted structure intrudes into conservative wheel, case or reserved input corridor.",
            "issues": [],
            "marginLdu": -1.5
          },
          {
            "fixed": 65,
            "status": "withheld",
            "reason": "Mounted structure intrudes into conservative wheel, case or reserved input corridor.",
            "issues": [],
            "marginLdu": -1.5
          }
        ]
      }
    },
    {
      "id": "compact-mounted-utility-synthetic",
      "wheelDiameterMm": 56,
      "trackStuds": 24,
      "travelStuds": 0.75,
      "continuous": {
        "candidate": "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input--40/60/-55/45/-45/55",
        "route": "downward-offset",
        "sourcePartCount": 172,
        "sourceVertexOccurrences": 514272,
        "movingParts": 70,
        "verifiedReferenceTransforms": 860,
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
        "hardwareCeilingLdu": 69.001,
        "lowestHardware": "input-adapter-negative",
        "continuousFrozenPhaseVerticalMarginLowerLdu": -10.888035,
        "intervalCountPerSide": 16,
        "numericalGuardLdu": 0.001,
        "groundClearanceAccepted": false,
        "sourceMotionAccepted": false,
        "physicalFitCertified": false,
        "vehicleInstalled": false
      },
      "localSearch": {
        "attempts": 64,
        "candidates": 2,
        "rejections": {
          "First registration graph rejected": 10,
          "New seat overlaps a retained actual key stack": 16,
          "No full-key cradle rail for the retained seats.": 3,
          "Second registration graph rejected": 27,
          "Reserved source corridor rejected": 6
        }
      },
      "localCases": [
        {
          "candidate": "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local--40/60/-55/75",
          "pose": "neutral",
          "partCount": 165,
          "pairs": 13530,
          "minimumGroundMarginLdu": 20.000153,
          "nonMating": []
        },
        {
          "candidate": "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local--40/60/-55/75",
          "pose": "droop",
          "partCount": 165,
          "pairs": 13530,
          "minimumGroundMarginLdu": 30.528486,
          "nonMating": [
            {
              "pair": [
                "positive-rear-moving-rail",
                "input-local-rail-positive"
              ],
              "kind": "new-input-non-mating",
              "trianglePairs": 114
            }
          ]
        },
        {
          "candidate": "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local--40/60/-25/75",
          "pose": "neutral",
          "partCount": 167,
          "pairs": 13861,
          "minimumGroundMarginLdu": 20.000153,
          "nonMating": []
        },
        {
          "candidate": "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local--40/60/-25/75",
          "pose": "droop",
          "partCount": 167,
          "pairs": 13861,
          "minimumGroundMarginLdu": 30.528486,
          "nonMating": [
            {
              "pair": [
                "positive-rear-moving-rail",
                "input-local-rail-positive"
              ],
              "kind": "new-input-non-mating",
              "trianglePairs": 114
            }
          ]
        }
      ],
      "directMount": {
        "candidates": 0,
        "attempts": [
          {
            "fixed": 50,
            "status": "withheld",
            "reason": "Exact neutral mapped mounting graph rejected.",
            "issues": [
              {
                "code": "BODY_OVERLAP",
                "parts": [
                  "negative-front-fixed-arm",
                  "negative-front-moving-inner-collar"
                ]
              },
              {
                "code": "BODY_OVERLAP",
                "parts": [
                  "negative-rear-fixed-arm",
                  "negative-rear-moving-inner-collar"
                ]
              },
              {
                "code": "BODY_OVERLAP",
                "parts": [
                  "positive-front-fixed-arm",
                  "positive-front-moving-inner-collar"
                ]
              },
              {
                "code": "BODY_OVERLAP",
                "parts": [
                  "positive-rear-fixed-arm",
                  "positive-rear-moving-inner-collar"
                ]
              }
            ],
            "marginLdu": null
          },
          {
            "fixed": 50,
            "status": "withheld",
            "reason": "No full-key shaft for front-fixed-cradle-rail",
            "issues": [],
            "marginLdu": null
          },
          {
            "fixed": 55,
            "status": "withheld",
            "reason": "Exact neutral mapped mounting graph rejected.",
            "issues": [
              {
                "code": "BODY_OVERLAP",
                "parts": [
                  "negative-front-fixed-arm",
                  "negative-front-moving-inner-collar"
                ]
              },
              {
                "code": "BODY_OVERLAP",
                "parts": [
                  "negative-rear-fixed-arm",
                  "negative-rear-moving-inner-collar"
                ]
              },
              {
                "code": "BODY_OVERLAP",
                "parts": [
                  "positive-front-fixed-arm",
                  "positive-front-moving-inner-collar"
                ]
              },
              {
                "code": "BODY_OVERLAP",
                "parts": [
                  "positive-rear-fixed-arm",
                  "positive-rear-moving-inner-collar"
                ]
              }
            ],
            "marginLdu": null
          },
          {
            "fixed": 60,
            "status": "withheld",
            "reason": "Exact neutral mapped mounting graph rejected.",
            "issues": [
              {
                "code": "BODY_OVERLAP",
                "parts": [
                  "negative-front-fixed-arm",
                  "negative-front-moving-inner-collar"
                ]
              },
              {
                "code": "BODY_OVERLAP",
                "parts": [
                  "negative-rear-fixed-arm",
                  "negative-rear-moving-inner-collar"
                ]
              },
              {
                "code": "BODY_OVERLAP",
                "parts": [
                  "positive-front-fixed-arm",
                  "positive-front-moving-inner-collar"
                ]
              },
              {
                "code": "BODY_OVERLAP",
                "parts": [
                  "positive-rear-fixed-arm",
                  "positive-rear-moving-inner-collar"
                ]
              }
            ],
            "marginLdu": null
          },
          {
            "fixed": 65,
            "status": "withheld",
            "reason": "Exact neutral mapped mounting graph rejected.",
            "issues": [
              {
                "code": "BODY_OVERLAP",
                "parts": [
                  "negative-front-fixed-arm",
                  "negative-front-moving-inner-collar"
                ]
              },
              {
                "code": "BODY_OVERLAP",
                "parts": [
                  "negative-rear-fixed-arm",
                  "negative-rear-moving-inner-collar"
                ]
              },
              {
                "code": "BODY_OVERLAP",
                "parts": [
                  "positive-front-fixed-arm",
                  "positive-front-moving-inner-collar"
                ]
              },
              {
                "code": "BODY_OVERLAP",
                "parts": [
                  "positive-rear-fixed-arm",
                  "positive-rear-moving-inner-collar"
                ]
              }
            ],
            "marginLdu": null
          }
        ]
      }
    }
  ],
  "collarSlice": {
    "collarPart": "32123a",
    "collarPositionLdu": [
      20,
      40,
      35
    ],
    "crownPart": "65413",
    "caseShiftRangeLdu": [
      0.5,
      3
    ],
    "sliceWidthLdu": 0.125,
    "slices": 80,
    "worstIntervalLdu": [
      30,
      30.125
    ],
    "crownRadialUpperLdu": 36.291708,
    "collarRadialLowerLdu": 35.749463,
    "guardedGapLowerLdu": -0.543245,
    "clearanceAccepted": false
  },
  "physicalFitCertified": false,
  "groundClearanceAccepted": false,
  "sourceMotionAccepted": false,
  "vehicleInstalled": false
};if(typeof module==='object'&&module.exports)module.exports=p;else root.TechnicCompactInputRouteSourceProfile=p;})(typeof globalThis!=='undefined'?globalThis:this);
