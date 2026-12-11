# v376 optional recordings

Place the supplied original MP3s at these paths relative to dist:

| Original | Destination | SHA-256 |
|---|---|---|
| ファールボール_声.mp3 | assets/audio/foul-ball-warning.mp3 | 8f8d2c53ae06e7e230178cfddf222f4f78db219c967fb5b5b0249c1aadbe74c7 |
| 飴モモンガ.mp3 | assets/audio/momonga-chance.mp3 | 53cb38204e6db04e4849a71d3b27569b0662ad39901d5e0d8ecacc352c9de9dc |
| やってられるか_声.mp3 | assets/audio/momonga-chance-out.mp3 | 5b020e6ea91b7c848c58f386f775b40743e966b76a4f67d90c7f3cd8e2ea29ca |

Without the recordings, the new foul warning is silent and the chance song and voice fall back to the existing Momonga recordings. The service worker treats audio as optional media and never blocks installation on a missing recording.
