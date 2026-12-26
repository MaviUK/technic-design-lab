(function(root){const p={
  "schema": "technic-compact-input-support-source-v1",
  "fixtures": {
    "56": {
      "schema": "technic-compact-input-support-source-v1",
      "sourceRelease": "2026-11",
      "fixture": {
        "wheelDiameterMm": 56,
        "trackStuds": 24,
        "verticalTravelEachWayStuds": 0.575
      },
      "baseCandidate": "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-both--40/60/-55/75",
      "basePartCount": 163,
      "search": {
        "schema": "technic-compact-input-support-topology-v1",
        "scope": "Original finite discrete support-topology competition with exact nominal pinned connections and prior input shaft positions. No spring coil, load, retention, vehicle installation or physical buildability acceptance.",
        "fixture": {
          "wheelDiameterMm": 56,
          "trackStuds": 24,
          "verticalTravelEachWayStuds": 0.575
        },
        "baseCandidate": "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-both--40/60/-55/75",
        "basePartCount": 163,
        "baseGroupParts": 26,
        "baseGroupMates": 28,
        "frontFree": [
          "0/-2",
          "0/-1",
          "0/1",
          "0/3"
        ],
        "frontTaken": [
          "0/2",
          "0/-3",
          "0/0"
        ],
        "rearBearingPlacements": 752,
        "frameCounts": {
          "eligiblePrimary": 16,
          "primaryValidated": 2,
          "bearingPlacements": 4,
          "pinPairs": 4,
          "primaryGraphPass": 4,
          "completeGraphPass": 4,
          "framePlacements": 280
        },
        "towerCounts": {
          "eligiblePrimary": 52,
          "primaryValidated": 10,
          "bearingPlacements": 23,
          "pinPairs": 37,
          "primaryGraphPass": 37,
          "completeGraphPass": 130,
          "towerPlacements": 10
        },
        "failures": {
          "frame-front:BODY_OVERLAP": 34,
          "frame-front:INCOMPATIBLE_INTERSECTION": 34,
          "tower-front:BODY_OVERLAP": 42
        },
        "physicalFitCertified": false,
        "vehicleInstalled": false,
        "sourceMotionAccepted": false,
        "pairedSuspensionAccepted": false
      },
      "counters": {
        "nominal": 134,
        "sourceRayRejected": 0,
        "verticalRejected": 0,
        "finiteRejected": 0,
        "passed": 134,
        "passedDual": 130,
        "passedFrame": 4
      },
      "candidateDigest": "045c0de5fc075834d22af03d277af21a33a4092023b10e71904d250ea75aa18b",
      "sourceRowsDigest": "18261e37a5b623c7122b169e434d35f515bed6c630effd36426dce2c8ffb2cc6",
      "selected": {
        "id": "32526/5/0/-3/-1/0/0/0/0/1:2780/4.5/0/-1/1/0/0/0/0/1:2780/4.5/0/-2/1/0/0/0/0/1:32009/6/0/-1/-1/0/0/0/0/1:2780/5.5/2/-3/1/0/0/0/0/1:2780/5.5/3/-3/1/0/0/0/0/1:32526/5/0/3/1/0/0/0/0/-1:2780/4.5/0/1/1/0/0/0/0/1:2780/4.5/0/3/1/0/0/0/0/1",
        "kind": "dual-tower",
        "frame": {
          "id": "input-middle",
          "part": "32526",
          "position": [
            5,
            0,
            -3
          ],
          "axis": [
            -1,
            0,
            0
          ],
          "along": [
            0,
            0,
            1
          ],
          "colour_key": "unspecified"
        },
        "bearing": {
          "id": "input-station-b",
          "part": "32009",
          "position": [
            6,
            0,
            -1
          ],
          "axis": [
            -1,
            0,
            0
          ],
          "along": [
            0,
            0,
            1
          ],
          "colour_key": "unspecified"
        },
        "wing": {
          "id": "input-middle",
          "part": "32526",
          "position": [
            5,
            0,
            3
          ],
          "axis": [
            1,
            0,
            0
          ],
          "along": [
            0,
            0,
            -1
          ],
          "colour_key": "unspecified"
        },
        "frontSeats": [
          "0/-1",
          "0/-2"
        ],
        "backSeats": [
          "2/-3",
          "3/-3"
        ],
        "wingSeats": [
          "0/1",
          "0/3"
        ],
        "score": 2,
        "side": {
          "positive": [
            "1/-3",
            "4/-3"
          ],
          "negative": [
            "1/3",
            "2/3",
            "3/3",
            "4/3"
          ]
        },
        "added": [
          {
            "id": "input-middle",
            "part": "32526",
            "position": [
              5,
              0,
              -3
            ],
            "axis": [
              -1,
              0,
              0
            ],
            "along": [
              0,
              0,
              1
            ],
            "colour_key": "unspecified"
          },
          {
            "id": "middle-pin--1",
            "part": "2780",
            "position": [
              4.5,
              0,
              -1
            ],
            "axis": [
              1,
              0,
              0
            ],
            "along": [
              0,
              0,
              1
            ],
            "colour_key": "unspecified"
          },
          {
            "id": "middle-pin-3",
            "part": "2780",
            "position": [
              4.5,
              0,
              -2
            ],
            "axis": [
              1,
              0,
              0
            ],
            "along": [
              0,
              0,
              1
            ],
            "colour_key": "unspecified"
          },
          {
            "id": "input-station-b",
            "part": "32009",
            "position": [
              6,
              0,
              -1
            ],
            "axis": [
              -1,
              0,
              0
            ],
            "along": [
              0,
              0,
              1
            ],
            "colour_key": "unspecified"
          },
          {
            "id": "station-b-pin-2",
            "part": "2780",
            "position": [
              5.5,
              2,
              -3
            ],
            "axis": [
              1,
              0,
              0
            ],
            "along": [
              0,
              0,
              1
            ],
            "colour_key": "unspecified"
          },
          {
            "id": "station-b-pin-4",
            "part": "2780",
            "position": [
              5.5,
              3,
              -3
            ],
            "axis": [
              1,
              0,
              0
            ],
            "along": [
              0,
              0,
              1
            ],
            "colour_key": "unspecified"
          },
          {
            "id": "input-middle-wing",
            "part": "32526",
            "position": [
              5,
              0,
              3
            ],
            "axis": [
              1,
              0,
              0
            ],
            "along": [
              0,
              0,
              -1
            ],
            "colour_key": "unspecified"
          },
          {
            "id": "input-wing-pin-1",
            "part": "2780",
            "position": [
              4.5,
              0,
              1
            ],
            "axis": [
              1,
              0,
              0
            ],
            "along": [
              0,
              0,
              1
            ],
            "colour_key": "unspecified"
          },
          {
            "id": "input-wing-pin-2",
            "part": "2780",
            "position": [
              4.5,
              0,
              3
            ],
            "axis": [
              1,
              0,
              0
            ],
            "along": [
              0,
              0,
              1
            ],
            "colour_key": "unspecified"
          }
        ],
        "records": [
          {
            "id": "input-middle",
            "part": "32526",
            "modelId": "32526",
            "colour": "16",
            "position": [
              100,
              -80,
              60
            ],
            "matrix": [
              0,
              -1,
              0,
              0,
              0,
              1,
              -1,
              0,
              0
            ]
          },
          {
            "id": "middle-pin--1",
            "part": "2780",
            "modelId": "2780",
            "colour": "16",
            "position": [
              90,
              0,
              20
            ],
            "matrix": [
              1,
              0,
              0,
              0,
              0,
              1,
              0,
              -1,
              0
            ]
          },
          {
            "id": "middle-pin-3",
            "part": "2780",
            "modelId": "2780",
            "colour": "16",
            "position": [
              90,
              0,
              40
            ],
            "matrix": [
              1,
              0,
              0,
              0,
              0,
              1,
              0,
              -1,
              0
            ]
          },
          {
            "id": "input-station-b",
            "part": "32009",
            "modelId": "32009",
            "colour": "16",
            "position": [
              120,
              0,
              60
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
            ]
          },
          {
            "id": "station-b-pin-2",
            "part": "2780",
            "modelId": "2780",
            "colour": "16",
            "position": [
              110,
              -40,
              60
            ],
            "matrix": [
              1,
              0,
              0,
              0,
              0,
              1,
              0,
              -1,
              0
            ]
          },
          {
            "id": "station-b-pin-4",
            "part": "2780",
            "modelId": "2780",
            "colour": "16",
            "position": [
              110,
              -60,
              60
            ],
            "matrix": [
              1,
              0,
              0,
              0,
              0,
              1,
              0,
              -1,
              0
            ]
          },
          {
            "id": "input-middle-wing",
            "part": "32526",
            "modelId": "32526",
            "colour": "16",
            "position": [
              100,
              -80,
              -60
            ],
            "matrix": [
              0,
              1,
              0,
              0,
              0,
              1,
              1,
              0,
              0
            ]
          },
          {
            "id": "input-wing-pin-1",
            "part": "2780",
            "modelId": "2780",
            "colour": "16",
            "position": [
              90,
              0,
              -20
            ],
            "matrix": [
              1,
              0,
              0,
              0,
              0,
              1,
              0,
              -1,
              0
            ]
          },
          {
            "id": "input-wing-pin-2",
            "part": "2780",
            "modelId": "2780",
            "colour": "16",
            "position": [
              90,
              0,
              -60
            ],
            "matrix": [
              1,
              0,
              0,
              0,
              0,
              1,
              0,
              -1,
              0
            ]
          }
        ],
        "mates": [
          {
            "shaft": "input-adapter-pin-negative",
            "host": "input-adapter-negative",
            "port": 1,
            "type": "pin-joint",
            "friction": true
          },
          {
            "shaft": "input-adapter-pin-negative",
            "host": "input-root-beam-negative",
            "port": 1,
            "type": "pin-joint",
            "friction": true
          },
          {
            "shaft": "input-root-pin-negative",
            "host": "input-root-beam-negative",
            "port": 0,
            "type": "pin-joint",
            "friction": true
          },
          {
            "shaft": "input-root-pin-negative",
            "host": "input-station-a",
            "port": 5,
            "type": "pin-joint",
            "friction": true
          },
          {
            "shaft": "input-adapter-pin-positive",
            "host": "input-adapter-positive",
            "port": 1,
            "type": "pin-joint",
            "friction": true
          },
          {
            "shaft": "input-adapter-pin-positive",
            "host": "input-root-beam-positive",
            "port": 1,
            "type": "pin-joint",
            "friction": true
          },
          {
            "shaft": "input-root-pin-positive",
            "host": "input-station-a",
            "port": 0,
            "type": "pin-joint",
            "friction": true
          },
          {
            "shaft": "input-root-pin-positive",
            "host": "input-root-beam-positive",
            "port": 0,
            "type": "pin-joint",
            "friction": true
          },
          {
            "shaft": "input-local-rail-negative",
            "host": "input-adapter-negative",
            "port": 0,
            "type": "keyed"
          },
          {
            "shaft": "input-local-rail-negative",
            "host": "input-local-riser-negative",
            "port": 1,
            "type": "keyed"
          },
          {
            "shaft": "input-local-rail-negative",
            "host": "input-local-collar-negative-out",
            "port": 0,
            "type": "keyed"
          },
          {
            "shaft": "input-local-rail-positive",
            "host": "input-adapter-positive",
            "port": 0,
            "type": "keyed"
          },
          {
            "shaft": "input-local-rail-positive",
            "host": "input-local-riser-positive",
            "port": 1,
            "type": "keyed"
          },
          {
            "shaft": "input-local-rail-positive",
            "host": "input-local-collar-positive-in",
            "port": 0,
            "type": "keyed"
          },
          {
            "shaft": "input-shaft",
            "host": "input-station-a",
            "port": 3,
            "type": "free-rotation"
          },
          {
            "shaft": "input-shaft",
            "host": "input-pinion",
            "port": 0,
            "type": "keyed"
          },
          {
            "shaft": "input-shaft",
            "host": "input-pinion-stop",
            "port": 0,
            "type": "keyed"
          },
          {
            "shaft": "input-shaft",
            "host": "input-front-stop",
            "port": 0,
            "type": "keyed"
          },
          {
            "shaft": "input-shaft",
            "host": "input-rear-stop",
            "port": 0,
            "type": "keyed"
          },
          {
            "shaft": "input-shaft",
            "host": "input-station-b",
            "port": 1,
            "type": "free-rotation"
          },
          {
            "shaft": "middle-pin--1",
            "host": "input-station-a",
            "port": 2,
            "type": "pin-joint",
            "friction": true
          },
          {
            "shaft": "middle-pin--1",
            "host": "input-middle",
            "port": 2,
            "type": "pin-joint",
            "friction": true
          },
          {
            "shaft": "middle-pin-3",
            "host": "input-station-a",
            "port": 1,
            "type": "pin-joint",
            "friction": true
          },
          {
            "shaft": "middle-pin-3",
            "host": "input-middle",
            "port": 1,
            "type": "pin-joint",
            "friction": true
          },
          {
            "shaft": "station-b-pin-2",
            "host": "input-middle",
            "port": 4,
            "type": "pin-joint",
            "friction": true
          },
          {
            "shaft": "station-b-pin-2",
            "host": "input-station-b",
            "port": 7,
            "type": "pin-joint",
            "friction": true
          },
          {
            "shaft": "station-b-pin-4",
            "host": "input-middle",
            "port": 5,
            "type": "pin-joint",
            "friction": true
          },
          {
            "shaft": "station-b-pin-4",
            "host": "input-station-b",
            "port": 8,
            "type": "pin-joint",
            "friction": true
          },
          {
            "shaft": "input-wing-pin-1",
            "host": "input-station-a",
            "port": 4,
            "type": "pin-joint",
            "friction": true
          },
          {
            "shaft": "input-wing-pin-1",
            "host": "input-middle-wing",
            "port": 2,
            "type": "pin-joint",
            "friction": true
          },
          {
            "shaft": "input-wing-pin-2",
            "host": "input-station-a",
            "port": 6,
            "type": "pin-joint",
            "friction": true
          },
          {
            "shaft": "input-wing-pin-2",
            "host": "input-middle-wing",
            "port": 0,
            "type": "pin-joint",
            "friction": true
          }
        ]
      },
      "selectedRow": {
        "id": "32526/5/0/-3/-1/0/0/0/0/1:2780/4.5/0/-1/1/0/0/0/0/1:2780/4.5/0/-2/1/0/0/0/0/1:32009/6/0/-1/-1/0/0/0/0/1:2780/5.5/2/-3/1/0/0/0/0/1:2780/5.5/3/-3/1/0/0/0/0/1:32526/5/0/3/1/0/0/0/0/-1:2780/4.5/0/1/1/0/0/0/0/1:2780/4.5/0/3/1/0/0/0/0/1",
        "kind": "dual-tower",
        "score": 2,
        "upperSides": {
          "positive": [
            "1/-3",
            "4/-3"
          ],
          "negative": [
            "1/3",
            "2/3",
            "3/3",
            "4/3"
          ]
        },
        "partCount": 166,
        "groupPartCount": 29,
        "groupMateCount": 32,
        "rayPorts": [
          {
            "shaft": "input-shaft",
            "host": "input-station-b",
            "sourcePort": [
              120,
              0,
              0
            ],
            "clearRays": 9,
            "totalRays": 9
          },
          {
            "shaft": "middle-pin--1",
            "host": "input-station-a",
            "sourcePort": [
              80,
              0,
              20
            ],
            "clearRays": 9,
            "totalRays": 9
          },
          {
            "shaft": "middle-pin--1",
            "host": "input-middle",
            "sourcePort": [
              100,
              0,
              20
            ],
            "clearRays": 9,
            "totalRays": 9
          },
          {
            "shaft": "middle-pin-3",
            "host": "input-station-a",
            "sourcePort": [
              80,
              0,
              40
            ],
            "clearRays": 9,
            "totalRays": 9
          },
          {
            "shaft": "middle-pin-3",
            "host": "input-middle",
            "sourcePort": [
              100,
              0,
              40
            ],
            "clearRays": 9,
            "totalRays": 9
          },
          {
            "shaft": "station-b-pin-2",
            "host": "input-middle",
            "sourcePort": [
              100,
              -40,
              60
            ],
            "clearRays": 9,
            "totalRays": 9
          },
          {
            "shaft": "station-b-pin-2",
            "host": "input-station-b",
            "sourcePort": [
              120,
              -40,
              60
            ],
            "clearRays": 9,
            "totalRays": 9
          },
          {
            "shaft": "station-b-pin-4",
            "host": "input-middle",
            "sourcePort": [
              100,
              -60,
              60
            ],
            "clearRays": 9,
            "totalRays": 9
          },
          {
            "shaft": "station-b-pin-4",
            "host": "input-station-b",
            "sourcePort": [
              120,
              -60,
              60
            ],
            "clearRays": 9,
            "totalRays": 9
          },
          {
            "shaft": "input-wing-pin-1",
            "host": "input-station-a",
            "sourcePort": [
              80,
              0,
              -20
            ],
            "clearRays": 9,
            "totalRays": 9
          },
          {
            "shaft": "input-wing-pin-1",
            "host": "input-middle-wing",
            "sourcePort": [
              100,
              0,
              -20
            ],
            "clearRays": 9,
            "totalRays": 9
          },
          {
            "shaft": "input-wing-pin-2",
            "host": "input-station-a",
            "sourcePort": [
              80,
              0,
              -60
            ],
            "clearRays": 9,
            "totalRays": 9
          },
          {
            "shaft": "input-wing-pin-2",
            "host": "input-middle-wing",
            "sourcePort": [
              100,
              0,
              -60
            ],
            "clearRays": 9,
            "totalRays": 9
          }
        ],
        "marginLdu": 5.297397,
        "poses": [
          {
            "pose": "neutral",
            "clear": true,
            "rejectedPair": null,
            "checkedPairs": 1436,
            "positiveAabbPairs": 0,
            "boundaryContactPairs": 10
          },
          {
            "pose": "bump",
            "clear": true,
            "rejectedPair": null,
            "checkedPairs": 1436,
            "positiveAabbPairs": 0,
            "boundaryContactPairs": 10
          },
          {
            "pose": "droop",
            "clear": true,
            "rejectedPair": null,
            "checkedPairs": 1436,
            "positiveAabbPairs": 0,
            "boundaryContactPairs": 10
          },
          {
            "pose": "split",
            "clear": true,
            "rejectedPair": null,
            "checkedPairs": 1436,
            "positiveAabbPairs": 0,
            "boundaryContactPairs": 10
          },
          {
            "pose": "split-reverse",
            "clear": true,
            "rejectedPair": null,
            "checkedPairs": 1436,
            "positiveAabbPairs": 0,
            "boundaryContactPairs": 10
          }
        ],
        "passed": true
      },
      "selectionPolicy": "Maximum smaller-side upper port count, then balanced lateral reach, then total upper port count, then lexical exact record signature.",
      "sourceParts": [
        {
          "id": "11478",
          "rootSha256": "61b24c21ff9f94a34efe16c178efc2c28b2d16b3d83c3e40c8010f1b987bd61e",
          "triangles": 1684
        },
        {
          "id": "24316",
          "rootSha256": "9dc8ccbeff15c6a7ef20e9109d8d5eac17a4ef9e9a7ff229cec58a56880062f0",
          "triangles": 168
        },
        {
          "id": "2780",
          "rootSha256": "2628d30bcfa42b3a616da38b8020cbc2b1edb98b055329cfac56425cdc9a8277",
          "triangles": 1504
        },
        {
          "id": "32009",
          "rootSha256": "aacf33974d07de7cddf19a803972f12c224e1a2a6fd10b59ed1213288ff65f4c",
          "triangles": 4352
        },
        {
          "id": "32073",
          "rootSha256": "2d4c66bf2cbfcb3aca89ddb2fd8ecc50631093f6e3d693ffd6d9ccbd63beadbf",
          "triangles": 176
        },
        {
          "id": "32123a",
          "rootSha256": "a7e874500e3dcda9f4041acc9f620bffded7ade9745d8fa2f45695fbb063e1c7",
          "triangles": 480
        },
        {
          "id": "32140",
          "rootSha256": "5c9def4c5be03a5be161a060cd0a106cbb9bffef7117973181123c33f6200f4d",
          "triangles": 1792
        },
        {
          "id": "32270",
          "rootSha256": "61e8f2844749dcbe2d0f7be8e1c04b43c3a8e48bdc13d1a1e40d52cba8c1ca84",
          "triangles": 1192
        },
        {
          "id": "32523",
          "rootSha256": "37d90eaee5ba21c0c20b25af1b299ae9a17ff945fdbcd3c3fe1d02039c22f3f7",
          "triangles": 1132
        },
        {
          "id": "32524",
          "rootSha256": "2c2c55243d404a65b013ea96aeaffc398cb65ae4a0be1fc7246c8a44e0f22947",
          "triangles": 2876
        },
        {
          "id": "32526",
          "rootSha256": "46d0ec20762972e43e30e06cb724159f59906baac70aea4adbaab46dc0ba692d",
          "triangles": 2848
        },
        {
          "id": "3673",
          "rootSha256": "d846c8c80ecd254b61378e7a40b5b75b243be75de63b2458ac834de988c05b7b",
          "triangles": 784
        },
        {
          "id": "3705",
          "rootSha256": "ed90738971675e2dbd05b5a0aecaccf2da32e62b4e9085b886f084de890a853a",
          "triangles": 176
        },
        {
          "id": "3707",
          "rootSha256": "e7843fe0f96ce7c6c99cd79bff5ee5d5493e438bfb822f00a739f900bf3374ae",
          "triangles": 176
        },
        {
          "id": "41677",
          "rootSha256": "3f191b47ab7e31b425a4b8bd96e3b2ddb4216d703b5f579d0e9b60202b1ca071",
          "triangles": 356
        },
        {
          "id": "41896",
          "rootSha256": "f2eaf0a273483607278afaa5b2a35d519e75248ea659c5852a0f8ee589282c86",
          "triangles": 6212
        },
        {
          "id": "41897",
          "rootSha256": "e57786e94ce00de265572fae3b2ec07545a2960003697ebc5223db103f2a768b",
          "triangles": 7008
        },
        {
          "id": "4519",
          "rootSha256": "ecec609013e9d7af63c352cb61d990077c005c4c5453e121b3d192914ab55ff0",
          "triangles": 176
        },
        {
          "id": "55013",
          "rootSha256": "33df6317275cd8d01e333ff9d727f8741d7f59fe877d0098b8f688edda8d8ee6",
          "triangles": 168
        },
        {
          "id": "60485",
          "rootSha256": "e649e13795fc8b715e86c46f33d9db857e42d6f8be50ec749e1edf9c23027746",
          "triangles": 176
        },
        {
          "id": "62519",
          "rootSha256": "3610ca0b812ce98ce31459f5f042836679c0134c323acab242d3a9ecb145ac2c",
          "triangles": 624
        },
        {
          "id": "62520",
          "rootSha256": "5b14df7dac7952ec21a1cc43e4f5fc008d5cc1f0193fafb9dc7b9713e6efbe62",
          "triangles": 940
        },
        {
          "id": "64179",
          "rootSha256": "7e8e131d8c7ca9387ba9f3b79d1fbd2f089c6d28b3f3b415bcbd1224e1629834",
          "triangles": 7728
        },
        {
          "id": "6536",
          "rootSha256": "a6d8a8a512ebf4b109a98e6cbbbc1868cec2058c771c3e7b27c7813d5676a743",
          "triangles": 804
        },
        {
          "id": "65413",
          "rootSha256": "9d7b7204924a8de13bcefa34193463e043cf742bfb8401377b9cd9aef0a26668",
          "triangles": 2926
        },
        {
          "id": "65414",
          "rootSha256": "02db0ee69d79e12f7df3788d20d590e6c933158f325a52a5fe9eddf64914f79f",
          "triangles": 1402
        },
        {
          "id": "6589",
          "rootSha256": "8064a6eff49d283d98f2a6d8a0f6bdf9873e5a8c5059d9511eeaa8e2a4d4d3e5",
          "triangles": 1252
        },
        {
          "id": "6632",
          "rootSha256": "a79de214f796e2cfcae6e2327e69ae0674f3a9727b64ab3d644203d18fde394a",
          "triangles": 812
        }
      ],
      "physicalFitCertified": false,
      "vehicleInstalled": false,
      "sourceMotionAccepted": false,
      "groundClearanceAccepted": false,
      "pairedSuspensionAccepted": false,
      "scope": "Five frozen-phase source snapshots of changed stationary hardware against unchanged complete assembly. Sparse actual through-bore rays; positive-overlap AABB and observed non-mating triangle intersection checks; zero-thickness source boundary contacts separately counted. Prior conservative continuous vertical bound retained, not continuous collision or ground acceptance. No load, coil, fit or installation."
    },
    "81": {
      "schema": "technic-compact-input-support-source-v1",
      "sourceRelease": "2026-11",
      "fixture": {
        "wheelDiameterMm": 81.6,
        "trackStuds": 24,
        "verticalTravelEachWayStuds": 0.75
      },
      "baseCandidate": "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-both--40/60/-55/75",
      "basePartCount": 163,
      "search": {
        "schema": "technic-compact-input-support-topology-v1",
        "scope": "Original finite discrete support-topology competition with exact nominal pinned connections and prior input shaft positions. No spring coil, load, retention, vehicle installation or physical buildability acceptance.",
        "fixture": {
          "wheelDiameterMm": 81.6,
          "trackStuds": 24,
          "verticalTravelEachWayStuds": 0.75
        },
        "baseCandidate": "universal-3l/dual-collared-stations/105/3705/3707/105/3705/3707/mount-50/input-side-local-stop-both--40/60/-55/75",
        "basePartCount": 163,
        "baseGroupParts": 26,
        "baseGroupMates": 28,
        "frontFree": [
          "0/-2",
          "0/-1",
          "0/1",
          "0/3"
        ],
        "frontTaken": [
          "0/2",
          "0/-3",
          "0/0"
        ],
        "rearBearingPlacements": 752,
        "frameCounts": {
          "eligiblePrimary": 16,
          "primaryValidated": 2,
          "bearingPlacements": 4,
          "pinPairs": 4,
          "primaryGraphPass": 4,
          "completeGraphPass": 4,
          "framePlacements": 280
        },
        "towerCounts": {
          "eligiblePrimary": 52,
          "primaryValidated": 10,
          "bearingPlacements": 23,
          "pinPairs": 37,
          "primaryGraphPass": 37,
          "completeGraphPass": 130,
          "towerPlacements": 10
        },
        "failures": {
          "frame-front:BODY_OVERLAP": 34,
          "frame-front:INCOMPATIBLE_INTERSECTION": 34,
          "tower-front:BODY_OVERLAP": 42
        },
        "physicalFitCertified": false,
        "vehicleInstalled": false,
        "sourceMotionAccepted": false,
        "pairedSuspensionAccepted": false
      },
      "counters": {
        "nominal": 134,
        "sourceRayRejected": 0,
        "verticalRejected": 0,
        "finiteRejected": 0,
        "passed": 134,
        "passedDual": 130,
        "passedFrame": 4
      },
      "candidateDigest": "045c0de5fc075834d22af03d277af21a33a4092023b10e71904d250ea75aa18b",
      "sourceRowsDigest": "28880e08e51c4d43dd8cb08174f31cf72b86f3e158235a4b75ca3e789a854c73",
      "selected": {
        "id": "32526/5/0/-3/-1/0/0/0/0/1:2780/4.5/0/-1/1/0/0/0/0/1:2780/4.5/0/-2/1/0/0/0/0/1:32009/6/0/-1/-1/0/0/0/0/1:2780/5.5/2/-3/1/0/0/0/0/1:2780/5.5/3/-3/1/0/0/0/0/1:32526/5/0/3/1/0/0/0/0/-1:2780/4.5/0/1/1/0/0/0/0/1:2780/4.5/0/3/1/0/0/0/0/1",
        "kind": "dual-tower",
        "frame": {
          "id": "input-middle",
          "part": "32526",
          "position": [
            5,
            0,
            -3
          ],
          "axis": [
            -1,
            0,
            0
          ],
          "along": [
            0,
            0,
            1
          ],
          "colour_key": "unspecified"
        },
        "bearing": {
          "id": "input-station-b",
          "part": "32009",
          "position": [
            6,
            0,
            -1
          ],
          "axis": [
            -1,
            0,
            0
          ],
          "along": [
            0,
            0,
            1
          ],
          "colour_key": "unspecified"
        },
        "wing": {
          "id": "input-middle",
          "part": "32526",
          "position": [
            5,
            0,
            3
          ],
          "axis": [
            1,
            0,
            0
          ],
          "along": [
            0,
            0,
            -1
          ],
          "colour_key": "unspecified"
        },
        "frontSeats": [
          "0/-1",
          "0/-2"
        ],
        "backSeats": [
          "2/-3",
          "3/-3"
        ],
        "wingSeats": [
          "0/1",
          "0/3"
        ],
        "score": 2,
        "side": {
          "positive": [
            "1/-3",
            "4/-3"
          ],
          "negative": [
            "1/3",
            "2/3",
            "3/3",
            "4/3"
          ]
        },
        "added": [
          {
            "id": "input-middle",
            "part": "32526",
            "position": [
              5,
              0,
              -3
            ],
            "axis": [
              -1,
              0,
              0
            ],
            "along": [
              0,
              0,
              1
            ],
            "colour_key": "unspecified"
          },
          {
            "id": "middle-pin--1",
            "part": "2780",
            "position": [
              4.5,
              0,
              -1
            ],
            "axis": [
              1,
              0,
              0
            ],
            "along": [
              0,
              0,
              1
            ],
            "colour_key": "unspecified"
          },
          {
            "id": "middle-pin-3",
            "part": "2780",
            "position": [
              4.5,
              0,
              -2
            ],
            "axis": [
              1,
              0,
              0
            ],
            "along": [
              0,
              0,
              1
            ],
            "colour_key": "unspecified"
          },
          {
            "id": "input-station-b",
            "part": "32009",
            "position": [
              6,
              0,
              -1
            ],
            "axis": [
              -1,
              0,
              0
            ],
            "along": [
              0,
              0,
              1
            ],
            "colour_key": "unspecified"
          },
          {
            "id": "station-b-pin-2",
            "part": "2780",
            "position": [
              5.5,
              2,
              -3
            ],
            "axis": [
              1,
              0,
              0
            ],
            "along": [
              0,
              0,
              1
            ],
            "colour_key": "unspecified"
          },
          {
            "id": "station-b-pin-4",
            "part": "2780",
            "position": [
              5.5,
              3,
              -3
            ],
            "axis": [
              1,
              0,
              0
            ],
            "along": [
              0,
              0,
              1
            ],
            "colour_key": "unspecified"
          },
          {
            "id": "input-middle-wing",
            "part": "32526",
            "position": [
              5,
              0,
              3
            ],
            "axis": [
              1,
              0,
              0
            ],
            "along": [
              0,
              0,
              -1
            ],
            "colour_key": "unspecified"
          },
          {
            "id": "input-wing-pin-1",
            "part": "2780",
            "position": [
              4.5,
              0,
              1
            ],
            "axis": [
              1,
              0,
              0
            ],
            "along": [
              0,
              0,
              1
            ],
            "colour_key": "unspecified"
          },
          {
            "id": "input-wing-pin-2",
            "part": "2780",
            "position": [
              4.5,
              0,
              3
            ],
            "axis": [
              1,
              0,
              0
            ],
            "along": [
              0,
              0,
              1
            ],
            "colour_key": "unspecified"
          }
        ],
        "records": [
          {
            "id": "input-middle",
            "part": "32526",
            "modelId": "32526",
            "colour": "16",
            "position": [
              100,
              -80,
              60
            ],
            "matrix": [
              0,
              -1,
              0,
              0,
              0,
              1,
              -1,
              0,
              0
            ]
          },
          {
            "id": "middle-pin--1",
            "part": "2780",
            "modelId": "2780",
            "colour": "16",
            "position": [
              90,
              0,
              20
            ],
            "matrix": [
              1,
              0,
              0,
              0,
              0,
              1,
              0,
              -1,
              0
            ]
          },
          {
            "id": "middle-pin-3",
            "part": "2780",
            "modelId": "2780",
            "colour": "16",
            "position": [
              90,
              0,
              40
            ],
            "matrix": [
              1,
              0,
              0,
              0,
              0,
              1,
              0,
              -1,
              0
            ]
          },
          {
            "id": "input-station-b",
            "part": "32009",
            "modelId": "32009",
            "colour": "16",
            "position": [
              120,
              0,
              60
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
            ]
          },
          {
            "id": "station-b-pin-2",
            "part": "2780",
            "modelId": "2780",
            "colour": "16",
            "position": [
              110,
              -40,
              60
            ],
            "matrix": [
              1,
              0,
              0,
              0,
              0,
              1,
              0,
              -1,
              0
            ]
          },
          {
            "id": "station-b-pin-4",
            "part": "2780",
            "modelId": "2780",
            "colour": "16",
            "position": [
              110,
              -60,
              60
            ],
            "matrix": [
              1,
              0,
              0,
              0,
              0,
              1,
              0,
              -1,
              0
            ]
          },
          {
            "id": "input-middle-wing",
            "part": "32526",
            "modelId": "32526",
            "colour": "16",
            "position": [
              100,
              -80,
              -60
            ],
            "matrix": [
              0,
              1,
              0,
              0,
              0,
              1,
              1,
              0,
              0
            ]
          },
          {
            "id": "input-wing-pin-1",
            "part": "2780",
            "modelId": "2780",
            "colour": "16",
            "position": [
              90,
              0,
              -20
            ],
            "matrix": [
              1,
              0,
              0,
              0,
              0,
              1,
              0,
              -1,
              0
            ]
          },
          {
            "id": "input-wing-pin-2",
            "part": "2780",
            "modelId": "2780",
            "colour": "16",
            "position": [
              90,
              0,
              -60
            ],
            "matrix": [
              1,
              0,
              0,
              0,
              0,
              1,
              0,
              -1,
              0
            ]
          }
        ],
        "mates": [
          {
            "shaft": "input-adapter-pin-negative",
            "host": "input-adapter-negative",
            "port": 1,
            "type": "pin-joint",
            "friction": true
          },
          {
            "shaft": "input-adapter-pin-negative",
            "host": "input-root-beam-negative",
            "port": 1,
            "type": "pin-joint",
            "friction": true
          },
          {
            "shaft": "input-root-pin-negative",
            "host": "input-root-beam-negative",
            "port": 0,
            "type": "pin-joint",
            "friction": true
          },
          {
            "shaft": "input-root-pin-negative",
            "host": "input-station-a",
            "port": 5,
            "type": "pin-joint",
            "friction": true
          },
          {
            "shaft": "input-adapter-pin-positive",
            "host": "input-adapter-positive",
            "port": 1,
            "type": "pin-joint",
            "friction": true
          },
          {
            "shaft": "input-adapter-pin-positive",
            "host": "input-root-beam-positive",
            "port": 1,
            "type": "pin-joint",
            "friction": true
          },
          {
            "shaft": "input-root-pin-positive",
            "host": "input-station-a",
            "port": 0,
            "type": "pin-joint",
            "friction": true
          },
          {
            "shaft": "input-root-pin-positive",
            "host": "input-root-beam-positive",
            "port": 0,
            "type": "pin-joint",
            "friction": true
          },
          {
            "shaft": "input-local-rail-negative",
            "host": "input-adapter-negative",
            "port": 0,
            "type": "keyed"
          },
          {
            "shaft": "input-local-rail-negative",
            "host": "input-local-riser-negative",
            "port": 1,
            "type": "keyed"
          },
          {
            "shaft": "input-local-rail-negative",
            "host": "input-local-collar-negative-out",
            "port": 0,
            "type": "keyed"
          },
          {
            "shaft": "input-local-rail-positive",
            "host": "input-adapter-positive",
            "port": 0,
            "type": "keyed"
          },
          {
            "shaft": "input-local-rail-positive",
            "host": "input-local-riser-positive",
            "port": 1,
            "type": "keyed"
          },
          {
            "shaft": "input-local-rail-positive",
            "host": "input-local-collar-positive-in",
            "port": 0,
            "type": "keyed"
          },
          {
            "shaft": "input-shaft",
            "host": "input-station-a",
            "port": 3,
            "type": "free-rotation"
          },
          {
            "shaft": "input-shaft",
            "host": "input-pinion",
            "port": 0,
            "type": "keyed"
          },
          {
            "shaft": "input-shaft",
            "host": "input-pinion-stop",
            "port": 0,
            "type": "keyed"
          },
          {
            "shaft": "input-shaft",
            "host": "input-front-stop",
            "port": 0,
            "type": "keyed"
          },
          {
            "shaft": "input-shaft",
            "host": "input-rear-stop",
            "port": 0,
            "type": "keyed"
          },
          {
            "shaft": "input-shaft",
            "host": "input-station-b",
            "port": 1,
            "type": "free-rotation"
          },
          {
            "shaft": "middle-pin--1",
            "host": "input-station-a",
            "port": 2,
            "type": "pin-joint",
            "friction": true
          },
          {
            "shaft": "middle-pin--1",
            "host": "input-middle",
            "port": 2,
            "type": "pin-joint",
            "friction": true
          },
          {
            "shaft": "middle-pin-3",
            "host": "input-station-a",
            "port": 1,
            "type": "pin-joint",
            "friction": true
          },
          {
            "shaft": "middle-pin-3",
            "host": "input-middle",
            "port": 1,
            "type": "pin-joint",
            "friction": true
          },
          {
            "shaft": "station-b-pin-2",
            "host": "input-middle",
            "port": 4,
            "type": "pin-joint",
            "friction": true
          },
          {
            "shaft": "station-b-pin-2",
            "host": "input-station-b",
            "port": 7,
            "type": "pin-joint",
            "friction": true
          },
          {
            "shaft": "station-b-pin-4",
            "host": "input-middle",
            "port": 5,
            "type": "pin-joint",
            "friction": true
          },
          {
            "shaft": "station-b-pin-4",
            "host": "input-station-b",
            "port": 8,
            "type": "pin-joint",
            "friction": true
          },
          {
            "shaft": "input-wing-pin-1",
            "host": "input-station-a",
            "port": 4,
            "type": "pin-joint",
            "friction": true
          },
          {
            "shaft": "input-wing-pin-1",
            "host": "input-middle-wing",
            "port": 2,
            "type": "pin-joint",
            "friction": true
          },
          {
            "shaft": "input-wing-pin-2",
            "host": "input-station-a",
            "port": 6,
            "type": "pin-joint",
            "friction": true
          },
          {
            "shaft": "input-wing-pin-2",
            "host": "input-middle-wing",
            "port": 0,
            "type": "pin-joint",
            "friction": true
          }
        ]
      },
      "selectedRow": {
        "id": "32526/5/0/-3/-1/0/0/0/0/1:2780/4.5/0/-1/1/0/0/0/0/1:2780/4.5/0/-2/1/0/0/0/0/1:32009/6/0/-1/-1/0/0/0/0/1:2780/5.5/2/-3/1/0/0/0/0/1:2780/5.5/3/-3/1/0/0/0/0/1:32526/5/0/3/1/0/0/0/0/-1:2780/4.5/0/1/1/0/0/0/0/1:2780/4.5/0/3/1/0/0/0/0/1",
        "kind": "dual-tower",
        "score": 2,
        "upperSides": {
          "positive": [
            "1/-3",
            "4/-3"
          ],
          "negative": [
            "1/3",
            "2/3",
            "3/3",
            "4/3"
          ]
        },
        "partCount": 166,
        "groupPartCount": 29,
        "groupMateCount": 32,
        "rayPorts": [
          {
            "shaft": "input-shaft",
            "host": "input-station-b",
            "sourcePort": [
              120,
              0,
              0
            ],
            "clearRays": 9,
            "totalRays": 9
          },
          {
            "shaft": "middle-pin--1",
            "host": "input-station-a",
            "sourcePort": [
              80,
              0,
              20
            ],
            "clearRays": 9,
            "totalRays": 9
          },
          {
            "shaft": "middle-pin--1",
            "host": "input-middle",
            "sourcePort": [
              100,
              0,
              20
            ],
            "clearRays": 9,
            "totalRays": 9
          },
          {
            "shaft": "middle-pin-3",
            "host": "input-station-a",
            "sourcePort": [
              80,
              0,
              40
            ],
            "clearRays": 9,
            "totalRays": 9
          },
          {
            "shaft": "middle-pin-3",
            "host": "input-middle",
            "sourcePort": [
              100,
              0,
              40
            ],
            "clearRays": 9,
            "totalRays": 9
          },
          {
            "shaft": "station-b-pin-2",
            "host": "input-middle",
            "sourcePort": [
              100,
              -40,
              60
            ],
            "clearRays": 9,
            "totalRays": 9
          },
          {
            "shaft": "station-b-pin-2",
            "host": "input-station-b",
            "sourcePort": [
              120,
              -40,
              60
            ],
            "clearRays": 9,
            "totalRays": 9
          },
          {
            "shaft": "station-b-pin-4",
            "host": "input-middle",
            "sourcePort": [
              100,
              -60,
              60
            ],
            "clearRays": 9,
            "totalRays": 9
          },
          {
            "shaft": "station-b-pin-4",
            "host": "input-station-b",
            "sourcePort": [
              120,
              -60,
              60
            ],
            "clearRays": 9,
            "totalRays": 9
          },
          {
            "shaft": "input-wing-pin-1",
            "host": "input-station-a",
            "sourcePort": [
              80,
              0,
              -20
            ],
            "clearRays": 9,
            "totalRays": 9
          },
          {
            "shaft": "input-wing-pin-1",
            "host": "input-middle-wing",
            "sourcePort": [
              100,
              0,
              -20
            ],
            "clearRays": 9,
            "totalRays": 9
          },
          {
            "shaft": "input-wing-pin-2",
            "host": "input-station-a",
            "sourcePort": [
              80,
              0,
              -60
            ],
            "clearRays": 9,
            "totalRays": 9
          },
          {
            "shaft": "input-wing-pin-2",
            "host": "input-middle-wing",
            "sourcePort": [
              100,
              0,
              -60
            ],
            "clearRays": 9,
            "totalRays": 9
          }
        ],
        "marginLdu": 31.478979,
        "poses": [
          {
            "pose": "neutral",
            "clear": true,
            "rejectedPair": null,
            "checkedPairs": 1436,
            "positiveAabbPairs": 0,
            "boundaryContactPairs": 10
          },
          {
            "pose": "bump",
            "clear": true,
            "rejectedPair": null,
            "checkedPairs": 1436,
            "positiveAabbPairs": 0,
            "boundaryContactPairs": 10
          },
          {
            "pose": "droop",
            "clear": true,
            "rejectedPair": null,
            "checkedPairs": 1436,
            "positiveAabbPairs": 0,
            "boundaryContactPairs": 10
          },
          {
            "pose": "split",
            "clear": true,
            "rejectedPair": null,
            "checkedPairs": 1436,
            "positiveAabbPairs": 0,
            "boundaryContactPairs": 10
          },
          {
            "pose": "split-reverse",
            "clear": true,
            "rejectedPair": null,
            "checkedPairs": 1436,
            "positiveAabbPairs": 0,
            "boundaryContactPairs": 10
          }
        ],
        "passed": true
      },
      "selectionPolicy": "Maximum smaller-side upper port count, then balanced lateral reach, then total upper port count, then lexical exact record signature.",
      "sourceParts": [
        {
          "id": "11478",
          "rootSha256": "61b24c21ff9f94a34efe16c178efc2c28b2d16b3d83c3e40c8010f1b987bd61e",
          "triangles": 1684
        },
        {
          "id": "24316",
          "rootSha256": "9dc8ccbeff15c6a7ef20e9109d8d5eac17a4ef9e9a7ff229cec58a56880062f0",
          "triangles": 168
        },
        {
          "id": "2780",
          "rootSha256": "2628d30bcfa42b3a616da38b8020cbc2b1edb98b055329cfac56425cdc9a8277",
          "triangles": 1504
        },
        {
          "id": "2997",
          "rootSha256": "ba2101241828d0e70f4e34283150fad738325c310ee6bd72e0b7a71e911bbff9",
          "triangles": 5760
        },
        {
          "id": "32009",
          "rootSha256": "aacf33974d07de7cddf19a803972f12c224e1a2a6fd10b59ed1213288ff65f4c",
          "triangles": 4352
        },
        {
          "id": "32073",
          "rootSha256": "2d4c66bf2cbfcb3aca89ddb2fd8ecc50631093f6e3d693ffd6d9ccbd63beadbf",
          "triangles": 176
        },
        {
          "id": "32123a",
          "rootSha256": "a7e874500e3dcda9f4041acc9f620bffded7ade9745d8fa2f45695fbb063e1c7",
          "triangles": 480
        },
        {
          "id": "32140",
          "rootSha256": "5c9def4c5be03a5be161a060cd0a106cbb9bffef7117973181123c33f6200f4d",
          "triangles": 1792
        },
        {
          "id": "32270",
          "rootSha256": "61e8f2844749dcbe2d0f7be8e1c04b43c3a8e48bdc13d1a1e40d52cba8c1ca84",
          "triangles": 1192
        },
        {
          "id": "32523",
          "rootSha256": "37d90eaee5ba21c0c20b25af1b299ae9a17ff945fdbcd3c3fe1d02039c22f3f7",
          "triangles": 1132
        },
        {
          "id": "32524",
          "rootSha256": "2c2c55243d404a65b013ea96aeaffc398cb65ae4a0be1fc7246c8a44e0f22947",
          "triangles": 2876
        },
        {
          "id": "32526",
          "rootSha256": "46d0ec20762972e43e30e06cb724159f59906baac70aea4adbaab46dc0ba692d",
          "triangles": 2848
        },
        {
          "id": "3673",
          "rootSha256": "d846c8c80ecd254b61378e7a40b5b75b243be75de63b2458ac834de988c05b7b",
          "triangles": 784
        },
        {
          "id": "3705",
          "rootSha256": "ed90738971675e2dbd05b5a0aecaccf2da32e62b4e9085b886f084de890a853a",
          "triangles": 176
        },
        {
          "id": "3707",
          "rootSha256": "e7843fe0f96ce7c6c99cd79bff5ee5d5493e438bfb822f00a739f900bf3374ae",
          "triangles": 176
        },
        {
          "id": "41677",
          "rootSha256": "3f191b47ab7e31b425a4b8bd96e3b2ddb4216d703b5f579d0e9b60202b1ca071",
          "triangles": 356
        },
        {
          "id": "44772",
          "rootSha256": "97cf0b8800d3b2192a35b6f3aaa5ea7bb85547ebdcbb3d826bc7112f7116fffb",
          "triangles": 5502
        },
        {
          "id": "4519",
          "rootSha256": "ecec609013e9d7af63c352cb61d990077c005c4c5453e121b3d192914ab55ff0",
          "triangles": 176
        },
        {
          "id": "55013",
          "rootSha256": "33df6317275cd8d01e333ff9d727f8741d7f59fe877d0098b8f688edda8d8ee6",
          "triangles": 168
        },
        {
          "id": "60485",
          "rootSha256": "e649e13795fc8b715e86c46f33d9db857e42d6f8be50ec749e1edf9c23027746",
          "triangles": 176
        },
        {
          "id": "62519",
          "rootSha256": "3610ca0b812ce98ce31459f5f042836679c0134c323acab242d3a9ecb145ac2c",
          "triangles": 624
        },
        {
          "id": "62520",
          "rootSha256": "5b14df7dac7952ec21a1cc43e4f5fc008d5cc1f0193fafb9dc7b9713e6efbe62",
          "triangles": 940
        },
        {
          "id": "64179",
          "rootSha256": "7e8e131d8c7ca9387ba9f3b79d1fbd2f089c6d28b3f3b415bcbd1224e1629834",
          "triangles": 7728
        },
        {
          "id": "6536",
          "rootSha256": "a6d8a8a512ebf4b109a98e6cbbbc1868cec2058c771c3e7b27c7813d5676a743",
          "triangles": 804
        },
        {
          "id": "65413",
          "rootSha256": "9d7b7204924a8de13bcefa34193463e043cf742bfb8401377b9cd9aef0a26668",
          "triangles": 2926
        },
        {
          "id": "65414",
          "rootSha256": "02db0ee69d79e12f7df3788d20d590e6c933158f325a52a5fe9eddf64914f79f",
          "triangles": 1402
        },
        {
          "id": "6589",
          "rootSha256": "8064a6eff49d283d98f2a6d8a0f6bdf9873e5a8c5059d9511eeaa8e2a4d4d3e5",
          "triangles": 1252
        },
        {
          "id": "6632",
          "rootSha256": "a79de214f796e2cfcae6e2327e69ae0674f3a9727b64ab3d644203d18fde394a",
          "triangles": 812
        }
      ],
      "physicalFitCertified": false,
      "vehicleInstalled": false,
      "sourceMotionAccepted": false,
      "groundClearanceAccepted": false,
      "pairedSuspensionAccepted": false,
      "scope": "Five frozen-phase source snapshots of changed stationary hardware against unchanged complete assembly. Sparse actual through-bore rays; positive-overlap AABB and observed non-mating triangle intersection checks; zero-thickness source boundary contacts separately counted. Prior conservative continuous vertical bound retained, not continuous collision or ground acceptance. No load, coil, fit or installation."
    }
  }
};if(typeof module==='object'&&module.exports)module.exports=p;else root.TechnicCompactInputSupportSourceProfile=p;})(typeof globalThis!=='undefined'?globalThis:this);
