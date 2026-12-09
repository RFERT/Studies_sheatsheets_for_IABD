---
title: Apprentissage non supervisé
subtitle: Explorer la structure des données sans disposer d'une cible à prédire.
domains: IA, DATA, BIG DATA
tags: apprentissage non supervisé, clustering, K-means, PCA, réduction de dimension, silhouette
niveau: Intermédiaire
duree: 80 min
objectifs: Expliquer le clustering et la réduction de dimension ; appliquer K-means et comprendre sa convergence ; choisir entre K-means, DBSCAN, hiérarchique et mélange gaussien ; relier PCA, valeurs propres et SVD ; interpréter les limites de PCA et d'une métrique de silhouette.
---

## 1. Explorer sans étiquette

En **apprentissage non supervisé**, on observe des variables \(X\) sans cible \(y\) fournie. L'algorithme cherche une structure : groupes, axes de variation ou représentation plus compacte.

Deux objectifs fréquents :

- **Clustering** : réunir des observations jugées proches selon une mesure choisie.
- **Réduction de dimension** : représenter les données avec moins de variables, en conservant une partie de leur structure.

Ces résultats ne découvrent pas nécessairement des catégories « naturelles ». Le nombre de groupes, la distance, les unités et les variables choisies influencent ce que l'algorithme trouve.

## 2. K-means : regrouper autour de centroïdes

K-means cherche à répartir les observations en \(K\) groupes en minimisant la somme des distances carrées aux centroïdes :

\[ \sum_{k=1}^{K}\sum_{x_i \in C_k}\|x_i-\mu_k\|^2 \]

Le principe itératif est le suivant :

1. Initialiser \(K\) centroïdes.
2. Affecter chaque observation au centroïde le plus proche.
3. Recalculer chaque centroïde comme la moyenne des points de son groupe.
4. Répéter jusqu'à stabilisation.

```python
from sklearn.cluster import KMeans
from sklearn.preprocessing import StandardScaler

X_scaled = StandardScaler().fit_transform(X)
model = KMeans(n_clusters=4, n_init=10, random_state=42)
groupes = model.fit_predict(X_scaled)
```

La standardisation est importante lorsque les variables ont des échelles très différentes : sinon une variable exprimée en milliers peut dominer une autre exprimée entre 0 et 1. Dans un vrai workflow d'évaluation, le scaler se place dans un `Pipeline` pour éviter les fuites.

::: warn K-means n'est pas universel
K-means privilégie des groupes compacts selon la distance euclidienne. Il est sensible à l'initialisation et aux valeurs extrêmes, et ne convient pas à toutes les formes de groupes. Le nombre \(K\) doit être choisi et justifié.
:::

::: viz kmeans K-means pas à pas
k: 3
groupes: 3
Alterne **Étape** (affectation, puis mise à jour) jusqu'à la convergence. Puis fixe k = 2 ou k = 5 alors qu'il y a 3 vrais groupes : l'algorithme converge quand même, mais vers un découpage absurde — K-means ne « découvre » pas k, c'est toi qui le choisis. Compare enfin l'initialisation aléatoire et k-means++ sur plusieurs essais.
:::

## 3. Évaluer et interpréter des groupes

Sans étiquettes de référence, il n'existe pas de score unique qui prouve qu'un clustering est « vrai ». On peut combiner :

- la stabilité des groupes si l'on change légèrement les données ou l'initialisation ;
- la cohésion et la séparation, par exemple avec le **coefficient de silhouette** ;
- l'utilité pour l'objectif métier et l'interprétation des profils obtenus.

La silhouette compare la distance d'une observation à son groupe et à son groupe voisin. Elle est généralement comprise entre -1 et 1 ; une valeur plus haute indique une meilleure séparation selon la distance choisie, pas une vérité métier.

::: quiz Quiz 4.1 — Échelles
Une variable « chiffre d'affaires » va de 0 à 1 000 000 et une variable « satisfaction » de 1 à 5. Tu lances K-means avec distance euclidienne brute. Quel risque est le plus direct ?

