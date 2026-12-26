/* Generated exact source search and bounded ground evidence; full arrays independently reproduced in CI. */
(function(root){const data={
  "schema": "technic-compact-shock-mount-study-v1",
  "fixtures": {
    "56": {
      "schema": "technic-compact-shock-mount-source-v1",
      "sourceRelease": "2026-11",
      "fixture": {
        "wheelDiameterMm": 56,
        "trackStuds": 24,
        "verticalTravelEachWayStuds": 0.575
      },
      "baseCandidate": "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-both--40/60/-55/75",
      "baseSourcePartCount": 163,
      "ports": {
        "roundLongitudinal": 78,
        "nominalUnused": 20,
        "fixedUnused": 16,
        "movingUnused": 4,
        "frameUnused": 4
      },
      "pinSource": {
        "id": "6558",
        "rootSha256": "28d5dfb1009599f84edfae076be13eb648bbfae32cdba57b12b7d7829465057c",
        "bundleSha256": "cdbf9ca5c8691d95ce75324a3e5211cc1ab796799c6e75d1e065d75b1181021e",
        "bounds": {
          "min": [
            -30,
            -7.801,
            -8.000531
          ],
          "max": [
            30,
            7.801,
            8.000531
          ]
        },
        "triangles": 2144
      },
      "search": {
        "upperBrackets": 2450,
        "movingBrackets": 672,
        "directLower": 24,
        "movingEyeOptions": 5120,
        "upperEyeOptions": 42808,
        "counters": {
          "direct": {
            "eligible": 301,
            "stationaryRejected": 301,
            "movingRejected": 0,
            "rigidRejected": 0,
            "neutralPass": 0
          },
          "compound": {
            "eligible": 2352,
            "stationaryRejected": 473,
            "movingRejected": 0,
            "rigidRejected": 1266,
            "neutralPass": 613
          }
        },
        "stationarySourceBracketsChecked": 263,
        "movingSourceBracketsChecked": 77,
        "observedFirstRejections": [
          {
            "reason": "rigidRejected:lower-pin/negative-rear-fixed-mount-pin-2",
            "count": 4,
            "witness": {
              "lower": "32526:80,-60,-105:0,-1,0,0,0,1,-1,0,0:1:negative-rear:4:-1",
              "upper": "32526:80,-20,-60:0,-1,0,0,0,-1,1,0,0:-1:1:-1",
              "lowerEye": [
                60,
                -20,
                -105
              ],
              "upperEye": [
                60,
                -100,
                -40
              ],
              "span": {
                "ok": true,
                "reason": null,
                "minimumSpanLdu": 102.068888,
                "maximumSpanLdu": 104.216222,
                "bumpSpanLdu": 102.068888,
                "droopSpanLdu": 104.216222,
                "strokeLdu": 2.147334,
                "strokeReserveLdu": 3.283778,
                "interiorExtrema": 0
              }
            }
          },
          {
            "reason": "rigidRejected:lower-pin/negative-rear-moving-arm",
            "count": 560,
            "witness": {
              "lower": "32140:80,20,-105:0,-1,0,-1,0,0,0,0,-1:1:negative-rear:3:-1",
              "upper": "32140:80,-100,-60:0,-1,0,0,0,1,-1,0,0:-1:4:-1",
              "lowerEye": [
                60,
                20,
                -165
              ],
              "upperEye": [
                60,
                -40,
                -80
              ],
              "span": {
                "ok": true,
                "reason": null,
                "minimumSpanLdu": 102.394218,
                "maximumSpanLdu": 105.508215,
                "bumpSpanLdu": 102.394218,
                "droopSpanLdu": 105.508215,
                "strokeLdu": 3.113996,
                "strokeReserveLdu": 1.991785,
                "interiorExtrema": 0
              }
            }
          },
          {
            "reason": "rigidRejected:lower-pin/positive-rear-fixed-mount-pin-2",
            "count": 2,
            "witness": {
              "lower": "32526:80,-60,105:0,1,0,0,0,1,1,0,0:1:positive-rear:4:-1",
              "upper": "32526:80,-80,20:0,1,0,1,0,0,0,0,-1:-1:6:-1",
              "lowerEye": [
                60,
                -20,
                105
              ],
              "upperEye": [
                60,
                -80,
                20
              ],
              "span": {
                "ok": true,
                "reason": null,
                "minimumSpanLdu": 102.698598,
                "maximumSpanLdu": 105.481094,
                "bumpSpanLdu": 102.698598,
                "droopSpanLdu": 105.481094,
                "strokeLdu": 2.782496,
                "strokeReserveLdu": 2.018906,
                "interiorExtrema": 0
              }
            }
          },
          {
            "reason": "rigidRejected:moving-bracket/upper-bracket",
            "count": 2,
            "witness": {
              "lower": "32140:80,-40,-145:0,1,0,0,0,1,1,0,0:1:negative-rear:2:-1",
              "upper": "32526:80,-40,-140:0,1,0,-1,0,0,0,0,1:-1:1:-1",
              "lowerEye": [
                60,
                0,
                -145
              ],
              "upperEye": [
                60,
                -60,
                -60
              ],
              "span": {
                "ok": true,
                "reason": null,
                "minimumSpanLdu": 101.995223,
                "maximumSpanLdu": 105.928294,
                "bumpSpanLdu": 101.995223,
                "droopSpanLdu": 105.928294,
                "strokeLdu": 3.93307,
                "strokeReserveLdu": 1.571706,
                "interiorExtrema": 0
              }
            }
          },
          {
            "reason": "rigidRejected:shock-cylinder/input-middle",
            "count": 176,
            "witness": {
              "lower": "32526:80,-60,-105:0,-1,0,0,0,1,-1,0,0:1:negative-rear:4:1",
              "upper": "32526:120,-20,-60:0,-1,0,0,0,-1,1,0,0:1:1:-1",
              "lowerEye": [
                100,
                -20,
                -105
              ],
              "upperEye": [
                100,
                -100,
                -40
              ],
              "span": {
                "ok": true,
                "reason": null,
                "minimumSpanLdu": 102.068888,
                "maximumSpanLdu": 104.216222,
                "bumpSpanLdu": 102.068888,
                "droopSpanLdu": 104.216222,
                "strokeLdu": 2.147334,
                "strokeReserveLdu": 3.283778,
                "interiorExtrema": 0
              }
            }
          },
          {
            "reason": "rigidRejected:shock-cylinder/negative-front-moving-arm",
            "count": 3,
            "witness": {
              "lower": "32140:-80,20,-105:0,-1,0,-1,0,0,0,0,-1:-1:negative-front:4:1",
              "upper": "negative-front-fixed-arm:1:-1",
              "lowerEye": [
                -60,
                0,
                -165
              ],
              "upperEye": [
                -60,
                -20,
                -65
              ],
              "span": {
                "ok": true,
                "reason": null,
                "minimumSpanLdu": 100.886611,
                "maximumSpanLdu": 102.893134,
                "bumpSpanLdu": 100.886611,
                "droopSpanLdu": 102.893134,
                "strokeLdu": 2.006524,
                "strokeReserveLdu": 4.606866,
                "interiorExtrema": 0
              }
            }
          },
          {
            "reason": "rigidRejected:shock-cylinder/negative-rear-moving-arm",
            "count": 24,
            "witness": {
              "lower": "32140:80,80,-125:0,1,0,0,0,-1,-1,0,0:1:negative-rear:1:-1",
              "upper": "32526:80,-40,-140:0,1,0,-1,0,0,0,0,1:-1:5:-1",
              "lowerEye": [
                60,
                60,
                -125
              ],
              "upperEye": [
                60,
                -40,
                -120
              ],
              "span": {
                "ok": true,
                "reason": null,
                "minimumSpanLdu": 98.590587,
                "maximumSpanLdu": 101.485778,
                "bumpSpanLdu": 98.590587,
                "droopSpanLdu": 101.485778,
                "strokeLdu": 2.895191,
                "strokeReserveLdu": 6.014222,
                "interiorExtrema": 0
              }
            }
          },
          {
            "reason": "rigidRejected:shock-cylinder/positive-front-moving-arm",
            "count": 3,
            "witness": {
              "lower": "32140:-80,20,105:0,1,0,-1,0,0,0,0,1:-1:positive-front:4:1",
              "upper": "positive-front-fixed-arm:1:-1",
              "lowerEye": [
                -60,
                0,
                165
              ],
              "upperEye": [
                -60,
                -20,
                65
              ],
              "span": {
                "ok": true,
                "reason": null,
                "minimumSpanLdu": 100.886611,
                "maximumSpanLdu": 102.893134,
                "bumpSpanLdu": 100.886611,
                "droopSpanLdu": 102.893134,
                "strokeLdu": 2.006524,
                "strokeReserveLdu": 4.606866,
                "interiorExtrema": 0
              }
            }
          },
          {
            "reason": "rigidRejected:shock-cylinder/positive-rear-moving-arm",
            "count": 3,
            "witness": {
              "lower": "32140:80,20,105:0,1,0,-1,0,0,0,0,1:1:positive-rear:4:-1",
              "upper": "positive-rear-fixed-arm:1:1",
              "lowerEye": [
                60,
                0,
                165
              ],
              "upperEye": [
                60,
                -20,
                65
              ],
              "span": {
                "ok": true,
                "reason": null,
                "minimumSpanLdu": 100.886611,
                "maximumSpanLdu": 102.893134,
                "bumpSpanLdu": 100.886611,
                "droopSpanLdu": 102.893134,
                "strokeLdu": 2.006524,
                "strokeReserveLdu": 4.606866,
                "interiorExtrema": 0
              }
            }
          },
          {
            "reason": "rigidRejected:shock-piston/negative-rear-moving-arm",
            "count": 64,
            "witness": {
              "lower": "32316:80,20,-145:0,-1,0,-1,0,0,0,0,-1:1:negative-rear:4:-1",
              "upper": "32526:80,-120,-60:0,-1,0,0,0,1,-1,0,0:-1:2:-1",
              "lowerEye": [
                60,
                20,
                -185
              ],
              "upperEye": [
                60,
                -40,
                -100
              ],
              "span": {
                "ok": true,
                "reason": null,
                "minimumSpanLdu": 101.430411,
                "maximumSpanLdu": 106.510208,
                "bumpSpanLdu": 101.430411,
                "droopSpanLdu": 106.510208,
                "strokeLdu": 5.079798,
                "strokeReserveLdu": 0.989792,
                "interiorExtrema": 0
              }
            }
          },
          {
            "reason": "rigidRejected:upper-shock-pin/input-middle",
            "count": 390,
            "witness": {
              "lower": "32526:80,-60,-105:0,-1,0,0,0,1,-1,0,0:1:negative-rear:4:1",
              "upper": "32526:120,0,-60:0,-1,0,0,0,-1,1,0,0:1:2:-1",
              "lowerEye": [
                100,
                -20,
                -105
              ],
              "upperEye": [
                100,
                -80,
                -20
              ],
              "span": {
                "ok": true,
                "reason": null,
                "minimumSpanLdu": 102.698598,
                "maximumSpanLdu": 105.481094,
                "bumpSpanLdu": 102.698598,
                "droopSpanLdu": 105.481094,
                "strokeLdu": 2.782496,
                "strokeReserveLdu": 2.018906,
                "interiorExtrema": 0
              }
            }
          },
          {
            "reason": "rigidRejected:upper-shock-pin/moving-bracket",
            "count": 2,
            "witness": {
              "lower": "32526:80,20,-185:0,1,0,-1,0,0,0,0,1:1:negative-rear:6:1",
              "upper": "32526:120,-100,-60:0,-1,0,0,0,1,-1,0,0:1:2:-1",
              "lowerEye": [
                100,
                20,
                -185
              ],
              "upperEye": [
                100,
                -20,
                -100
              ],
              "span": {
                "ok": true,
                "reason": null,
                "minimumSpanLdu": 92.539876,
                "maximumSpanLdu": 95.261429,
                "bumpSpanLdu": 92.539876,
                "droopSpanLdu": 95.261429,
                "strokeLdu": 2.721553,
                "strokeReserveLdu": 0.039876,
                "interiorExtrema": 0
              }
            }
          },
          {
            "reason": "rigidRejected:upper-shock-pin/negative-rear-fixed-arm",
            "count": 33,
            "witness": {
              "lower": "32526:80,20,-105:0,1,0,1,0,0,0,0,-1:1:negative-rear:1:-1",
              "upper": "32526:80,-100,-60:0,-1,0,0,0,1,-1,0,0:-1:2:-1",
              "lowerEye": [
                60,
                40,
                -185
              ],
              "upperEye": [
                60,
                -20,
                -100
              ],
              "span": {
                "ok": true,
                "reason": null,
                "minimumSpanLdu": 102.848227,
                "maximumSpanLdu": 105.141784,
                "bumpSpanLdu": 102.848227,
                "droopSpanLdu": 105.141784,
                "strokeLdu": 2.293557,
                "strokeReserveLdu": 2.358216,
                "interiorExtrema": 0
              }
            }
          },
          {
            "reason": "stationaryRejected:bracket/input-middle",
            "count": 173,
            "witness": {
              "lower": "positive-rear-moving-mount-pin-2:1",
              "upper": "32526:100,-60,100:0,1,0,1,0,0,0,0,-1:-1:5:-1",
              "lowerEye": [
                80,
                20,
                145
              ],
              "upperEye": [
                80,
                -60,
                80
              ],
              "span": {
                "ok": true,
                "reason": null,
                "minimumSpanLdu": 101.416482,
                "maximumSpanLdu": 104.559602,
                "bumpSpanLdu": 101.416482,
                "droopSpanLdu": 104.559602,
                "strokeLdu": 3.143119,
                "strokeReserveLdu": 2.940398,
                "interiorExtrema": 0
              }
            }
          },
          {
            "reason": "stationaryRejected:bracket/input-root-pin-negative",
            "count": 8,
            "witness": {
              "lower": "32140:80,-40,-145:0,1,0,0,0,1,1,0,0:1:negative-rear:2:-1",
              "upper": "32526:80,-80,-60:0,1,0,0,0,1,1,0,0:-1:5:-1",
              "lowerEye": [
                60,
                0,
                -145
              ],
              "upperEye": [
                60,
                -60,
                -60
              ],
              "span": {
                "ok": true,
                "reason": null,
                "minimumSpanLdu": 101.995223,
                "maximumSpanLdu": 105.928294,
                "bumpSpanLdu": 101.995223,
                "droopSpanLdu": 105.928294,
                "strokeLdu": 3.93307,
                "strokeReserveLdu": 1.571706,
                "interiorExtrema": 0
              }
            }
          },
          {
            "reason": "stationaryRejected:bracket/input-station-a",
            "count": 446,
            "witness": {
              "lower": "32140:80,20,-105:0,1,0,1,0,0,0,0,-1:1:negative-rear:4:-1",
              "upper": "32526:80,40,-60:0,1,0,0,0,-1,-1,0,0:-1:2:-1",
              "lowerEye": [
                60,
                40,
                -165
              ],
              "upperEye": [
                60,
                -40,
                -100
              ],
              "span": {
                "ok": true,
                "reason": null,
                "minimumSpanLdu": 101.174961,
                "maximumSpanLdu": 104.814132,
                "bumpSpanLdu": 101.174961,
                "droopSpanLdu": 104.814132,
                "strokeLdu": 3.639171,
                "strokeReserveLdu": 2.685868,
                "interiorExtrema": 0
              }
            }
          },
          {
            "reason": "stationaryRejected:bracket/input-station-b",
            "count": 19,
            "witness": {
              "lower": "32526:80,-60,-105:0,-1,0,0,0,1,-1,0,0:1:negative-rear:4:1",
              "upper": "32526:120,-80,20:0,1,0,1,0,0,0,0,-1:1:4:-1",
              "lowerEye": [
                100,
                -20,
                -105
              ],
              "upperEye": [
                100,
                -80,
                -20
              ],
              "span": {
                "ok": true,
                "reason": null,
                "minimumSpanLdu": 102.698598,
                "maximumSpanLdu": 105.481094,
                "bumpSpanLdu": 102.698598,
                "droopSpanLdu": 105.481094,
                "strokeLdu": 2.782496,
                "strokeReserveLdu": 2.018906,
                "interiorExtrema": 0
              }
            }
          },
          {
            "reason": "stationaryRejected:bracket/negative-rim",
            "count": 48,
            "witness": {
              "lower": "negative-rear-moving-mount-pin-1:-1",
              "upper": "32278:40,40,-80:0,-1,0,-1,0,0,0,0,-1:-1:14:-1",
              "lowerEye": [
                20,
                20,
                -125
              ],
              "upperEye": [
                20,
                40,
                -220
              ],
              "span": {
                "ok": true,
                "reason": null,
                "minimumSpanLdu": 95.874817,
                "maximumSpanLdu": 98.504273,
                "bumpSpanLdu": 95.874817,
                "droopSpanLdu": 98.504273,
                "strokeLdu": 2.629455,
                "strokeReserveLdu": 3.374817,
                "interiorExtrema": 0
              }
            }
          },
          {
            "reason": "stationaryRejected:bracket/positive-rim",
            "count": 80,
            "witness": {
              "lower": "positive-rear-moving-mount-pin-1:-1",
              "upper": "32278:40,40,100:0,-1,0,-1,0,0,0,0,-1:-1:1:-1",
              "lowerEye": [
                20,
                20,
                125
              ],
              "upperEye": [
                20,
                40,
                220
              ],
              "span": {
                "ok": true,
                "reason": null,
                "minimumSpanLdu": 95.874817,
                "maximumSpanLdu": 98.504273,
                "bumpSpanLdu": 95.874817,
                "droopSpanLdu": 98.504273,
                "strokeLdu": 2.629455,
                "strokeReserveLdu": 3.374817,
                "interiorExtrema": 0
              }
            }
          }
        ],
        "neutralPassBySide": {
          "negative": 613,
          "positive": 0
        },
        "neutralPassesTotal": 613,
        "distinctNeutralEyePairs": 27,
        "neutralPassDigest": "dac25e2ea1ba58bcf2f2be41edd04da417f1317c55a78c320add3e71ff708ab2",
        "neutralWitnesses": [
          {
            "side": "negative",
            "lower": "32140:80,80,-125:0,1,0,0,0,-1,-1,0,0:1:negative-rear:1:1",
            "upper": "32526:120,-40,-140:0,1,0,-1,0,0,0,0,1:1:5:-1",
            "lowerEye": [
              100,
              60,
              -125
            ],
            "upperEye": [
              100,
              -40,
              -120
            ],
            "span": {
              "ok": true,
              "reason": null,
              "minimumSpanLdu": 98.590587,
              "maximumSpanLdu": 101.485778,
              "bumpSpanLdu": 98.590587,
              "droopSpanLdu": 101.485778,
              "strokeLdu": 2.895191,
              "strokeReserveLdu": 6.014222,
              "interiorExtrema": 0
            },
            "lowerPin": {
              "id": "lower-pin",
              "part": "3673",
              "modelId": "3673",
              "position": [
                90,
                60,
                -125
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
              "colour": "7",
              "movingSide": "negative"
            },
            "upperPin": {
              "id": "upper-shock-pin",
              "part": "3673",
              "modelId": "3673",
              "position": [
                110,
                -40,
                -120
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
              "colour": "7",
              "movingSide": null
            },
            "added": [
              {
                "id": "moving-bracket",
                "part": "32140",
                "modelId": "32140",
                "position": [
                  80,
                  80,
                  -125
                ],
                "matrix": [
                  0,
                  1,
                  0,
                  0,
                  0,
                  -1,
                  -1,
                  0,
                  0
                ],
                "colour": "7",
                "movingSide": "negative"
              },
              {
                "id": "negative-rear-moving-mount-pin-1",
                "part": "6558",
                "modelId": "6558",
                "position": [
                  60,
                  20,
                  -125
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
                "colour": "7",
                "movingSide": "negative"
              },
              {
                "id": "negative-rear-moving-mount-pin-2",
                "part": "6558",
                "modelId": "6558",
                "position": [
                  60,
                  20,
                  -145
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
                "colour": "7",
                "movingSide": "negative"
              },
              {
                "id": "upper-bracket",
                "part": "32526",
                "modelId": "32526",
                "position": [
                  120,
                  -40,
                  -140
                ],
                "matrix": [
                  0,
                  1,
                  0,
                  -1,
                  0,
                  0,
                  0,
                  0,
                  1
                ],
                "colour": "7",
                "movingSide": null
              },
              {
                "id": "bracket-pin-0",
                "part": "2780",
                "modelId": "2780",
                "position": [
                  110,
                  -40,
                  -60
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
                "colour": "7",
                "movingSide": null
              },
              {
                "id": "bracket-pin-1",
                "part": "2780",
                "modelId": "2780",
                "position": [
                  110,
                  -80,
                  -60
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
                "colour": "7",
                "movingSide": null
              }
            ],
            "replacedPinIds": [
              "negative-rear-moving-mount-pin-1",
              "negative-rear-moving-mount-pin-2"
            ],
            "physicalFitCertified": false
          },
          {
            "side": "negative",
            "lower": "32140:80,80,-125:0,1,0,0,0,-1,-1,0,0:1:negative-rear:1:1",
            "upper": "32526:80,-40,-140:0,1,0,-1,0,0,0,0,1:-1:5:1",
            "lowerEye": [
              100,
              60,
              -125
            ],
            "upperEye": [
              100,
              -40,
              -120
            ],
            "span": {
              "ok": true,
              "reason": null,
              "minimumSpanLdu": 98.590587,
              "maximumSpanLdu": 101.485778,
              "bumpSpanLdu": 98.590587,
              "droopSpanLdu": 101.485778,
              "strokeLdu": 2.895191,
              "strokeReserveLdu": 6.014222,
              "interiorExtrema": 0
            },
            "lowerPin": {
              "id": "lower-pin",
              "part": "3673",
              "modelId": "3673",
              "position": [
                90,
                60,
                -125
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
              "colour": "7",
              "movingSide": "negative"
            },
            "upperPin": {
              "id": "upper-shock-pin",
              "part": "3673",
              "modelId": "3673",
              "position": [
                90,
                -40,
                -120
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
              "colour": "7",
              "movingSide": null
            },
            "added": [
              {
                "id": "moving-bracket",
                "part": "32140",
                "modelId": "32140",
                "position": [
                  80,
                  80,
                  -125
                ],
                "matrix": [
                  0,
                  1,
                  0,
                  0,
                  0,
                  -1,
                  -1,
                  0,
                  0
                ],
                "colour": "7",
                "movingSide": "negative"
              },
              {
                "id": "negative-rear-moving-mount-pin-1",
                "part": "6558",
                "modelId": "6558",
                "position": [
                  60,
                  20,
                  -125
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
                "colour": "7",
                "movingSide": "negative"
              },
              {
                "id": "negative-rear-moving-mount-pin-2",
                "part": "6558",
                "modelId": "6558",
                "position": [
                  60,
                  20,
                  -145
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
                "colour": "7",
                "movingSide": "negative"
              },
              {
                "id": "upper-bracket",
                "part": "32526",
                "modelId": "32526",
                "position": [
                  80,
                  -40,
                  -140
                ],
                "matrix": [
                  0,
                  1,
                  0,
                  -1,
                  0,
                  0,
                  0,
                  0,
                  1
                ],
                "colour": "7",
                "movingSide": null
              },
              {
                "id": "bracket-pin-0",
                "part": "2780",
                "modelId": "2780",
                "position": [
                  90,
                  -40,
                  -60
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
                "colour": "7",
                "movingSide": null
              },
              {
                "id": "bracket-pin-1",
                "part": "2780",
                "modelId": "2780",
                "position": [
                  90,
                  -80,
                  -60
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
                "colour": "7",
                "movingSide": null
              }
            ],
            "replacedPinIds": [
              "negative-rear-moving-mount-pin-1",
              "negative-rear-moving-mount-pin-2"
            ],
            "physicalFitCertified": false
          }
        ]
      },
      "physicalFitCertified": false,
      "coilDeformationVerified": false,
      "groundClearanceAccepted": false,
      "sourceMotionAccepted": false,
      "pairedSuspensionAccepted": false,
      "vehicleInstalled": false,
      "scope": "Pinned source-geometry mounting search: finite rigid piston/cylinder and pin contacts only. Compressed spring coil deformation, friction, retention, chassis load, continuous collision/running, physical fit and installation remain unverified. Neutral checks only; a passing single side is not a paired or moving assembly. Counts are orientation-resolved candidates; rotationally equivalent part placements may share an eye pair.",
      "verticalScreen": {
        "minimumDesignMarginLdu": 5,
        "baseTyreFloorLowerLdu": 60.936104,
        "rigidShockCapsuleRadiusLdu": 10.001,
        "continuousFrozenPhaseOnly": true,
        "passesBySide": {
          "negative": 543,
          "positive": 0
        },
        "coilDeformationVerified": false,
        "sourceMotionAccepted": false,
        "groundClearanceAccepted": false,
        "physicalFitCertified": false,
        "screenedCount": 613,
        "distinctPassingEyePairs": 20,
        "screenDigest": "0d735cbe27ed90129507f68e9e3d7cdb459ef36099dfd0d4687b8204cc73e086",
        "verticalWitnesses": [
          {
            "side": "negative",
            "lower": "32140:80,-40,-125:0,-1,0,0,0,1,-1,0,0:1:negative-rear:1:-1",
            "upper": "32140:80,-20,-60:0,-1,0,0,0,-1,1,0,0:-1:4:-1",
            "continuousRigidVerticalMarginLowerLdu": 5.297397,
            "lowestHardware": "previous-hardware-conservative",
            "samples": [
              {
                "pose": "neutral",
                "marginLdu": 20.000153,
                "lowestHardware": "previous-hardware-conservative"
              },
              {
                "pose": "bump",
                "marginLdu": 10.937105,
                "lowestHardware": "previous-hardware-conservative"
              },
              {
                "pose": "droop",
                "marginLdu": 28.300398,
                "lowestHardware": "previous-hardware-conservative"
              },
              {
                "pose": "split",
                "marginLdu": 5.300398,
                "lowestHardware": "previous-hardware-conservative"
              },
              {
                "pose": "split-reverse",
                "marginLdu": 5.300398,
                "lowestHardware": "previous-hardware-conservative"
              }
            ],
            "passesVerticalDesignScreen": true,
            "sourceMotionAccepted": false,
            "groundClearanceAccepted": false,
            "physicalFitCertified": false
          },
          {
            "side": "negative",
            "lower": "32140:80,-40,-125:0,-1,0,0,0,1,-1,0,0:1:negative-rear:1:-1",
            "upper": "32316:80,-60,-60:0,-1,0,0,0,-1,1,0,0:-1:4:-1",
            "continuousRigidVerticalMarginLowerLdu": 5.297397,
            "lowestHardware": "previous-hardware-conservative",
            "samples": [
              {
                "pose": "neutral",
                "marginLdu": 20.000153,
                "lowestHardware": "previous-hardware-conservative"
              },
              {
                "pose": "bump",
                "marginLdu": 10.937105,
                "lowestHardware": "previous-hardware-conservative"
              },
              {
                "pose": "droop",
                "marginLdu": 28.300398,
                "lowestHardware": "previous-hardware-conservative"
              },
              {
                "pose": "split",
                "marginLdu": 5.300398,
                "lowestHardware": "previous-hardware-conservative"
              },
              {
                "pose": "split-reverse",
                "marginLdu": 5.300398,
                "lowestHardware": "previous-hardware-conservative"
              }
            ],
            "passesVerticalDesignScreen": true,
            "sourceMotionAccepted": false,
            "groundClearanceAccepted": false,
            "physicalFitCertified": false
          }
        ]
      }
    },
    "81": {
      "schema": "technic-compact-shock-mount-source-v1",
      "sourceRelease": "2026-11",
      "fixture": {
        "wheelDiameterMm": 81.6,
        "trackStuds": 24,
        "verticalTravelEachWayStuds": 0.75
      },
      "baseCandidate": "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-both--40/60/-55/75",
      "baseSourcePartCount": 163,
      "ports": {
        "roundLongitudinal": 78,
        "nominalUnused": 20,
        "fixedUnused": 16,
        "movingUnused": 4,
        "frameUnused": 4
      },
      "pinSource": {
        "id": "6558",
        "rootSha256": "28d5dfb1009599f84edfae076be13eb648bbfae32cdba57b12b7d7829465057c",
        "bundleSha256": "cdbf9ca5c8691d95ce75324a3e5211cc1ab796799c6e75d1e065d75b1181021e",
        "bounds": {
          "min": [
            -30,
            -7.801,
            -8.000531
          ],
          "max": [
            30,
            7.801,
            8.000531
          ]
        },
        "triangles": 2144
      },
      "search": {
        "upperBrackets": 2450,
        "movingBrackets": 672,
        "directLower": 24,
        "movingEyeOptions": 5120,
        "upperEyeOptions": 42808,
        "counters": {
          "direct": {
            "eligible": 305,
            "stationaryRejected": 305,
            "movingRejected": 0,
            "rigidRejected": 0,
            "neutralPass": 0
          },
          "compound": {
            "eligible": 2160,
            "stationaryRejected": 459,
            "movingRejected": 438,
            "rigidRejected": 926,
            "neutralPass": 337
          }
        },
        "stationarySourceBracketsChecked": 263,
        "movingSourceBracketsChecked": 77,
        "observedFirstRejections": [
          {
            "reason": "movingRejected:moving-bracket/negative-tyre",
            "count": 438,
            "witness": {
              "lower": "32526:80,20,-205:0,-1,0,1,0,0,0,0,1:1:negative-rear:2:-1",
              "upper": "32526:80,-40,-140:0,1,0,-1,0,0,0,0,1:-1:5:-1",
              "lowerEye": [
                60,
                60,
                -125
              ],
              "upperEye": [
                60,
                -40,
                -120
              ],
              "span": {
                "ok": true,
                "reason": null,
                "minimumSpanLdu": 98.087796,
                "maximumSpanLdu": 101.866439,
                "bumpSpanLdu": 98.087796,
                "droopSpanLdu": 101.866439,
                "strokeLdu": 3.778642,
                "strokeReserveLdu": 5.587796,
                "interiorExtrema": 0
              }
            }
          },
          {
            "reason": "rigidRejected:lower-pin/negative-rear-fixed-mount-pin-2",
            "count": 4,
            "witness": {
              "lower": "32526:80,-60,-105:0,-1,0,0,0,1,-1,0,0:1:negative-rear:4:-1",
              "upper": "32526:80,-20,-60:0,-1,0,0,0,-1,1,0,0:-1:1:-1",
              "lowerEye": [
                60,
                -20,
                -105
              ],
              "upperEye": [
                60,
                -100,
                -40
              ],
              "span": {
                "ok": true,
                "reason": null,
                "minimumSpanLdu": 101.788404,
                "maximumSpanLdu": 104.588034,
                "bumpSpanLdu": 101.788404,
                "droopSpanLdu": 104.588034,
                "strokeLdu": 2.799631,
                "strokeReserveLdu": 2.911966,
                "interiorExtrema": 0
              }
            }
          },
          {
            "reason": "rigidRejected:lower-pin/negative-rear-moving-arm",
            "count": 360,
            "witness": {
              "lower": "32140:80,20,-105:0,-1,0,-1,0,0,0,0,-1:1:negative-rear:3:-1",
              "upper": "32140:80,-100,-60:0,-1,0,0,0,1,-1,0,0:-1:4:-1",
              "lowerEye": [
                60,
                20,
                -165
              ],
              "upperEye": [
                60,
                -40,
                -80
              ],
              "span": {
                "ok": true,
                "reason": null,
                "minimumSpanLdu": 101.854281,
                "maximumSpanLdu": 105.918549,
                "bumpSpanLdu": 101.854281,
                "droopSpanLdu": 105.918549,
                "strokeLdu": 4.064268,
                "strokeReserveLdu": 1.581451,
                "interiorExtrema": 0
              }
            }
          },
          {
            "reason": "rigidRejected:lower-pin/positive-rear-fixed-mount-pin-2",
            "count": 2,
            "witness": {
              "lower": "32526:80,-60,105:0,1,0,0,0,1,1,0,0:1:positive-rear:4:-1",
              "upper": "32526:80,-80,20:0,1,0,1,0,0,0,0,-1:-1:6:-1",
              "lowerEye": [
                60,
                -20,
                105
              ],
              "upperEye": [
                60,
                -80,
                20
              ],
              "span": {
                "ok": true,
                "reason": null,
                "minimumSpanLdu": 102.308537,
                "maximumSpanLdu": 105.936737,
                "bumpSpanLdu": 102.308537,
                "droopSpanLdu": 105.936737,
                "strokeLdu": 3.6282,
                "strokeReserveLdu": 1.563263,
                "interiorExtrema": 0
              }
            }
          },
          {
            "reason": "rigidRejected:moving-bracket/upper-bracket",
            "count": 2,
            "witness": {
              "lower": "32140:80,-40,-145:0,1,0,0,0,1,1,0,0:1:negative-rear:2:-1",
              "upper": "32526:80,-40,-140:0,1,0,-1,0,0,0,0,1:-1:1:-1",
              "lowerEye": [
                60,
                0,
                -145
              ],
              "upperEye": [
                60,
                -60,
                -60
              ],
              "span": {
                "ok": true,
                "reason": null,
                "minimumSpanLdu": 101.337927,
                "maximumSpanLdu": 106.470851,
                "bumpSpanLdu": 101.337927,
                "droopSpanLdu": 106.470851,
                "strokeLdu": 5.132924,
                "strokeReserveLdu": 1.029149,
                "interiorExtrema": 0
              }
            }
          },
          {
            "reason": "rigidRejected:shock-cylinder/input-middle",
            "count": 118,
            "witness": {
              "lower": "32526:80,-60,-105:0,-1,0,0,0,1,-1,0,0:1:negative-rear:4:1",
              "upper": "32526:120,-20,-60:0,-1,0,0,0,-1,1,0,0:1:1:-1",
              "lowerEye": [
                100,
                -20,
                -105
              ],
              "upperEye": [
                100,
                -100,
                -40
              ],
              "span": {
                "ok": true,
                "reason": null,
                "minimumSpanLdu": 101.788404,
                "maximumSpanLdu": 104.588034,
                "bumpSpanLdu": 101.788404,
                "droopSpanLdu": 104.588034,
                "strokeLdu": 2.799631,
                "strokeReserveLdu": 2.911966,
                "interiorExtrema": 0
              }
            }
          },
          {
            "reason": "rigidRejected:shock-cylinder/negative-front-moving-arm",
            "count": 3,
            "witness": {
              "lower": "32140:-80,20,-105:0,-1,0,-1,0,0,0,0,-1:-1:negative-front:4:1",
              "upper": "negative-front-fixed-arm:1:-1",
              "lowerEye": [
                -60,
                0,
                -165
              ],
              "upperEye": [
                -60,
                -20,
                -65
              ],
              "span": {
                "ok": true,
                "reason": null,
                "minimumSpanLdu": 100.516723,
                "maximumSpanLdu": 103.135566,
                "bumpSpanLdu": 100.516723,
                "droopSpanLdu": 103.135566,
                "strokeLdu": 2.618843,
                "strokeReserveLdu": 4.364434,
                "interiorExtrema": 0
              }
            }
          },
          {
            "reason": "rigidRejected:shock-cylinder/negative-rear-moving-arm",
            "count": 20,
            "witness": {
              "lower": "32140:80,80,-125:0,1,0,0,0,-1,-1,0,0:1:negative-rear:1:-1",
              "upper": "32526:80,-40,-140:0,1,0,-1,0,0,0,0,1:-1:5:-1",
              "lowerEye": [
                60,
                60,
                -125
              ],
              "upperEye": [
                60,
                -40,
                -120
              ],
              "span": {
                "ok": true,
                "reason": null,
                "minimumSpanLdu": 98.087796,
                "maximumSpanLdu": 101.866439,
                "bumpSpanLdu": 98.087796,
                "droopSpanLdu": 101.866439,
                "strokeLdu": 3.778642,
                "strokeReserveLdu": 5.587796,
                "interiorExtrema": 0
              }
            }
          },
          {
            "reason": "rigidRejected:shock-cylinder/positive-front-moving-arm",
            "count": 3,
            "witness": {
              "lower": "32140:-80,20,105:0,1,0,-1,0,0,0,0,1:-1:positive-front:4:1",
              "upper": "positive-front-fixed-arm:1:-1",
              "lowerEye": [
                -60,
                0,
                165
              ],
              "upperEye": [
                -60,
                -20,
                65
              ],
              "span": {
                "ok": true,
                "reason": null,
                "minimumSpanLdu": 100.516723,
                "maximumSpanLdu": 103.135566,
                "bumpSpanLdu": 100.516723,
                "droopSpanLdu": 103.135566,
                "strokeLdu": 2.618843,
                "strokeReserveLdu": 4.364434,
                "interiorExtrema": 0
              }
            }
          },
          {
            "reason": "rigidRejected:shock-cylinder/positive-rear-moving-arm",
            "count": 3,
            "witness": {
              "lower": "32140:80,20,105:0,1,0,-1,0,0,0,0,1:1:positive-rear:4:-1",
              "upper": "positive-rear-fixed-arm:1:1",
              "lowerEye": [
                60,
                0,
                165
              ],
              "upperEye": [
                60,
                -20,
                65
              ],
              "span": {
                "ok": true,
                "reason": null,
                "minimumSpanLdu": 100.516723,
                "maximumSpanLdu": 103.135566,
                "bumpSpanLdu": 100.516723,
                "droopSpanLdu": 103.135566,
                "strokeLdu": 2.618843,
                "strokeReserveLdu": 4.364434,
                "interiorExtrema": 0
              }
            }
          },
          {
            "reason": "rigidRejected:shock-piston/negative-rear-moving-arm",
            "count": 24,
            "witness": {
              "lower": "32316:80,20,-145:0,-1,0,-1,0,0,0,0,-1:1:negative-rear:4:-1",
              "upper": "32526:80,-120,-60:0,-1,0,0,0,1,-1,0,0:-1:2:-1",
              "lowerEye": [
                60,
                20,
                -185
              ],
              "upperEye": [
                60,
                -40,
                -100
              ],
              "span": {
                "ok": true,
                "reason": null,
                "minimumSpanLdu": 100.604425,
                "maximumSpanLdu": 107.233521,
                "bumpSpanLdu": 100.604425,
                "droopSpanLdu": 107.233521,
                "strokeLdu": 6.629096,
                "strokeReserveLdu": 0.266479,
                "interiorExtrema": 0
              }
            }
          },
          {
            "reason": "rigidRejected:upper-shock-pin/input-middle",
            "count": 386,
            "witness": {
              "lower": "32526:80,-60,-105:0,-1,0,0,0,1,-1,0,0:1:negative-rear:4:1",
              "upper": "32526:120,0,-60:0,-1,0,0,0,-1,1,0,0:1:2:-1",
              "lowerEye": [
                100,
                -20,
                -105
              ],
              "upperEye": [
                100,
                -80,
                -20
              ],
              "span": {
                "ok": true,
                "reason": null,
                "minimumSpanLdu": 102.308537,
                "maximumSpanLdu": 105.936737,
                "bumpSpanLdu": 102.308537,
                "droopSpanLdu": 105.936737,
                "strokeLdu": 3.6282,
                "strokeReserveLdu": 1.563263,
                "interiorExtrema": 0
              }
            }
          },
          {
            "reason": "rigidRejected:upper-shock-pin/negative-rear-fixed-arm",
            "count": 1,
            "witness": {
              "lower": "32526:80,20,-105:0,1,0,1,0,0,0,0,-1:1:negative-rear:1:-1",
              "upper": "32526:80,-100,-60:0,-1,0,0,0,1,-1,0,0:-1:2:-1",
              "lowerEye": [
                60,
                40,
                -185
              ],
              "upperEye": [
                60,
                -20,
                -100
              ],
              "span": {
                "ok": true,
                "reason": null,
                "minimumSpanLdu": 102.464765,
                "maximumSpanLdu": 105.457339,
                "bumpSpanLdu": 102.464765,
                "droopSpanLdu": 105.457339,
                "strokeLdu": 2.992574,
                "strokeReserveLdu": 2.042661,
                "interiorExtrema": 0
              }
            }
          },
          {
            "reason": "stationaryRejected:bracket/input-middle",
            "count": 1,
            "witness": {
              "lower": "positive-rear-moving-mount-pin-2:1",
              "upper": "32526:100,-60,100:0,1,0,1,0,0,0,0,-1:-1:5:-1",
              "lowerEye": [
                80,
                20,
                145
              ],
              "upperEye": [
                80,
                -60,
                80
              ],
              "span": {
                "ok": true,
                "reason": null,
                "minimumSpanLdu": 100.873847,
                "maximumSpanLdu": 104.97608,
                "bumpSpanLdu": 100.873847,
                "droopSpanLdu": 104.97608,
                "strokeLdu": 4.102233,
                "strokeReserveLdu": 2.52392,
                "interiorExtrema": 0
              }
            }
          },
          {
            "reason": "stationaryRejected:bracket/input-root-pin-negative",
            "count": 8,
            "witness": {
              "lower": "32140:80,-40,-145:0,1,0,0,0,1,1,0,0:1:negative-rear:2:-1",
              "upper": "32526:80,-80,-60:0,1,0,0,0,1,1,0,0:-1:5:-1",
              "lowerEye": [
                60,
                0,
                -145
              ],
              "upperEye": [
                60,
                -60,
                -60
              ],
              "span": {
                "ok": true,
                "reason": null,
                "minimumSpanLdu": 101.337927,
                "maximumSpanLdu": 106.470851,
                "bumpSpanLdu": 101.337927,
                "droopSpanLdu": 106.470851,
                "strokeLdu": 5.132924,
                "strokeReserveLdu": 1.029149,
                "interiorExtrema": 0
              }
            }
          },
          {
            "reason": "stationaryRejected:bracket/input-station-a",
            "count": 432,
            "witness": {
              "lower": "32140:80,20,-105:0,1,0,1,0,0,0,0,-1:1:negative-rear:4:-1",
              "upper": "32526:80,40,-60:0,1,0,0,0,-1,-1,0,0:-1:2:-1",
              "lowerEye": [
                60,
                40,
                -165
              ],
              "upperEye": [
                60,
                -40,
                -100
              ],
              "span": {
                "ok": true,
                "reason": null,
                "minimumSpanLdu": 100.561332,
                "maximumSpanLdu": 105.310775,
                "bumpSpanLdu": 100.561332,
                "droopSpanLdu": 105.310775,
                "strokeLdu": 4.749443,
                "strokeReserveLdu": 2.189225,
                "interiorExtrema": 0
              }
            }
          },
          {
            "reason": "stationaryRejected:bracket/input-station-b",
            "count": 19,
            "witness": {
              "lower": "32526:80,-60,-105:0,-1,0,0,0,1,-1,0,0:1:negative-rear:4:1",
              "upper": "32526:120,-80,20:0,1,0,1,0,0,0,0,-1:1:4:-1",
              "lowerEye": [
                100,
                -20,
                -105
              ],
              "upperEye": [
                100,
                -80,
                -20
              ],
              "span": {
                "ok": true,
                "reason": null,
                "minimumSpanLdu": 102.308537,
                "maximumSpanLdu": 105.936737,
                "bumpSpanLdu": 102.308537,
                "droopSpanLdu": 105.936737,
                "strokeLdu": 3.6282,
                "strokeReserveLdu": 1.563263,
                "interiorExtrema": 0
              }
            }
          },
          {
            "reason": "stationaryRejected:bracket/negative-rim",
            "count": 48,
            "witness": {
              "lower": "negative-rear-moving-mount-pin-1:-1",
              "upper": "32278:40,40,-80:0,-1,0,-1,0,0,0,0,-1:-1:14:-1",
              "lowerEye": [
                20,
                20,
                -125
              ],
              "upperEye": [
                20,
                40,
                -220
              ],
              "span": {
                "ok": true,
                "reason": null,
                "minimumSpanLdu": 95.551332,
                "maximumSpanLdu": 98.978401,
                "bumpSpanLdu": 95.551332,
                "droopSpanLdu": 98.978401,
                "strokeLdu": 3.427068,
                "strokeReserveLdu": 3.051332,
                "interiorExtrema": 0
              }
            }
          },
          {
            "reason": "stationaryRejected:bracket/negative-tyre",
            "count": 76,
            "witness": {
              "lower": "negative-rear-moving-arm:3:1",
              "upper": "32278:100,0,-100:0,-1,0,-1,0,0,0,0,-1:-1:12:-1",
              "lowerEye": [
                80,
                20,
                -105
              ],
              "upperEye": [
                80,
                0,
                -200
              ],
              "span": {
                "ok": true,
                "reason": null,
                "minimumSpanLdu": 94.882969,
                "maximumSpanLdu": 99.233171,
                "bumpSpanLdu": 94.882969,
                "droopSpanLdu": 99.233171,
                "strokeLdu": 4.350202,
                "strokeReserveLdu": 2.382969,
                "interiorExtrema": 0
              }
            }
          },
          {
            "reason": "stationaryRejected:bracket/positive-rim",
            "count": 84,
            "witness": {
              "lower": "positive-rear-moving-mount-pin-2:-1",
              "upper": "32278:40,40,100:0,-1,0,-1,0,0,0,0,-1:-1:0:-1",
              "lowerEye": [
                20,
                20,
                145
              ],
              "upperEye": [
                20,
                40,
                240
              ],
              "span": {
                "ok": true,
                "reason": null,
                "minimumSpanLdu": 96.215053,
                "maximumSpanLdu": 98.722973,
                "bumpSpanLdu": 96.215053,
                "droopSpanLdu": 98.722973,
                "strokeLdu": 2.50792,
                "strokeReserveLdu": 3.715053,
                "interiorExtrema": 0
              }
            }
          },
          {
            "reason": "stationaryRejected:bracket/positive-tyre",
            "count": 96,
            "witness": {
              "lower": "positive-rear-moving-arm:3:1",
              "upper": "32278:100,0,100:0,-1,0,-1,0,0,0,0,-1:-1:2:-1",
              "lowerEye": [
                80,
                20,
                105
              ],
              "upperEye": [
                80,
                0,
                200
              ],
              "span": {
                "ok": true,
                "reason": null,
                "minimumSpanLdu": 94.882969,
                "maximumSpanLdu": 99.233171,
                "bumpSpanLdu": 94.882969,
                "droopSpanLdu": 99.233171,
                "strokeLdu": 4.350202,
                "strokeReserveLdu": 2.382969,
                "interiorExtrema": 0
              }
            }
          }
        ],
        "neutralPassBySide": {
          "negative": 337,
          "positive": 0
        },
        "neutralPassesTotal": 337,
        "distinctNeutralEyePairs": 18,
        "neutralPassDigest": "551279f9d4bcdcc17eeca395676174e547d6262d051f95b45f1fa92291612235",
        "neutralWitnesses": [
          {
            "side": "negative",
            "lower": "32140:80,80,-125:0,1,0,0,0,-1,-1,0,0:1:negative-rear:1:1",
            "upper": "32526:120,-40,-140:0,1,0,-1,0,0,0,0,1:1:5:-1",
            "lowerEye": [
              100,
              60,
              -125
            ],
            "upperEye": [
              100,
              -40,
              -120
            ],
            "span": {
              "ok": true,
              "reason": null,
              "minimumSpanLdu": 98.087796,
              "maximumSpanLdu": 101.866439,
              "bumpSpanLdu": 98.087796,
              "droopSpanLdu": 101.866439,
              "strokeLdu": 3.778642,
              "strokeReserveLdu": 5.587796,
              "interiorExtrema": 0
            },
            "lowerPin": {
              "id": "lower-pin",
              "part": "3673",
              "modelId": "3673",
              "position": [
                90,
                60,
                -125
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
              "colour": "7",
              "movingSide": "negative"
            },
            "upperPin": {
              "id": "upper-shock-pin",
              "part": "3673",
              "modelId": "3673",
              "position": [
                110,
                -40,
                -120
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
              "colour": "7",
              "movingSide": null
            },
            "added": [
              {
                "id": "moving-bracket",
                "part": "32140",
                "modelId": "32140",
                "position": [
                  80,
                  80,
                  -125
                ],
                "matrix": [
                  0,
                  1,
                  0,
                  0,
                  0,
                  -1,
                  -1,
                  0,
                  0
                ],
                "colour": "7",
                "movingSide": "negative"
              },
              {
                "id": "negative-rear-moving-mount-pin-1",
                "part": "6558",
                "modelId": "6558",
                "position": [
                  60,
                  20,
                  -125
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
                "colour": "7",
                "movingSide": "negative"
              },
              {
                "id": "negative-rear-moving-mount-pin-2",
                "part": "6558",
                "modelId": "6558",
                "position": [
                  60,
                  20,
                  -145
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
                "colour": "7",
                "movingSide": "negative"
              },
              {
                "id": "upper-bracket",
                "part": "32526",
                "modelId": "32526",
                "position": [
                  120,
                  -40,
                  -140
                ],
                "matrix": [
                  0,
                  1,
                  0,
                  -1,
                  0,
                  0,
                  0,
                  0,
                  1
                ],
                "colour": "7",
                "movingSide": null
              },
              {
                "id": "bracket-pin-0",
                "part": "2780",
                "modelId": "2780",
                "position": [
                  110,
                  -40,
                  -60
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
                "colour": "7",
                "movingSide": null
              },
              {
                "id": "bracket-pin-1",
                "part": "2780",
                "modelId": "2780",
                "position": [
                  110,
                  -80,
                  -60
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
                "colour": "7",
                "movingSide": null
              }
            ],
            "replacedPinIds": [
              "negative-rear-moving-mount-pin-1",
              "negative-rear-moving-mount-pin-2"
            ],
            "physicalFitCertified": false
          },
          {
            "side": "negative",
            "lower": "32140:80,80,-125:0,1,0,0,0,-1,-1,0,0:1:negative-rear:1:1",
            "upper": "32526:80,-40,-140:0,1,0,-1,0,0,0,0,1:-1:5:1",
            "lowerEye": [
              100,
              60,
              -125
            ],
            "upperEye": [
              100,
              -40,
              -120
            ],
            "span": {
              "ok": true,
              "reason": null,
              "minimumSpanLdu": 98.087796,
              "maximumSpanLdu": 101.866439,
              "bumpSpanLdu": 98.087796,
              "droopSpanLdu": 101.866439,
              "strokeLdu": 3.778642,
              "strokeReserveLdu": 5.587796,
              "interiorExtrema": 0
            },
            "lowerPin": {
              "id": "lower-pin",
              "part": "3673",
              "modelId": "3673",
              "position": [
                90,
                60,
                -125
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
              "colour": "7",
              "movingSide": "negative"
            },
            "upperPin": {
              "id": "upper-shock-pin",
              "part": "3673",
              "modelId": "3673",
              "position": [
                90,
                -40,
                -120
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
              "colour": "7",
              "movingSide": null
            },
            "added": [
              {
                "id": "moving-bracket",
                "part": "32140",
                "modelId": "32140",
                "position": [
                  80,
                  80,
                  -125
                ],
                "matrix": [
                  0,
                  1,
                  0,
                  0,
                  0,
                  -1,
                  -1,
                  0,
                  0
                ],
                "colour": "7",
                "movingSide": "negative"
              },
              {
                "id": "negative-rear-moving-mount-pin-1",
                "part": "6558",
                "modelId": "6558",
                "position": [
                  60,
                  20,
                  -125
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
                "colour": "7",
                "movingSide": "negative"
              },
              {
                "id": "negative-rear-moving-mount-pin-2",
                "part": "6558",
                "modelId": "6558",
                "position": [
                  60,
                  20,
                  -145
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
                "colour": "7",
                "movingSide": "negative"
              },
              {
                "id": "upper-bracket",
                "part": "32526",
                "modelId": "32526",
                "position": [
                  80,
                  -40,
                  -140
                ],
                "matrix": [
                  0,
                  1,
                  0,
                  -1,
                  0,
                  0,
                  0,
                  0,
                  1
                ],
                "colour": "7",
                "movingSide": null
              },
              {
                "id": "bracket-pin-0",
                "part": "2780",
                "modelId": "2780",
                "position": [
                  90,
                  -40,
                  -60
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
                "colour": "7",
                "movingSide": null
              },
              {
                "id": "bracket-pin-1",
                "part": "2780",
                "modelId": "2780",
                "position": [
                  90,
                  -80,
                  -60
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
                "colour": "7",
                "movingSide": null
              }
            ],
            "replacedPinIds": [
              "negative-rear-moving-mount-pin-1",
              "negative-rear-moving-mount-pin-2"
            ],
            "physicalFitCertified": false
          }
        ]
      },
      "physicalFitCertified": false,
      "coilDeformationVerified": false,
      "groundClearanceAccepted": false,
      "sourceMotionAccepted": false,
      "pairedSuspensionAccepted": false,
      "vehicleInstalled": false,
      "scope": "Pinned source-geometry mounting search: finite rigid piston/cylinder and pin contacts only. Compressed spring coil deformation, friction, retention, chassis load, continuous collision/running, physical fit and installation remain unverified. Neutral checks only; a passing single side is not a paired or moving assembly. Counts are orientation-resolved candidates; rotationally equivalent part placements may share an eye pair.",
      "verticalScreen": {
        "minimumDesignMarginLdu": 5,
        "baseTyreFloorLowerLdu": 89.06646,
        "rigidShockCapsuleRadiusLdu": 10.001,
        "continuousFrozenPhaseOnly": true,
        "passesBySide": {
          "negative": 316,
          "positive": 0
        },
        "coilDeformationVerified": false,
        "sourceMotionAccepted": false,
        "groundClearanceAccepted": false,
        "physicalFitCertified": false,
        "screenedCount": 337,
        "distinctPassingEyePairs": 16,
        "screenDigest": "a61643ec77c96b3838f92c9f913a4dfad2f0c3d497f0eb44ab5569d86fe13377",
        "verticalWitnesses": [
          {
            "side": "negative",
            "lower": "32140:80,-40,-125:0,-1,0,0,0,1,-1,0,0:1:negative-rear:1:-1",
            "upper": "32140:80,-20,-60:0,-1,0,0,0,-1,1,0,0:-1:4:-1",
            "continuousRigidVerticalMarginLowerLdu": 31.478979,
            "lowestHardware": "previous-hardware-conservative",
            "samples": [
              {
                "pose": "neutral",
                "marginLdu": 51.385368,
                "lowestHardware": "previous-hardware-conservative"
              },
              {
                "pose": "bump",
                "marginLdu": 39.06746,
                "lowestHardware": "previous-hardware-conservative"
              },
              {
                "pose": "droop",
                "marginLdu": 61.48198,
                "lowestHardware": "previous-hardware-conservative"
              },
              {
                "pose": "split",
                "marginLdu": 31.48198,
                "lowestHardware": "previous-hardware-conservative"
              },
              {
                "pose": "split-reverse",
                "marginLdu": 31.48198,
                "lowestHardware": "previous-hardware-conservative"
              }
            ],
            "passesVerticalDesignScreen": true,
            "sourceMotionAccepted": false,
            "groundClearanceAccepted": false,
            "physicalFitCertified": false
          },
          {
            "side": "negative",
            "lower": "32140:80,-40,-125:0,-1,0,0,0,1,-1,0,0:1:negative-rear:1:-1",
            "upper": "32316:80,-60,-60:0,-1,0,0,0,-1,1,0,0:-1:4:-1",
            "continuousRigidVerticalMarginLowerLdu": 31.478979,
            "lowestHardware": "previous-hardware-conservative",
            "samples": [
              {
                "pose": "neutral",
                "marginLdu": 51.385368,
                "lowestHardware": "previous-hardware-conservative"
              },
              {
                "pose": "bump",
                "marginLdu": 39.06746,
                "lowestHardware": "previous-hardware-conservative"
              },
              {
                "pose": "droop",
                "marginLdu": 61.48198,
                "lowestHardware": "previous-hardware-conservative"
              },
              {
                "pose": "split",
                "marginLdu": 31.48198,
                "lowestHardware": "previous-hardware-conservative"
              },
              {
                "pose": "split-reverse",
                "marginLdu": 31.48198,
                "lowestHardware": "previous-hardware-conservative"
              }
            ],
            "passesVerticalDesignScreen": true,
            "sourceMotionAccepted": false,
            "groundClearanceAccepted": false,
            "physicalFitCertified": false
          }
        ]
      }
    }
  }
};if(typeof module==='object'&&module.exports)module.exports=data;else root.TechnicCompactShockMountSourceProfile=data;})(typeof globalThis!=='undefined'?globalThis:this);
