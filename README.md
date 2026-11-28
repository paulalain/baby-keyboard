# 🎈 baby-keyboard (Bébé Clavier)

Application web pour les tout-petits : chaque touche fait apparaître des formes aléatoires
(bulles, ronds, carrés, triangles, étoiles, cœurs, animaux, lettres) accompagnées d'une note de musique.
L'écran réagit aussi aux sons captés par le micro.

## Lancer

Le micro nécessite un contexte sécurisé (`localhost` ou `https`), donc on passe par un petit serveur local :

```bash
cd baby-keyboard
python3 -m http.server 8000
```

Puis ouvrir <http://localhost:8000> (Chrome ou Edge recommandés), cocher les options et cliquer sur **C'est parti !**.

## Ce qui se passe

| Action | Réaction |
| --- | --- |
| Touche quelconque | Forme aléatoire + note (même touche = même note, gamme pentatonique) |
| Lettre / chiffre | Parfois la lettre s'affiche en grand et est prononcée |
| Animal | Le nom de l'animal est dit en français |
| Dire un animal (« chien », « meuh », « les chevaux »…) | L'animal apparaît en grand avec son nom (Chrome, Edge, Safari) |
| Espace / Entrée | Pluie de bulles |
| Toucher / clic | Forme à l'endroit touché, traînée de confettis en glissant |
| Voix, chant | Halo coloré (couleur = hauteur du son) + bulles qui montent |
| Clap, cri | Explosion de confettis + étoile |

## Sécurité pour bébé

- Plein écran + verrouillage clavier (Chrome/Edge) : **maintenir Échap** pour sortir.
- L'écran reste allumé (Wake Lock).
- Confirmation avant fermeture de l'onglet.
- Les touches système (Cmd+Q, Cmd+Tab…) ne peuvent pas être bloquées par une page web :
  pour un verrouillage total, utiliser l'Accès guidé (iPad) ou un mode kiosque.

## Fichiers

- `index.html` — écran de démarrage et canvas
- `style.css` — styles
- `app.js` — formes, animation, audio (Web Audio), micro, synthèse vocale

## Déployer sur Vercel

Site 100 % statique, aucune configuration nécessaire : importer le dépôt GitHub sur
<https://vercel.com/new> (Framework preset : **Other**, pas de commande de build), ou en CLI :

```bash
npx vercel --prod
```

Vercel sert en HTTPS, donc le micro fonctionne.

> La reconnaissance vocale utilise l'API Web Speech du navigateur : dans Chrome, l'audio est
> envoyé aux serveurs de Google pour être transcrit. Décocher l'option pour la désactiver.