- [ ] La cible est automatiquement prédite
- [x] Le chiffre d'affaires peut dominer la distance à cause de son échelle
- [ ] Le nombre de groupes devient égal à cinq
  > Les grandes amplitudes contribuent davantage aux distances. Une mise à l'échelle peut être nécessaire, en respectant le découpage des données.
:::

::: quiz Quiz 4.2 — Choix de K
La silhouette maximale est obtenue pour \(K=2\). Peut-on conclure automatiquement qu'il existe exactement deux segments métier ?

- [ ] Oui, la silhouette prouve le nombre réel de segments
- [x] Non, elle mesure une séparation géométrique selon une représentation donnée
- [ ] Oui, à condition d'avoir standardisé les variables
  > La métrique aide à comparer des partitions mais ne valide pas leur sens métier. Il faut étudier les profils, la stabilité et l'objectif de segmentation.
:::

## 4. PCA : résumer les directions de variation

L'**Analyse en composantes principales** (_Principal Component Analysis_, PCA) construit de nouveaux axes orthogonaux. La première composante capture la plus grande variance possible ; les suivantes capturent le maximum restant sous contrainte d'orthogonalité.

La PCA sert à visualiser, compresser ou réduire le bruit. Elle ne sélectionne pas les variables d'origine : chaque composante est une combinaison de celles-ci. Une forte variance conservée n'implique pas que l'information utile pour une cible soit conservée.

```python
from sklearn.decomposition import PCA
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

pca = make_pipeline(StandardScaler(), PCA(n_components=2))
X_2d = pca.fit_transform(X)
```

Ici, les deux composantes facilitent une visualisation en deux dimensions. Une figure ainsi obtenue ne montre pas nécessairement toutes les distances ou séparations présentes dans l'espace original.

::: quiz Quiz 4.3 — Interpréter PCA
Les deux premières composantes de PCA expliquent 95 % de la variance. Quelle affirmation est correcte ?

- [ ] Un classifieur utilisant ces deux composantes aura nécessairement 95 % d'accuracy
- [x] La représentation conserve 95 % de la variance mesurée, pas une garantie de performance supervisée
- [ ] PCA a sélectionné les deux variables les plus importantes
  > La variance expliquée mesure l'information géométrique préservée au regard de la variance totale. Ce n'est ni une accuracy ni une sélection de colonnes d'origine.
:::

## 5. Exercice — Segmentation de clients

::: exo Exercice — Segmentation de clients
Une équipe veut segmenter ses clients à partir du montant d'achat mensuel, du nombre de visites et de l'ancienneté. Elle choisit K-means avec \(K=3\), sans mise à l'échelle, puis appelle les groupes « fidèles », « occasionnels » et « à risque ». Que faut-il corriger ou vérifier avant d'adopter ces noms ?
?? Voir la solution
Mettre les variables à l'échelle pour éviter que le montant d'achat domine mécaniquement les distances. Comparer plusieurs valeurs de \(K\), vérifier la stabilité et décrire les profils de chaque groupe. Les noms doivent découler des comportements réellement observés, pas être imposés par l'algorithme. « À risque » demande en plus une définition et une validation métier : K-means ne prédit pas un risque sans cible.
:::

## 6. Approfondissement — ce que font vraiment ces algorithmes

### Pourquoi K-means converge (et pas forcément au bon endroit)

Notons \(J = \sum_{k}\sum_{x_i \in C_k}\|x_i - \mu_k\|^2\) l'**inertie**. Chaque étape de l'algorithme fait **baisser** (ou laisse constant) \(J\) :

- **Affectation** : à centroïdes fixés, envoyer chaque point vers le centroïde le plus proche minimise son terme dans \(J\).
- **Mise à jour** : à groupes fixés, le point qui minimise \(\sum_{x_i \in C_k}\|x_i - \mu\|^2\) est la **moyenne** du groupe (annuler le gradient \(-2\sum_i (x_i - \mu)\) donne \(\mu = \bar{x}_{C_k}\)).

