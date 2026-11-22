GOAL:    Der Zuschauer versteht in 30 s: ein Wort im Chat baut dir etwas in Meme City – und will im LIVE "Haus" schreiben.
OUTPUT:  HyperFrames, 1080 x 1920, 30 fps
TIME:    30 s x 30 = 900 frames; Musik 128 BPM = 14.06 frames/beat; Drop bei 11.25 s (Musik ab 48.75 s)
LOOK:    Grund = echtes Minecraft-Footage (Aufnahmen aus data/video/kino), kein Void.
         Chat-Blase wie TikTok-Kommentar: weiß #FFFFFF, Radius 34 px, Schatten 0 10 30 rgba(0,0,0,.35); Avatar-Kreis #FE2C55 72 px;
         Name Inter 700 30 px #6B6B6B, Text Inter 900 52 px #111.
         Titel: Archivo Black 104 px, Großbuchstaben, Tracking -1 %, weiß mit Kontur-Schatten 0 6 0 #000; Akzent #FFC93C auf genau einem Wort.
         Endkarte: Archivo Black 150 px gelb, Label @memecitymc auf #FE2C55.
OBJECTS: Chat-Blase = TikTok-Kommentar (Avatar, @name, Text). Alles andere ist echtes Spielbild.
MOTION:  Blase rein: Feder back.out(1.6), Skala 0.6→1, 0.35 s; raus: Blur 8 px + Opacity, 0.15 s.
         Hook: Blase fliegt durch (Skala 1→7, power3.in, 0.4 s). Titel: Wort für Wort blur 6→0, 0.13 s, 0.07 s Abstand, dann stehen still.
SHOTS:   0.00–2.34  hausbau ab 4.0 s: Haus wird abgerissen; Blase "@du: Haus" springt rein, fliegt bei 1.9 s ins Bild.
         2.34–5.63  hausbau ab 6.0 s, 2x: Kran baut den Bungalow; Titel "EIN WORT." / "EIN HAUS." (HAUS gelb).
         5.63–7.50  flagge ab 5.0 s: Deutschland-Fahne; Blase "flagge deutschland".
         7.50–9.38  tierpark ab 7.7 s: Drache; Blase "haustier drache".
         9.38–13.13 gta ab 0.4 s, 1.2x: Kamera schießt hoch und stürzt aufs Haus; Blase "zeig mein Haus"; Drop bei 11.25.
         13.13–15.94 eroeffnung ab 1.0 s: Flug über die Stadt; Titel "176 HÄUSER" / "ALLE VOM CHAT GEBAUT".
         15.94–18.75 riesenrad ab 2.0 s: Titel "SOGAR EIN RIESENRAD".
         18.75–21.09 tierpark2 ab 1.0 s: Blase "tierpark".
         21.09–23.44 feuerwerk ab 4.0 s: Blase "party".
         23.44–30.00 nacht ab 1.8 s: Endkarte MEME CITY / Schreib „Haus“ im LIVE / @memecitymc, hält ab 25.0 s.
BANNED:  dunkles Void, Glow, Lila-Verläufe, Glas-Karten, alles zentriert und gleichzeitig eingeblendet, Logo in der Ecke,
         Titel, die nach dem Landen weiter driften. Keine Aufforderung zu Likes oder Geschenken (TikTok-Regeln).
QA:      Frame 0 zeigt Haus + Blase (Thumbnail). 4.0 s Kran sichtbar. 6.5 s Fahne. 8.4 s Drache. 14.5 s Titel lesbar.
         28 s Endkarte komplett, alles im Safe-Bereich 120–888 px quer, 288–1248 px hoch.
