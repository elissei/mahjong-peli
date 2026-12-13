# Mahjong Solitaire

Suomenkielinen yhden pelaajan Mahjong. Viisi vaikeustasoa (32–144 laattaa), vaalea ja tumma teema, kolme laattatyyliä (Klassinen, Bambu ja Selluloidi), ajastin, pelin jatkaminen ja tasokohtaiset ennätykset. Pelitiedot tallentuvat vain omalle laitteelle.

## Android 8.0+

[Lataa Mahjong 0.5 -beta (APK)](https://github.com/elissei/mahjong-peli/releases/download/v0.5-android/Mahjong-Android-0.5.apk). Avaa tiedosto puhelimen **Lataukset**-kansiosta ja valitse **Asenna**. Jos Android pyytää lupaa, salli asennus tälle lähteelle ja palaa asennukseen. Aiemman Mahjong-betan voi päivittää poistamatta peliä. Voit myös [pelata selaimessa](https://elisseihilakivi.com/mahjong/).

## Selain ja kehitys

Aja `npm start` ja avaa http://127.0.0.1:3010. Testaa `npm test` (Node.js 20+). Android-betan voi rakentaa `android/build-apk.ps1`-skriptillä. Beta-avain pidetään erillään projektista. Ei Google Play -julkaisua.