\(J\) décroît et ne peut prendre qu'un nombre fini de valeurs (nombre fini de partitions) : l'algorithme **s'arrête toujours**. Mais seulement sur un **minimum local** : trouver la partition optimale est NP-difficile. D'où deux parades : l'initialisation **k-means++** (Arthur et Vassilvitskii, 2007), qui tire les centroïdes initiaux loin les uns des autres (probabilité proportionnelle au carré de la distance au centroïde le plus proche), et plusieurs relances (`n_init`) dont on garde la meilleure inertie.

### Choisir K : coude et silhouette

Pour une observation \(i\), notons \(a(i)\) la distance moyenne aux points de **son** groupe et \(b(i)\) la distance moyenne aux points du groupe voisin le plus proche :

\[ s(i) = \frac{b(i) - a(i)}{\max\big(a(i), b(i)\big)} \in [-1, 1] \]

\(s(i)\) proche de 1 : bien placé ; proche de 0 : à la frontière ; négatif : probablement dans le mauvais groupe. Le score global est la moyenne des \(s(i)\).

```python
from sklearn.cluster import KMeans
from sklearn.datasets import make_blobs
from sklearn.metrics import silhouette_score

X, _ = make_blobs(n_samples=500, centers=4, cluster_std=1.0, random_state=7)   # 4 vrais groupes
for k in range(2, 8):
    km = KMeans(n_clusters=k, n_init=10, random_state=0).fit(X)
    print(f"k={k}  inertie={km.inertia_:8.1f}  silhouette={silhouette_score(X, km.labels_):.3f}")
```

| k | Inertie | Silhouette |
| --- | --- | --- |
| 2 | 15 172 | 0,588 |
| 3 | 4 313 | 0,763 |
| **4** | **920** | **0,811** |
| 5 | 818 | 0,693 |
| 6 | 731 | 0,578 |
| 7 | 651 | 0,472 |

L'inertie **baisse toujours** quand \(k\) augmente (avec \(k = n\), elle vaut 0) : on cherche le **coude**, ici net à \(k = 4\), après lequel le gain devient marginal. La silhouette, elle, a un maximum, également à 4. Sur des données réelles, le coude est souvent flou et les deux critères peuvent être en désaccord : ce sont des aides à la décision, pas des verdicts.

### Quand K-means échoue : la forme des groupes

```python
from sklearn.cluster import DBSCAN, KMeans
from sklearn.datasets import make_moons
from sklearn.metrics import adjusted_rand_score, silhouette_score

X, y_vrai = make_moons(n_samples=400, noise=0.06, random_state=0)   # deux croissants imbriqués
km = KMeans(n_clusters=2, n_init=10, random_state=0).fit(X)
db = DBSCAN(eps=0.2, min_samples=5).fit(X)
print("ARI      : kmeans", round(adjusted_rand_score(y_vrai, km.labels_), 3), "| dbscan", round(adjusted_rand_score(y_vrai, db.labels_), 3))
print("silhouette : kmeans", round(silhouette_score(X, km.labels_), 3), "| dbscan", round(silhouette_score(X, db.labels_), 3))
# ARI      : kmeans 0.274 | dbscan 1.0
# silhouette : kmeans 0.489 | dbscan 0.33
```

K-means coupe les croissants par une **droite** (ses groupes sont toujours des cellules de Voronoï, donc convexes) : l'indice de Rand ajusté (ARI, 1 = partition identique à la vérité, 0 = hasard) n'est que de 0,27. **DBSCAN**, fondé sur la **densité**, retrouve parfaitement les deux croissants (ARI = 1).

::: warn La silhouette préfère la mauvaise réponse
Ici, la silhouette de K-means (0,49) est **plus haute** que celle de la partition parfaite de DBSCAN (0,33) ! La silhouette repose sur des distances moyennes : elle favorise les groupes compacts et convexes, exactement l'hypothèse de K-means. Une métrique interne encode toujours une idée de ce qu'est un « bon » groupe : elle peut confirmer les biais de l'algorithme au lieu de les révéler. Visualiser, tester la stabilité et confronter au métier restent indispensables.
:::

