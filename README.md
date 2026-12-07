# Mahjong Solitaire

Suomenkielinen yhden pelaajan Mahjong. Viisi vaikeustasoa (32–144 laattaa), vaalea ja tumma teema, kolme laattatyyliä, ajastin, pelin jatkaminen ja tasokohtaiset ennätykset. Pelitiedot tallentuvat vain omalle laitteelle.

## Android 8.0+

[Lataa Mahjong 0.2 -beta (APK)](https://github.com/elissei/mahjong-peli/releases/download/v0.2-android/Mahjong-Android-0.2.apk). Avaa tiedosto puhelimen **Lataukset**-kansiosta ja valitse **Asenna**. Jos Android pyytää lupaa, salli asennus tälle lähteelle ja palaa asennukseen. Sovellus asentuu Sudokun rinnalle omaksi peliksi.

## Selain ja kehitys

Aja `npm start` ja avaa http://127.0.0.1:3010. Testaa `npm test` (Node.js 20+). Android-betan voi rakentaa `android/build-apk.ps1`-skriptillä. Beta-avain pidetään erillään projektista. Ei Google Play -julkaisua.
