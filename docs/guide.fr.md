# Guide de StlJam

[English](guide.md) · [Español](guide.es.md) · [Português (Brasil)](guide.pt-BR.md) · [Français](guide.fr.md) · [Deutsch](guide.de.md) · [简体中文](guide.zh-Hans.md)

Examinez vos pièces et assemblages dans le navigateur. Chaque commentaire conserve la version et la vue pour montrer à l’agent où modifier le modèle CAO.

## Installation et première revue

Installez [Node.js](https://nodejs.org/) 24 ou une version ultérieure. Essayez le réducteur sans connecter d’agent.

```sh
npx -y @satang2/stljam@latest demo
```

Ouvrez le lien du terminal. Choisissez la langue dans **Aide** → **Langue**. Le navigateur mémorise votre choix. Les noms et commentaires restent dans leur langue d’origine. Utilisez **Charger des modèles** pour ouvrir un STL, un 3MF ou un GLB autonome.

1. Sélectionnez Housing puis **Isoler la sélection**. Cliquez sur le fond pour désélectionner.
2. Déplacez le plan de **Coupe**. Avec **Mesurer**, cliquez sur deux surfaces. La distance se mesure sur le maillage. Vérifiez les cotes exactes en CAO.
3. Utilisez **Point** ou tracez une **Zone**. Écrivez « Épaissir cette paroi vers l’extérieur sans déplacer la face interne ». Appuyez sur Entrée ou **Ajouter un commentaire**.
4. Relisez la liste, modifiez ou supprimez des notes puis cliquez sur **Envoyer la revue**. Générez la seconde version avec la commande suivante.

```sh
npx -y @satang2/stljam@latest demo --next
```

**Comparer** synchronise les caméras, la coupe et les pièces communes. La paroi passe de 2 à 2,8 mm. Ouvrez le commentaire de la v1 pour retrouver la vue et la capture.

Pour lancer la version 0.1.11 depuis GitHub, utilisez cette commande. Ajoutez `--next` à la fin pour générer la v2.

```sh
npx -y https://github.com/satang/stljam/releases/download/v0.1.11/satang2-stljam-0.1.11.tgz demo
```

## Pièces et annotations

Épinglez des pièces ou groupes. Faites glisser la poignée ou utilisez ↑ et ↓ pour les classer. Réglez le séparateur avec ← et →. Un point orange indique un changement. Isolez les pièces modifiées, restaurez la vue précédente ou annulez un changement de visibilité.

La liste des pièces visibles reste fixe dans le commentaire. L’œil de chaque commentaire contrôle ses annotations. Celui à côté de **Commentaires** permet de choisir **Masquer toutes les annotations** ou **Afficher toutes les annotations**. Un changement de version écarte les identifiants obsolètes et privilégie la vue enregistrée de la version cible.

Avec **Peindre**, faites glisser le pointeur sur les surfaces. Dans **Dessiner**, le crayon utilise le plan de coupe ou un plan face à la caméra passant par le premier point. Les flèches entre surfaces relient des points 3D. Gardez jusqu’à quatre vues par commentaire. Faites glisser avec le bouton droit pour tourner, ajoutez Maj pour déplacer et utilisez la molette pour zoomer. Le remplissage de coupe est virtuel. Mesurez sur les faces réelles pour identifier la géométrie CAO.

## Connecter un agent

Choisissez la commande de votre agent, indiquez le chemin absolu du projet puis ouvrez une nouvelle session. Sous Windows, utilisez par exemple `C:\CAD\Gearbox`.

**Codex**

```sh
codex mcp add stljam -- npx -y @satang2/stljam@latest mcp --workspace "/absolute/path/to/cad-workspace"
```

**Claude Code**

```sh
claude mcp add --transport stdio stljam -- npx -y @satang2/stljam@latest mcp --workspace "/absolute/path/to/cad-workspace"
```

Demandez à l’agent d’ouvrir l’assemblage, de partager le lien et d’attendre vos remarques. Si **L’agent est à l’écoute** apparaît, il reçoit l’envoi directement. Sinon, utilisez **Copier le message** et collez le texte dans la discussion.

**Corriger l’envoi** ouvre une copie. **Envoyer la correction** remplace la série et **Abandonner la correction** conserve l’original. Supprimez tous les commentaires pour pouvoir retirer l’envoi. **Ajouter des commentaires** ouvre une série indépendante pour la même version.

## Publier un assemblage

Enregistrez cet exemple sous `manifest.json` à côté des deux STL. Exportez un fichier par instance et conservez les identifiants entre versions. Les chemins sont relatifs au manifeste. Utilisez `group` pour regrouper les pièces et `source` pour retrouver l’original modifiable.

```json
{
  "parts": [
    { "id": "housing", "label": "Housing", "file": "housing.stl", "units": "mm", "upAxis": "Z", "source": "gearbox.FCStd#Body", "group": ["Gearbox", "Enclosure"] },
    { "id": "lid", "label": "Lid", "file": "lid.stl", "units": "mm", "upAxis": "Z", "source": "gearbox.FCStd#Body001", "group": ["Gearbox", "Enclosure"] }
  ]
}
```

Publiez la v1, consultez les commentaires et lancez la dernière commande après modification et réexportation du modèle CAO.

```sh
npx -y @satang2/stljam@latest publish gearbox manifest.json --workspace "/absolute/path/to/cad-workspace" --title "Gearbox" --request gearbox-v1
npx -y @satang2/stljam@latest feedback gearbox
npx -y @satang2/stljam@latest publish gearbox manifest.json --workspace "/absolute/path/to/cad-workspace" --base 1 --request gearbox-v2 --note "Thickened the left wall outward."
```

Le serveur écoute sur `127.0.0.1`. Utilisez le même port et dossier de données pour la visionneuse et l’agent. Les captures et versions restent dans `~/.stljam`. Redémarrez le serveur après mise à jour. Dans **Aide**, utilisez **Copier les infos système** pour signaler un problème. Vérifiez ces données avant de les partager.