### Le paysage des méthodes de clustering

| Méthode | Idée | Forme des groupes | Nombre de groupes | Points aberrants |
| --- | --- | --- | --- | --- |
| **K-means** | centroïdes, inertie | convexes, tailles proches | à fixer (`n_clusters`) | absorbés (et tirent les centroïdes) |
| **DBSCAN** | zones denses reliées (`eps`, `min_samples`) | quelconque | découvert | étiquetés **bruit** (−1) |
| **Hiérarchique** (agglomératif) | fusions successives, dendrogramme | dépend du *linkage* (Ward ≈ compact, *single* ≈ chaînes) | coupe du dendrogramme | sensibles (*single*) |
| **Mélange gaussien** (GMM) | somme de gaussiennes, algorithme EM | ellipses | à fixer (BIC pour choisir) | probabilités faibles |

Le **mélange gaussien** produit une affectation **douce** : `predict_proba` donne, pour chaque point, la probabilité d'appartenir à chaque composante — utile pour repérer les cas ambigus entre deux segments. DBSCAN a deux limites : des groupes de densités **différentes** (un seul `eps` ne convient pas à tous ; HDBSCAN, disponible dans `sklearn.cluster`, lève cette limite) et la grande dimension (malédiction de la dimension, module 0).

### PCA : la mathématique derrière

Soit \(X_c\) la matrice des données **centrées** (\(n \times p\)). La matrice de covariance est \(\Sigma = \frac{1}{n-1}X_c^{\mathsf T}X_c\). La PCA cherche la direction unitaire \(\mathbf{u}\) qui maximise la variance des projections \(\operatorname{Var}(X_c\mathbf{u}) = \mathbf{u}^{\mathsf T}\Sigma\mathbf{u}\). Avec un multiplicateur de Lagrange pour la contrainte \(\|\mathbf{u}\| = 1\), on obtient :

\[ \Sigma\,\mathbf{u} = \lambda\,\mathbf{u} \]

Les composantes principales sont les **vecteurs propres** de \(\Sigma\), et la variance portée par chacune est sa **valeur propre** \(\lambda\). La part de variance expliquée par la composante \(j\) vaut \(\lambda_j / \sum_k \lambda_k\). En pratique, on calcule tout par **SVD** de \(X_c = U S V^{\mathsf T}\) (plus stable que de former \(\Sigma\)) : les lignes de \(V^{\mathsf T}\) sont les axes, et \(\lambda_j = s_j^2/(n-1)\).

```python
import numpy as np
from sklearn.decomposition import PCA

rng = np.random.default_rng(0)
Z = rng.normal(size=(300, 2)) @ np.array([[3.0, 0.0], [1.0, 0.5]])   # nuage allongé et incliné
Zc = Z - Z.mean(axis=0)
U, S, Vt = np.linalg.svd(Zc, full_matrices=False)
print("SVD     :", np.round(S**2 / np.sum(S**2), 3), np.round(Vt[0], 3))
pca = PCA().fit(Z)
print("sklearn :", np.round(pca.explained_variance_ratio_, 3), np.round(pca.components_[0], 3))
print("valeurs propres :", np.round(S**2 / (len(Z) - 1), 3), np.round(pca.explained_variance_, 3))
# SVD     : [0.979 0.021] [-0.999 -0.052]
# sklearn : [0.979 0.021] [0.999 0.052]
# valeurs propres : [10.182  0.218] [10.182  0.218]
```

::: info Le signe d'un axe est arbitraire
Les deux calculs donnent le même premier axe… au **signe** près : si \(\mathbf{u}\) est vecteur propre, \(-\mathbf{u}\) aussi. Ne jamais interpréter le signe d'une composante isolément (« PC1 négative = client à risque ») sans regarder les poids des variables d'origine (`pca.components_`), et ne pas s'étonner qu'une autre version de bibliothèque inverse un axe.
:::

### Combien de composantes garder ?

