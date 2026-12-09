# Control4

Pilotez les lampes de votre contrôleur Control4 depuis Gladys, en local.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis le catalogue des intégrations externes.
2. Cherchez **Control4** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur.

## Configuration

Ouvrez l'onglet **Configuration** et renseignez :

- **Adresse du contrôleur** : l'adresse IP locale de votre contrôleur Control4 (une adresse fixe est recommandée).
- **Email** et **mot de passe Control4** : votre compte Control4. Le cloud Control4 n'est contacté qu'une fois, pour obtenir un jeton d'accès à votre contrôleur ; les lampes sont ensuite lues et pilotées directement sur votre réseau local.
- **Intervalle de rafraîchissement** : fréquence de lecture du contrôleur (30 s par défaut).

Le bouton **Tester la connexion** vérifie les réglages.

## Utilisation

Ouvrez l'onglet Découverte : chaque lampe du contrôleur apparaît comme un appareil (marche/arrêt, plus la luminosité pour les variateurs). Ajoutez-les à vos tableaux de bord et scènes. Les changements faits depuis un clavier mural ou l'appli Control4 sont pris en compte au rafraîchissement suivant.

## Scènes et tableaux de bord

- **Déclencheurs** : _Lampe allumée ou éteinte_ (filtre par lampe et état) et _Connexion du contrôleur modifiée_ (en ligne/hors ligne).
- **Actions** : _Régler une lampe_ (luminosité 0-100, 0 l'éteint) et _Rafraîchir les lampes_.
- **Widget** : _Lampes Control4_ affiche la connexion, le nombre de lampes allumées, des tuiles en direct et un bouton pour tout éteindre.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez un ticket sur le [dépôt GitHub](https://github.com/gboulvin/gladys-control4/issues).