```python
import numpy as np
from sklearn.datasets import load_digits
from sklearn.decomposition import PCA

X, _ = load_digits(return_X_y=True)                    # 1797 images 8×8 = 64 variables
cumul = np.cumsum(PCA().fit(X).explained_variance_ratio_)
print("pour 90 % :", np.searchsorted(cumul, 0.90) + 1, "composantes")   # 21
print("pour 95 % :", np.searchsorted(cumul, 0.95) + 1, "composantes")   # 29
pca95 = PCA(n_components=0.95).fit(X)                  # un flottant = part de variance visée
X_rec = pca95.inverse_transform(pca95.transform(X))    # compression puis décompression
erreur = np.linalg.norm(X - X_rec) / np.linalg.norm(X - X.mean(axis=0))
print(pca95.n_components_, round(float(erreur), 3))    # 29 0.213
```

29 composantes sur 64 conservent 95 % de la variance : une compression de plus de moitié. L'erreur de reconstruction relative (0,21) vaut \(\sqrt{1 - \text{variance conservée}}\) : on « perd » exactement la variance des composantes jetées. Comme toute étape qui apprend des données, la PCA d'un pipeline supervisé doit être ajustée **dans** chaque pli de validation.

::: tip t-SNE et UMAP : pour regarder, pas pour mesurer
Ces méthodes non linéaires produisent de belles cartes 2D de données complexes (embeddings, images). Mais elles préservent surtout les **voisinages** : la **taille** des amas et les **distances** entre amas sur la carte n'ont pas de signification fiable, et le résultat dépend fortement des hyperparamètres (`perplexity`, `n_neighbors`). À utiliser pour explorer et générer des hypothèses, pas comme preuve ni comme prétraitement d'un modèle (`TSNE` de scikit-learn n'a d'ailleurs pas de méthode `transform` pour de nouvelles données).
:::

::: quiz Quiz 4.4 — Inertie
Tu calcules l'inertie de K-means pour \(k = 1\) à \(10\). Elle diminue à chaque fois. Que conclure ?

- [ ] Le meilleur choix est \(k = 10\)
- [x] C'est normal : l'inertie diminue toujours avec \(k\) ; on cherche un coude ou on utilise d'autres critères
- [ ] Les données n'ont aucune structure
- [ ] Il faut augmenter `n_init` pour que l'inertie remonte
  > Plus de centroïdes rapprochent toujours chaque point d'un centre (à l'extrême, \(k = n\) donne une inertie nulle). Minimiser l'inertie seule pousse donc vers trop de groupes ; on cherche le point où le gain devient marginal.
:::

::: quiz Quiz 4.5 — Choisir l'algorithme
Des positions GPS de livraisons forment des zones de forme irrégulière le long des routes, avec quelques points isolés erronés. Quel algorithme essayer en premier ?

- [ ] K-means avec \(k\) élevé
- [x] DBSCAN (ou HDBSCAN)
- [ ] PCA à 2 composantes
- [ ] Une régression logistique
  > Les zones sont de forme quelconque (non convexes) et il y a des points aberrants : un algorithme fondé sur la densité les gère naturellement, en étiquetant les points isolés comme bruit. Pour des coordonnées GPS, on utilise une distance adaptée (haversine).
:::

::: exo Exercice — Une itération de K-means à la main
Points sur une droite : \(1, 2, 3, 8, 9, 15\). \(k = 2\), centroïdes initiaux \(\mu_1 = 1\), \(\mu_2 = 9\). Effectue les itérations jusqu'à convergence et donne l'inertie finale. Que se passerait-il avec \(\mu_1 = 1\), \(\mu_2 = 2\) ?
?? Voir la solution
**Itération 1.** Affectation : \(1, 2, 3 \to \mu_1\) ; \(8, 9, 15 \to \mu_2\) (8 est à 7 de 1 et à 1 de 9). Mise à jour : \(\mu_1 = 2\), \(\mu_2 = (8 + 9 + 15)/3 \approx 10{,}67\).

**Itération 2.** Affectation : 3 est à 1 de 2 et à 7,67 de 10,67 → inchangé ; 8 est à 6 de 2 et 2,67 de 10,67 → inchangé. Les groupes ne bougent plus : convergence.

Inertie : \((1-2)^2 + 0 + (3-2)^2 + (8-10{,}67)^2 + (9-10{,}67)^2 + (15-10{,}67)^2 = 1 + 1 + 7{,}11 + 2{,}78 + 18{,}78 \approx 30{,}67\).

Avec \(\mu_1 = 1\), \(\mu_2 = 2\) : affectation \(\{1\}\) et \(\{2, 3, 8, 9, 15\}\), puis \(\mu_2 = 7{,}4\) ; ensuite \(\{1, 2, 3\}\) (3 est à 2 de 1 et à 4,4 de 7,4) et \(\{8, 9, 15\}\) : on retombe sur la même solution. Mais sur des données plus complexes, une mauvaise initialisation mène à un minimum local différent — d'où k-means++ et `n_init`.
:::

::: exo Exercice — PCA à la main en 2D
La matrice de covariance de deux variables standardisées est \(\Sigma = \begin{pmatrix} 1 & 0{,}8 \\ 0{,}8 & 1 \end{pmatrix}\). Trouve les valeurs propres, les axes principaux et la part de variance expliquée par la première composante.
?? Voir la solution
\(\det(\Sigma - \lambda I) = (1-\lambda)^2 - 0{,}64 = 0\), donc \(1 - \lambda = \pm 0{,}8\) : \(\lambda_1 = 1{,}8\) et \(\lambda_2 = 0{,}2\).

- Pour \(\lambda_1 = 1{,}8\) : \(-0{,}8u_1 + 0{,}8u_2 = 0\), donc \(\mathbf{u}_1 = \frac{1}{\sqrt{2}}(1, 1)\) : la direction « les deux variables augmentent ensemble ».
- Pour \(\lambda_2 = 0{,}2\) : \(\mathbf{u}_2 = \frac{1}{\sqrt{2}}(1, -1)\) : leur différence.

Part expliquée : \(1{,}8 / (1{,}8 + 0{,}2) = 90\,\%\). Avec deux variables standardisées, la trace vaut toujours 2 et \(\lambda_{1,2} = 1 \pm r\) : plus la corrélation \(r\) est forte, plus une seule composante suffit. Vérification : `np.linalg.eigh(np.array([[1, .8], [.8, 1]]))` renvoie `[0.2, 1.8]`.
:::

::: culture Réduire les dimensions
La PCA s'appuie sur l'algèbre linéaire et la décomposition en valeurs propres, avec une formulation moderne liée à la décomposition en valeurs singulières. **Karl Pearson** a développé une forme de l'analyse en 1901 ; **Harold Hotelling** l'a systématisée en 1933.

- [Guide scikit-learn : clustering](https://scikit-learn.org/stable/modules/clustering.html)
- [Guide scikit-learn : décomposition et PCA](https://scikit-learn.org/stable/modules/decomposition.html#pca)
:::

---

## 🔗 Voir aussi

- **Matière** : [[Cours/machine-learning/Index Machine Learning|Index Machine Learning]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/machine-learning/md/2-arbres-ensembles|Arbres de décision et méthodes d'ensemble]]
- **Suivant** : [[Cours/machine-learning/md/4-evaluation|Évaluer et choisir un modèle]]
- **Antisèche** : [[Cours/machine-learning/md/aide|Antisèche Machine Learning]]
- **Algèbre linéaire & matrices** : [[Cours/mathematiques/md/module-2-algebre-lineaire|Module 2 — Algèbre linéaire]] · [[Cours/mathematiques/fiches/fiche-2-algebre-lineaire|📝 Fiche de révision — Module 2 : Algèbre linéaire]] · [[Cours/python/md/module-1-numpy|Module 1 — NumPy : le calcul vectoriel]] · [[Cours/deep-learning/md/0-neurone|Du neurone au perceptron multicouche]] · [[Cours/deep-learning/md/3-pytorch|PyTorch en pratique]]
