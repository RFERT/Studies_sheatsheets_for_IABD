/* =========================================================
   cours.js — MANIFESTE DES COURS (source unique)
   =========================================================
   👉 Pour AJOUTER UN COURS sans coder :
      1. Crée un dossier Cours/<matiere>/md/
      2. Écris tes modules en Markdown (voir Cours/_modeles/_MODELE-de-cours.md)
      3. Ajoute une entrée "subject" ci-dessous avec la liste des modules.
   Le portail, la navbar et la recherche se remplissent automatiquement.

   Champs d'une matière :
     code    : identifiant court UNIQUE (sert dans l'URL ?c=CODE)
     name    : nom affiché
     emoji   : icône
     color   : couleur d'accent (hex)
     desc    : description (carte du portail)
     tags    : mots-clés (facultatif)
     page    : (facultatif) chemin d'une page codée sur-mesure. Si présent,
               le portail/menu/recherche pointent vers CETTE page et le cours
               n'est PAS construit depuis le Markdown.
     aide    : (facultatif) chemin d'UN fichier Markdown d'aide-mémoire (antisèche).
               S'il est présent, une antisèche dense/imprimable est générée
               automatiquement à aide.html?c=CODE (lien ajouté au portail, au menu
               « Antisèches » et à la recherche). Rien d'autre à coder.
     modules : liste ordonnée { id, title, desc?, badge?, file }
       - id    : identifiant du module dans l'URL (?m=id), unique dans la matière
       - file  : chemin du .md (relatif à la racine du site)
       - badge : étiquette (ex. "Module 1"), sinon numérotation auto

   ⚙️ PRIORITÉ AU COURS CODÉ (automatique) : si une matière codée sur-mesure
   existe déjà (même `code` ou même dossier matieres/<x>/ qu'une matière
   déclarée dans assets/portal.js), le cours n'est PAS reconstruit depuis le
   Markdown — la version codée est utilisée partout. Pas besoin d'y penser.
   ========================================================= */
window.COURS = {
  subjects: [
    {
      code: "ML",
      name: "Machine Learning",
      emoji: "🧠",
      color: "#168b78",
      desc: "Comprendre les modèles supervisés et non supervisés, choisir une méthode et évaluer sa capacité à généraliser.",
      tags: [
        "IA",
        "classification",
        "régression",
        "clustering",
        "scikit-learn",
      ],
      aide: "Cours/machine-learning/md/aide.md",
      modules: [
        {
          id: "fondations",
          title: "Fondations du Machine Learning",
          desc: "Données, apprentissage, généralisation et pièges méthodologiques.",
          badge: "Module 1",
          file: "Cours/machine-learning/md/0-fondations.md",
        },
        {
          id: "modeles-lineaires",
          title: "Modèles linéaires",
          desc: "Régression linéaire et logistique, fonction de perte et régularisation.",
          badge: "Module 2",
          file: "Cours/machine-learning/md/1-modeles-lineaires.md",
        },
        {
          id: "arbres-ensembles",
          title: "Arbres et méthodes d'ensemble",
          desc: "Arbres de décision, bagging, forêts aléatoires et boosting.",
          badge: "Module 3",
          file: "Cours/machine-learning/md/2-arbres-ensembles.md",
        },
        {
          id: "non-supervise",
          title: "Apprentissage non supervisé",
          desc: "Clustering avec K-means et réduction de dimension avec PCA.",
          badge: "Module 4",
          file: "Cours/machine-learning/md/3-non-supervise.md",
        },
        {
          id: "evaluation",
          title: "Évaluer et choisir un modèle",
          desc: "Métriques, validation, seuils de décision et sélection sans fuite de données.",
          badge: "Module 5",
          file: "Cours/machine-learning/md/4-evaluation.md",
        },
      ],
    },
    {
      code: "DL",
      name: "Deep Learning",
      emoji: "🧠",
      color: "#b98cff",
      desc: "Des neurones aux Transformers : MLP, rétropropagation, optimiseurs, régularisation, PyTorch, CNN, RNN/LSTM, attention et LLM — avec visualisations interactives.",
      tags: ["PyTorch", "CNN", "LSTM", "Transformers", "rétropropagation"],
      aide: "Cours/deep-learning/md/aide.md",
      modules: [
        { id: "neurone", title: "Du neurone au perceptron multicouche", badge: "Module 1", desc: "Neurone formel, XOR, activations, MLP, passe avant et approximation universelle.", file: "Cours/deep-learning/md/0-neurone.md" },
        { id: "entrainement", title: "Entraîner un réseau — pertes, rétropropagation et optimiseurs", badge: "Module 2", desc: "Entropie croisée, chain rule à la main, SGD, momentum, Adam, initialisation, courbes.", file: "Cours/deep-learning/md/1-entrainement.md" },
        { id: "regularisation", title: "Généraliser — régularisation et normalisation", badge: "Module 3", desc: "Weight decay, dropout, early stopping, augmentation, BatchNorm et LayerNorm.", file: "Cours/deep-learning/md/2-regularisation.md" },
        { id: "pytorch", title: "PyTorch en pratique", badge: "Module 4", desc: "Tenseurs, autograd, nn.Module, DataLoader, boucle complète, GPU, sauvegarde.", file: "Cours/deep-learning/md/3-pytorch.md" },
        { id: "cnn", title: "Réseaux convolutifs (CNN)", badge: "Module 5", desc: "Convolution, padding, stride, pooling, ResNet et transfer learning.", file: "Cours/deep-learning/md/4-cnn.md" },
        { id: "sequences", title: "Séquences — RNN, LSTM, GRU et embeddings", badge: "Module 6", desc: "Tokens, embeddings, récurrence, BPTT, portes du LSTM, séries temporelles.", file: "Cours/deep-learning/md/5-sequences.md" },
        { id: "transformers", title: "Attention et Transformers", badge: "Module 7", desc: "Self-attention, multi-head, bloc Transformer, BERT, GPT et LLM.", file: "Cours/deep-learning/md/6-transformers.md" },
      ],
    },
    {
      code: "BIGD",
      name: "Big Data & Distribué",
      emoji: "🗄️",
      color: "#ffb454",
      desc: "Calcul distribué de A à Z : ordres de grandeur, CAP, HDFS et MapReduce, Spark/PySpark, data lake et formats (Parquet, Delta, Iceberg), NoSQL, Kafka et streaming.",
      tags: ["Spark", "Hadoop", "Kafka", "Parquet", "NoSQL"],
      aide: "Cours/big-data/md/aide.md",
      modules: [
        { id: "fondations", title: "Fondations du Big Data et du calcul distribué", badge: "Module 1", desc: "3V, ordres de grandeur, scale out, partitionnement, réplication, localité, CAP, batch vs streaming.", file: "Cours/big-data/md/0-fondations.md" },
        { id: "hadoop", title: "Hadoop — HDFS, MapReduce et YARN", badge: "Module 2", desc: "Blocs répliqués, map/shuffle/reduce, combiner, YARN, Hive et limites.", file: "Cours/big-data/md/1-hadoop-mapreduce.md" },
        { id: "spark", title: "Apache Spark et PySpark", badge: "Module 3", desc: "Driver, partitions, paresse, shuffles, DataFrame, Spark SQL, cache, broadcast, skew.", file: "Cours/big-data/md/2-spark.md" },
        { id: "stockage", title: "Stocker à grande échelle — data lake, formats et NoSQL", badge: "Module 4", desc: "Warehouse, lake, lakehouse, Parquet, partitionnement, Delta/Iceberg, familles NoSQL.", file: "Cours/big-data/md/3-stockage.md" },
        { id: "streaming", title: "Streaming — Kafka et traitement de flux", badge: "Module 5", desc: "Topics, partitions, groupes, garanties, temps d'événement, fenêtres, watermarks, Bloom et HLL.", file: "Cours/big-data/md/4-streaming.md" },
      ],
    },
    {
      code: "GIT",
      name: "Git & GitHub",
      emoji: "🔧",
      color: "#f05133",
      desc: "Versionner son code comme un pro : commits, branches, fusion, rebase et réécriture d'historique, workflows d'équipe, pull requests, revue de code et conflits.",
      tags: ["commit", "branch", "merge", "rebase", "pull request", "GitHub"],
      aide: "Cours/git/md/aide.md",
      modules: [
        {
          id: "bases",
          title: "Les bases de Git",
          desc: "Dépôt, commit, historique : le cycle de vie d'un fichier versionné.",
          badge: "Module 1",
          file: "Cours/git/md/0-bases.md",
        },
        {
          id: "branches",
          title: "Branches & fusion",
          desc: "Travailler en parallèle sans se marcher dessus : branch, merge, conflits.",
          badge: "Module 2",
          file: "Cours/git/md/1-branches.md",
        },
        {
          id: "rebase",
          title: "Réécrire l'historique — rebase, amend, reset, revert",
          desc: "Rebase et rebase interactif, reset vs revert, reflog, cherry-pick, stash et bisect.",
          badge: "Module 3",
          file: "Cours/git/md/2-rebase.md",
        },
        {
          id: "workflows",
          title: "Travailler en équipe — workflows, conventions et versions",
          desc: "GitHub Flow, Git Flow, trunk-based, Conventional Commits, SemVer, secrets et pre-commit.",
          badge: "Module 4",
          file: "Cours/git/md/3-workflows.md",
        },
        {
          id: "pull-requests",
          title: "Pull requests, revue de code et conflits",
          desc: "Cycle d'une PR, revue, CI GitHub Actions, stratégies de fusion, conflits et forks.",
          badge: "Module 5",
          file: "Cours/git/md/4-pull-requests.md",
        },
      ],
    },
    {
      code: "LANGC",
      name: "Langage C",
      emoji: "🅲",
      color: "#3d6fd1",
      desc: "Le C de A à Z, en commençant par un guide pas à pas pour coder, compiler et déboguer en C dans VS Code. Puis types, opérateurs, entrées/sorties, et bientôt pointeurs, mémoire, fichiers et projets.",
      tags: ["C", "VS Code", "gcc", "printf", "scanf", "mémoire"],
      aide: "Cours/langage-c/md/aide.md",
      modules: [
        {
          id: "vscode",
          title: "Coder en C sur VS Code (guide des manips)",
          desc: "Installer GCC avec MSYS2, configurer tasks.json / launch.json, compiler, exécuter et déboguer.",
          badge: "Module 0",
          file: "Cours/langage-c/md/0-vscode.md",
        },
        {
          id: "premiers-programmes",
          title: "Premiers programmes, types et opérateurs",
          desc: "Les 4 étapes de compilation, types et tailles, division entière, conversions, dépassements.",
          badge: "Module 1",
          file: "Cours/langage-c/md/1-premiers-programmes.md",
        },
        {
          id: "entrees-sorties",
          title: "Entrées/sorties console : printf, scanf, fgets",
          desc: "Formats d'affichage, pièges de scanf et du tampon, lecture robuste avec fgets et strtol, EOF, stderr.",
          badge: "Module 2",
          file: "Cours/langage-c/md/2-entrees-sorties.md",
        },
      ],
    },
    {
      code: "RUST",
      name: "Rust",
      emoji: "🦀",
      color: "#f74c00",
      featured: true,
      desc: "Du débutant total à l'intermédiaire : Cargo, ownership, borrowing, lifetimes, traits, closures, concurrence. 16 modules, checkpoints & examen final.",
      tags: ["Ownership", "Borrowing", "Lifetimes", "Traits"],
      extra: [
        { label: "🔥 Révision express", href: "matieres/rust/revision-express.html" },
        { label: "🧩 Aide-mémoire interactif", href: "matieres/rust/cheatsheet-rust.html" }
      ],
      aide: "Cours/rust/md/aide.md",
      modules: [
        { id: "m01-installation-cargo-et-la-chaine-d-outils", title: "Module 1 — Installation, Cargo & la chaîne d’outils", badge: "Module 1", desc: "Mettre en place un environnement Rust professionnel et comprendre le rôle de chaque outil.", file: "Cours/rust/md/00-m01-installation-cargo-et-la-chaine-d-outils.md" },
        { id: "m02-variables-mutabilite-shadowing-et-types", title: "Module 2 — Variables, mutabilité, shadowing & types primitifs", badge: "Module 2", desc: "Immutabilité par défaut, inférence de types, et les types scalaires de base.", file: "Cours/rust/md/01-m02-variables-mutabilite-shadowing-et-types.md" },
        { id: "m03-types-composes-tuples-tableaux-et-slices", title: "Module 3 — Types composés : tuples, tableaux & slices", badge: "Module 3", desc: "Regrouper des valeurs. Introduction douce à une idée centrale : les slices.", file: "Cours/rust/md/02-m03-types-composes-tuples-tableaux-et-slices.md" },
        { id: "m04-fonctions-expressions-vs-statements-et-c", title: "Module 4 — Fonctions, expressions vs statements & contrôle de flux", badge: "Module 4", desc: "Une distinction fondamentale : en Rust, presque tout est une expression qui produit une valeur.", file: "Cours/rust/md/03-m04-fonctions-expressions-vs-statements-et-c.md" },
        { id: "m05-ownership-la-possession", title: "Module 5 — Ownership (la possession) ★", badge: "Module 5", desc: "Le concept le plus différenciant de Rust. Prends ton temps ici.", file: "Cours/rust/md/04-m05-ownership-la-possession.md" },
        { id: "cp-niveau-debutant", title: "Checkpoint — Niveau Débutant", badge: "✔ Checkpoint", desc: "Examen de synthèse sur les modules 1 à 5. Objectif : ≥ 70% pour avancer sereinement.", file: "Cours/rust/md/05-cp-niveau-debutant.md" },
        { id: "m06-borrowing-references-et-le-borrow-checke", title: "Module 6 — Borrowing, références & le borrow checker ★", badge: "Module 6", desc: "Utiliser une valeur sans la posséder. Les règles qui font la réputation de Rust.", file: "Cours/rust/md/06-m06-borrowing-references-et-le-borrow-checke.md" },
        { id: "m07-structs-impl-et-methodes", title: "Module 7 — Structs, impl & méthodes", badge: "Module 7", desc: "Créer ses propres types de données et leur attacher des comportements.", file: "Cours/rust/md/07-m07-structs-impl-et-methodes.md" },
        { id: "m08-enums-pattern-matching-if-let-et-while-l", title: "Module 8 — Enums, pattern matching, if let & while let", badge: "Module 8", desc: "Modéliser « l’un parmi plusieurs cas » et déstructurer avec puissance.", file: "Cours/rust/md/08-m08-enums-pattern-matching-if-let-et-while-l.md" },
        { id: "cp-niveau-debutant-avance", title: "Checkpoint — Niveau Débutant avancé", badge: "✔ Checkpoint", desc: "Synthèse des modules 6 à 8 : borrowing, structs/impl, enums & pattern matching.", file: "Cours/rust/md/09-cp-niveau-debutant-avance.md" },
        { id: "m09-collections-vec-string-et-hashmap", title: "Module 9 — Collections : Vec, String & HashMap", badge: "Module 9", desc: "Les structures dynamiques du quotidien, stockées sur le tas.", file: "Cours/rust/md/10-m09-collections-vec-string-et-hashmap.md" },
        { id: "m10-gestion-des-erreurs-option-result-et-pro", title: "Module 10 — Gestion des erreurs : Option, Result & propagation ★", badge: "Module 10", desc: "Rust n’a pas d’exceptions. Les erreurs sont des valeurs typées que l’on manipule explicitement.", file: "Cours/rust/md/11-m10-gestion-des-erreurs-option-result-et-pro.md" },
        { id: "cp-niveau-intermediaire", title: "Checkpoint — Niveau Intermédiaire", badge: "✔ Checkpoint", desc: "Synthèse des modules 9 et 10 : collections et gestion des erreurs.", file: "Cours/rust/md/12-cp-niveau-intermediaire.md" },
        { id: "m11-generiques-traits-et-trait-bounds", title: "Module 11 — Génériques, traits & trait bounds ★", badge: "Module 11", desc: "Le polymorphisme de Rust : du code réutilisable et des comportements partagés, vérifiés statiquement.", file: "Cours/rust/md/13-m11-generiques-traits-et-trait-bounds.md" },
        { id: "m12-lifetimes-durees-de-vie", title: "Module 12 — Lifetimes (durées de vie) ★", badge: "Module 12", desc: "Comment Rust garantit qu’une référence ne survit jamais à la donnée qu’elle désigne.", file: "Cours/rust/md/14-m12-lifetimes-durees-de-vie.md" },
        { id: "m13-closures-et-iterators", title: "Module 13 — Closures & iterators ★", badge: "Module 13", desc: "Le style fonctionnel de Rust : concis, expressif et sans surcoût.", file: "Cours/rust/md/15-m13-closures-et-iterators.md" },
        { id: "m14-smart-pointers-box-rc-refcell", title: "Module 14 — Smart pointers : Box, Rc, RefCell", badge: "Module 14", desc: "Des pointeurs « intelligents » pour l’allocation sur le tas, le partage et la mutabilité contrôlée.", file: "Cours/rust/md/16-m14-smart-pointers-box-rc-refcell.md" },
        { id: "m15-concurrence-threads-et-channels", title: "Module 15 — Concurrence : threads & channels", badge: "Module 15", desc: "La « concurrence sans peur » : le borrow checker élimine les data races à la compilation.", file: "Cours/rust/md/17-m15-concurrence-threads-et-channels.md" },
        { id: "m16-modules-crates-packages-et-organisation", title: "Module 16 — Modules, crates, packages & organisation", badge: "Module 16", desc: "Structurer un vrai projet Rust et adopter les conventions idiomatiques.", file: "Cours/rust/md/18-m16-modules-crates-packages-et-organisation.md" },
        { id: "cp-niveau-intermediaire-confirme", title: "Checkpoint — Niveau Intermédiaire confirmé", badge: "✔ Checkpoint", desc: "Synthèse des modules 11 à 16 : traits, lifetimes, iterators, smart pointers, concurrence, organisation.", file: "Cours/rust/md/19-cp-niveau-intermediaire-confirme.md" },
        { id: "examen-final", title: "Examen final — Tout le langage", badge: "★ Examen final", desc: "23 questions couvrant l’ensemble du parcours, dont 8 d’approfondissement. À la fin : évaluation détaillée et feuille de route.", file: "Cours/rust/md/20-examen-final.md" }
      ]
    },
    {
      code: "RUSTFP",
      name: "Programmation fonctionnelle (Rust)",
      emoji: "λ",
      color: "#8e5cd9",
      desc: "Penser fonctionnel avec Rust : closures, itérateurs paresseux, types algébriques, Option/Result, récursion, monoïdes, rayon, parseurs nom, tests par propriétés, asynchrone, compagnon Python, défis façon Advent of Code, puis foncteurs et monades, λ-calcul et Curry-Howard. Comparaisons Haskell/OCaml, 4 schémas interactifs, code vérifié.",
      tags: ["Closures", "Itérateurs", "Option/Result", "rayon"],
      aide: "Cours/prog-fonctionnelle/md/aide.md",
      modules: [
        { id: "penser-fonctionnel", title: "Penser fonctionnel (et pourquoi Rust s'y prête)", badge: "Module 0", desc: "Pureté, effets de bord, immutabilité, tout est expression, Rust face à Haskell et OCaml.", file: "Cours/prog-fonctionnelle/md/0-penser-fonctionnel.md" },
        { id: "fonctions-closures", title: "Fonctions de première classe et closures", badge: "Module 1", desc: "Ordre supérieur, capture, Fn / FnMut / FnOnce, impl Fn vs Box<dyn Fn>, composition, curryfication.", file: "Cours/prog-fonctionnelle/md/1-fonctions-closures.md" },
        { id: "iterateurs", title: "Itérateurs : la paresse au service des pipelines", badge: "Module 2", desc: "Le trait Iterator, paresse pas à pas, catalogue, fold / reduce / scan, collect, itérateurs maison.", file: "Cours/prog-fonctionnelle/md/2-iterateurs.md" },
        { id: "types-algebriques", title: "Types algébriques, Option, Result et combinateurs", badge: "Module 3", desc: "Types somme et produit, états illégaux impossibles, pattern matching, programmation à deux rails, erreurs typées.", file: "Cours/prog-fonctionnelle/md/3-types-algebriques.md" },
        { id: "recursion-immutabilite", title: "Récursion et structures de données immuables", badge: "Module 4", desc: "Récursion et pile, Box et types récursifs, arbre d'expressions, repli d'arbre, partage avec Rc, Cow.", file: "Cours/prog-fonctionnelle/md/4-recursion-immutabilite.md" },
        { id: "traits-abstractions", title: "Traits et abstractions fonctionnelles", badge: "Module 5", desc: "Type classes, monoïdes et agrégations parallèles, traits d'extension, FromIterator, newtype et typestate.", file: "Cours/prog-fonctionnelle/md/5-traits-abstractions.md" },
        { id: "fp-data", title: "La programmation fonctionnelle au service de la data", badge: "Module 6", desc: "rayon sans courses aux données, pipeline ETL, Polars et Spark comme moteurs fonctionnels, projet logs.", file: "Cours/prog-fonctionnelle/md/6-fp-data.md" },
        { id: "parseurs-nom", title: "Parseurs par combinateurs (avec nom)", badge: "Module 7", desc: "Un parseur est une fonction : combinateurs maison, puis nom 8 pour les dates, les logs et les expressions arithmétiques.", file: "Cours/prog-fonctionnelle/md/7-parseurs-nom.md" },
        { id: "tests-proprietes", title: "Tester par propriétés (proptest)", badge: "Module 8", desc: "Allers-retours, invariants, oracles, lois d'un monoïde ; générateurs, shrinking et le cas des f64.", file: "Cours/prog-fonctionnelle/md/8-tests-proprietes.md" },
        { id: "async-fonctionnel", title: "L'asynchrone vu sous l'angle fonctionnel", badge: "Module 9", desc: "Futures paresseuses, join_all et try_join_all, streams comme itérateurs asynchrones, concurrence bornée, closures async.", file: "Cours/prog-fonctionnelle/md/9-async-fonctionnel.md" },
        { id: "pf-python", title: "Compagnon : la programmation fonctionnelle en Python", badge: "Module 10", desc: "Générateurs, itertools, functools, immutabilité, match, pièges propres à Python, chaînage Pandas.", file: "Cours/prog-fonctionnelle/md/10-pf-python.md" },
        { id: "defis", title: "Défis : katas et problèmes façon Advent of Code", badge: "Module 11", desc: "10 katas courts et 4 problèmes en deux parties, avec données, réponses et solutions commentées.", file: "Cours/prog-fonctionnelle/md/11-defis.md" },
        { id: "foncteurs-monades", title: "Foncteurs, applicatifs et monades : le motif commun", badge: "Module 12", desc: "map et ses lois, GAT, validation applicative qui cumule les erreurs, and_then et les trois lois, ? comme notation do, monade à état.", file: "Cours/prog-fonctionnelle/md/12-foncteurs-monades.md" },
        { id: "lambda-calcul", title: "Aux fondements : λ-calcul, typage et Curry-Howard", badge: "Module 13", desc: "Interpréteur de λ-calcul en Rust, entiers de Church, ordre normal ou applicatif, vérificateur de types, programmes = preuves.", file: "Cours/prog-fonctionnelle/md/13-lambda-calcul.md" },
        { id: "examen", title: "Examen final", badge: "★ Examen final", desc: "26 questions et 3 exercices de synthèse, avec diagnostic des notions à revoir.", file: "Cours/prog-fonctionnelle/md/14-examen.md" }
      ]
    },
    {
      code: "ALGO",
      name: "Algorithmique",
      emoji: "🧮",
      color: "#10b981",
      desc: "Le grand cours d'algorithmique de 3e année : complexité et preuves, structures, tris, arbres équilibrés, graphes (des bases aux flots), glouton, DP, backtracking, structures avancées, algorithmes probabilistes et de flux, puis les algorithmes de la data : PageRank et communautés, recherche vectorielle (HNSW, IVF, PQ), gros volumes (tri externe, MapReduce), optimisation et heuristiques. Code Python vérifié par exécution.",
      tags: ["complexité", "graphes", "programmation dynamique", "recherche vectorielle", "MapReduce", "heuristiques"],
      aide: "Cours/algo/md/aide.md",
      modules: [
        { id: "complexite", title: "Complexité, structures de données, tris et recherche", badge: "Module 1", desc: "Notation O, coût des structures Python, invariants et preuves, tris (fusion, rapide, comptage, base), dichotomie, coût amorti, techniques d'entretien.", file: "Cours/algo/md/0-complexite-structures-tris.md" },
        { id: "graphes-dp", title: "Arbres, tas, graphes, récursivité et programmation dynamique", badge: "Module 2", desc: "Récursivité, ABR et AVL, parcours, tas et top-k, BFS/DFS/Dijkstra, tri topologique, mémoïsation, tabulation, plus longue sous-suite croissante.", file: "Cours/algo/md/1-arbres-graphes-dp.md" },
        { id: "graphes", title: "Graphes avancés — poids négatifs, arbres couvrants, CFC et flots", badge: "Module 3", desc: "Bellman-Ford et arbitrage, Floyd-Warshall, A*, Kruskal/Prim, Kosaraju, Edmonds-Karp, flot max = coupe min, couplage biparti.", file: "Cours/algo/md/2-graphes-avances.md" },
        { id: "paradigmes", title: "Paradigmes — glouton, DP avancée, backtracking, branch and bound", badge: "Module 4", desc: "Preuve par échange, Huffman, LCS, distance d'édition, sac à dos, TSP de Held-Karp, n reines, séparation-évaluation.", file: "Cours/algo/md/3-paradigmes.md" },
        { id: "structures", title: "Structures avancées — union-find, Fenwick, segments, trie, LRU, Bloom", badge: "Module 5", desc: "Requêtes d'intervalles en O(log n), autocomplétion, cache O(1), filtre de Bloom dimensionné, B-arbres.", file: "Cours/algo/md/4-structures-avancees.md" },
        { id: "probabiliste", title: "Algorithmes probabilistes, flux et recherche de motifs", badge: "Module 6", desc: "Quickselect, reservoir sampling, Count-Min, HyperLogLog, MinHash, hachage cohérent, KMP et Rabin-Karp.", file: "Cours/algo/md/5-probabiliste-flux-texte.md" },
        { id: "graphes-data", title: "Graphes pour la data — PageRank, centralités, communautés", badge: "Module 7", desc: "PageRank et vecteur propre, PageRank personnalisé, intermédiarité de Brandes, modularité, propagation de labels, triangles, Pregel et GNN.", file: "Cours/algo/md/6-graphes-data.md" },
        { id: "voisins", title: "Plus proches voisins et recherche vectorielle", badge: "Module 8", desc: "Force brute vectorisée, fléau de la dimension, k-d tree, LSH, graphes NSW/HNSW, IVF, quantification par produit, rappel@k.", file: "Cours/algo/md/7-voisins-vectoriel.md" },
        { id: "gros-volumes", title: "Algorithmique des gros volumes — tri externe, jointures, MapReduce", badge: "Module 9", desc: "Hiérarchie mémoire, modèle à mémoire externe, stockage en colonnes, tri externe, jointures par hachage et tri-fusion, broadcast, combiners, salage, top-k distribué.", file: "Cours/algo/md/8-gros-volumes.md" },
        { id: "optimisation", title: "Optimisation et heuristiques", badge: "Module 10", desc: "Approximations prouvées, TSP, 2-opt, recuit simulé, algorithmes génétiques, programmation linéaire en nombres entiers avec SciPy.", file: "Cours/algo/md/9-optimisation-heuristiques.md" },
        { id: "examen", title: "Examen final", badge: "★ Examen final", desc: "24 questions et 3 exercices de synthèse, avec diagnostic des notions à revoir.", file: "Cours/algo/md/10-examen.md" },
      ],
    },
    // ---------- Catalogue « Compétences info » (codes identiques à matieres/competences.js) ----------
    {
      code: "DOCKER",
      name: "Docker & conteneurs",
      emoji: "🐳",
      color: "#06b6d4",
      desc: "Conteneur vs VM, images et couches, Dockerfile efficace, volumes, réseaux, variables d'environnement, Docker Compose et images de production.",
      tags: ["Docker", "Dockerfile", "Compose", "conteneurs"],
      modules: [
        { id: "conteneurs", title: "Conteneurs, images et Dockerfile", badge: "Module 1", desc: "Namespaces et cgroups, couches, CLI, Dockerfile et cache de build, registres.", file: "Cours/docker/md/0-conteneurs-images.md" },
        { id: "compose", title: "Volumes, réseaux et Docker Compose", badge: "Module 2", desc: "Persistance, DNS interne, configuration, stack Compose, multi-stage et sécurité.", file: "Cours/docker/md/1-compose-production.md" },
      ],
    },
    {
      code: "LINUX",
      name: "Linux & ligne de commande",
      emoji: "🐧",
      color: "#3b82f6",
      desc: "Être à l'aise dans un terminal : arborescence, fichiers, permissions, sudo, pipes et filtres (grep, sed, awk), processus, services, scripts bash et SSH.",
      tags: ["bash", "permissions", "grep/sed/awk", "SSH"],
      modules: [
        { id: "fichiers", title: "Fichiers, arborescence et permissions", badge: "Module 1", desc: "Chemins, manipulation et recherche de fichiers, droits rwx, octal, utilisateurs et sudo.", file: "Cours/linux/md/0-fichiers-permissions.md" },
        { id: "pipes", title: "Pipes, processus, scripts bash et SSH", badge: "Module 2", desc: "Redirections, filtres de texte, processus, systemd, scripts robustes, cron, clés SSH.", file: "Cours/linux/md/1-pipes-processus-ssh.md" },
      ],
    },
    {
      code: "API",
      name: "APIs REST & FastAPI",
      emoji: "🔌",
      color: "#8b5cf6",
      desc: "HTTP, méthodes et codes de statut, conception REST, puis FastAPI : validation Pydantic, documentation automatique, authentification et service d'un modèle de ML testé.",
      tags: ["HTTP", "REST", "FastAPI", "Pydantic", "ML en production"],
      modules: [
        { id: "http-rest", title: "HTTP et conception d'une API REST", badge: "Module 1", desc: "Requêtes et réponses, méthodes, idempotence, codes de statut, ressources, pagination, versions.", file: "Cours/api/md/0-http-rest.md" },
        { id: "fastapi", title: "FastAPI — de la route au modèle de ML en production", badge: "Module 2", desc: "Routes typées, Pydantic, dépendances, clé d'API et JWT, servir un Pipeline, tests.", file: "Cours/api/md/1-fastapi-ml.md" },
      ],
    },
    {
      code: "MLOPS",
      name: "MLOps",
      emoji: "🤖",
      color: "#06b6d4",
      desc: "Industrialiser le ML : cycle de vie, suivi d'expériences et registre MLflow, versionnement DVC, déploiement progressif, dérives (PSI) et réentraînement.",
      tags: ["MLflow", "DVC", "déploiement", "monitoring", "dérive"],
      modules: [
        { id: "cycle-suivi", title: "Cycle de vie, suivi d'expériences et versionnement", badge: "Module 1", desc: "Dette technique du ML, maturité, MLflow (runs, registre, alias), DVC et pipelines.", file: "Cours/mlops/md/0-cycle-suivi-versions.md" },
        { id: "deploiement", title: "Déployer et surveiller un modèle", badge: "Module 2", desc: "Batch, API, streaming ; shadow, canary, A/B ; dérives, PSI, réentraînement.", file: "Cours/mlops/md/1-deploiement-monitoring.md" },
      ],
    },
    {
      code: "RGPD",
      name: "RGPD, éthique & IA responsable",
      emoji: "⚖️",
      color: "#ef4444",
      desc: "Données personnelles, principes et bases légales du RGPD, droits des personnes, anonymisation ; biais, équité, explicabilité et AI Act (calendrier 2026 à jour).",
      tags: ["RGPD", "anonymisation", "équité", "SHAP", "AI Act"],
      modules: [
        { id: "rgpd", title: "RGPD — données personnelles, bases légales, droits et anonymisation", badge: "Module 1", desc: "Principes de l'article 5, bases légales, droits, AIPD, pseudonymisation vs anonymisation, k-anonymat.", file: "Cours/rgpd/md/0-rgpd-donnees-personnelles.md" },
        { id: "ia-responsable", title: "IA responsable — biais, équité, explicabilité et AI Act", badge: "Module 2", desc: "Sources de biais, métriques d'équité, SHAP et permutation, niveaux de risque et calendrier de l'AI Act.", file: "Cours/rgpd/md/1-ia-responsable-ai-act.md" },
      ],
    },
    {
      code: "TEST",
      name: "Tests logiciels & TDD",
      emoji: "🧪",
      color: "#10b981",
      desc: "Pyramide des tests, pytest (assertions, fixtures, paramétrage), tests de code data, mocks et injection de dépendances, couverture et TDD — exemples exécutés et vérifiés.",
      tags: ["pytest", "fixtures", "mocks", "couverture", "TDD"],
      modules: [
        { id: "pytest", title: "Tester avec pytest", badge: "Module 1", desc: "Pourquoi tester, pyramide, assert, approx, fixtures, parametrize, tests de données.", file: "Cours/tests/md/0-pytest.md" },
        { id: "mocks-tdd", title: "Mocks, couverture et TDD", badge: "Module 2", desc: "Doubles de test, injection, monkeypatch, couverture de branches, rouge-vert-refactor, CI.", file: "Cours/tests/md/1-mocks-couverture-tdd.md" },
      ],
    },
    {
      code: "COMBI",
      name: "Combinatoire & complexité",
      emoji: "🧩",
      color: "#8b5cf6",
      desc: "Niveau 3e année : récurrences, séries génératrices, inclusion-exclusion et Burnside ; analyse d'algorithmes (théorème maître, amorti, bornes inférieures) ; P, NP, réductions, NP-complétude et indécidabilité — chaque formule vérifiée par force brute.",
      tags: ["combinatoire", "récurrences", "fonctions génératrices", "complexité", "NP-complétude", "théorème maître"],
      aide: "Cours/combinatoire-complexite/md/aide.md",
      modules: [
        { id: "denombrement", title: "Dénombrement avancé — récurrences, fonctions génératrices et symétries", badge: "Module 1", desc: "Récurrences linéaires, Fibonacci/Binet, séries génératrices (monnaie, partitions d'Euler, Catalan), surjections, dérangements, Burnside, Stirling.", file: "Cours/combinatoire-complexite/md/0-denombrement-avance.md" },
        { id: "analyse", title: "Analyse d'algorithmes — asymptotique, récurrences, amorti, bornes inférieures", badge: "Module 2", desc: "O/Ω/Θ rigoureux, sommes, théorème maître, Karatsuba, analyse amortie (agrégat, potentiel), quicksort moyen, borne Ω(n log n) du tri.", file: "Cours/combinatoire-complexite/md/1-analyse-algorithmes.md" },
        { id: "complexite", title: "Complexité calculatoire — P, NP, réductions et limites du calcul", badge: "Module 3", desc: "P, NP et certificats, réductions polynomiales, Cook-Levin et Karp, pseudo-polynomial, approximation, NP-difficulté en ML, problème de l'arrêt et Rice.", file: "Cours/combinatoire-complexite/md/2-complexite-calculatoire.md" },
      ],
    },
    {
      code: "CICD",
      name: "CI/CD",
      emoji: "🔁",
      color: "#f97316",
      desc: "Intégration, livraison et déploiement continus : GitHub Actions (matrices, cache, artefacts, protection de branche), GitLab CI, stratégies de déploiement, secrets, OIDC et sécurité de la chaîne d'approvisionnement.",
      tags: ["CI/CD", "GitHub Actions", "GitLab CI", "déploiement", "DevOps"],
      modules: [
        { id: "ci-github-actions", title: "Intégration continue et GitHub Actions", badge: "Module 1", desc: "CI vs livraison vs déploiement continus, workflows, jobs, matrices, cache, artefacts, Dependabot, protection de branche.", file: "Cours/cicd/md/0-integration-continue-github-actions.md" },
        { id: "gitlab-deploiement", title: "GitLab CI, déploiement automatisé et sécurité du pipeline", badge: "Module 2", desc: "Stages et rules, image construite une fois, blue-green/canary/shadow, rollback, secrets et OIDC, supply chain.", file: "Cours/cicd/md/1-gitlab-deploiement-securite.md" },
      ],
    },
    {
      code: "K8S",
      name: "Kubernetes",
      emoji: "☸️",
      color: "#326ce5",
      desc: "Orchestrer des conteneurs : architecture et réconciliation, pods, Deployments, Services, ConfigMaps et Secrets, volumes, Ingress/Gateway API, sondes, requests/limits, HPA, Helm, Jobs et GPU.",
      tags: ["Kubernetes", "conteneurs", "orchestration", "Helm", "autoscaling"],
      modules: [
        { id: "architecture", title: "Architecture, pods, déploiements et services", badge: "Module 1", desc: "Control plane, boucle de réconciliation, Deployment et rolling update, Services et labels, débogage kubectl.", file: "Cours/kubernetes/md/0-architecture-pods-deployments.md" },
        { id: "configuration-scaling", title: "Configuration, stockage, ressources, autoscaling et Helm", badge: "Module 2", desc: "ConfigMap/Secret, PVC/StatefulSet, Ingress et Gateway API, sondes, QoS, HPA, RBAC, Helm, CronJob et GPU.", file: "Cours/kubernetes/md/1-configuration-reseau-scaling.md" },
      ],
    },
    {
      code: "CLOUD",
      name: "Cloud computing (AWS, GCP, Azure)",
      emoji: "☁️",
      color: "#38bdf8",
      desc: "IaaS/PaaS/FaaS et responsabilité partagée, régions et zones, VM/conteneurs/serverless, stockage objet et bases managées, VPC, IAM au moindre privilège, chiffrement, coûts, FinOps et souveraineté.",
      tags: ["cloud", "AWS", "GCP", "Azure", "IAM", "FinOps"],
      modules: [
        { id: "modeles-stockage", title: "Modèles de service, calcul, stockage et bases managées", badge: "Module 1", desc: "Définition NIST, responsabilité partagée, régions/AZ, VM vs conteneurs vs fonctions, objet/bloc/fichier, équivalences AWS/GCP/Azure.", file: "Cours/cloud/md/0-modeles-calcul-stockage.md" },
        { id: "reseau-iam-couts", title: "Réseau, identités (IAM), sécurité et maîtrise des coûts", badge: "Module 2", desc: "VPC et sous-réseaux, politiques IAM, rôles vs clés, KMS et audit, egress, spot/réservé, FinOps, SecNumCloud.", file: "Cours/cloud/md/1-reseau-iam-couts.md" },
      ],
    },
    {
      code: "SECAPP",
      name: "Sécurité applicative (OWASP)",
      emoji: "🛡️",
      color: "#ef4444",
      desc: "OWASP Top 10:2025 : injections SQL et de commande, traversée de chemin, XSS, CSRF, SSRF, injection de prompt ; contrôle d'accès (IDOR), hachage des mots de passe, sessions et JWT, secrets, dépendances, pickle et sécurité du ML — démonstrations exécutables.",
      tags: ["sécurité", "OWASP", "injection", "XSS", "authentification", "supply chain"],
      modules: [
        { id: "owasp-injections", title: "OWASP Top 10, injections et sécurité du web", badge: "Module 1", desc: "Top 10:2025, injection SQL démontrée puis corrigée, commandes, chemins, XSS et CSP, CSRF, SSRF, LLM.", file: "Cours/securite-applicative/md/0-owasp-injections-web.md" },
        { id: "acces-auth", title: "Contrôle d'accès, authentification, secrets et dépendances", badge: "Module 2", desc: "IDOR, scrypt/Argon2 et compare_digest, MFA, JWT, secrets, pip-audit et SBOM, pickle, attaques sur les modèles, fail closed.", file: "Cours/securite-applicative/md/1-acces-auth-secrets-dependances.md" },
      ],
    },
    {
      code: "NET",
      name: "Réseaux informatiques",
      emoji: "🌐",
      color: "#14b8a6",
      desc: "Modèles OSI et TCP/IP, MAC et ARP, IPv4/CIDR et sous-réseaux, routage par plus long préfixe, IPv6 ; TCP/UDP et sockets, latence et débit, DNS, DHCP, NAT, HTTPS (HTTP/2, HTTP/3) et diagnostic méthodique.",
      tags: ["réseaux", "TCP/IP", "DNS", "HTTP", "sous-réseaux", "diagnostic"],
      modules: [
        { id: "modeles-adressage", title: "Modèles en couches, adressage IP et sous-réseaux", badge: "Module 1", desc: "Encapsulation, MAC/ARP, calculs CIDR, découpage en sous-réseaux, plages privées, routage, IPv6.", file: "Cours/reseaux/md/0-modeles-adressage.md" },
        { id: "transport-dns-http", title: "TCP/UDP, DNS, NAT, HTTP(S) et diagnostic", badge: "Module 2", desc: "Poignée de main, sockets Python, produit débit-délai, résolution DNS, DHCP, NAT, TLS, outils de diagnostic.", file: "Cours/reseaux/md/1-transport-dns-http-diagnostic.md" },
      ],
    },
    {
      code: "AIRFLOW",
      name: "Orchestration de pipelines (Airflow)",
      emoji: "🌬️",
      color: "#017cee",
      desc: "ETL vs ELT, DAGs et tri topologique, architecture d'Airflow 3, TaskFlow (airflow.sdk), opérateurs, XCom ; planification et date logique, idempotence démontrée, retries, capteurs différables, assets, connexions, tests et qualité des données.",
      tags: ["Airflow", "orchestration", "ETL", "pipelines", "data engineering"],
      modules: [
        { id: "dags-taches", title: "Pipelines de données, DAGs et tâches", badge: "Module 1", desc: "ETL/ELT, orchestrateur vs cron, architecture Airflow 3, @dag/@task, BashOperator, XCom et références.", file: "Cours/airflow/md/0-pipelines-dags-taches.md" },
        { id: "fiabilite-tests", title: "Planification, idempotence, dépendances, tests et supervision", badge: "Module 2", desc: "Date logique (changement Airflow 3), catchup/backfill, idempotence, retries, capteurs, assets, tests, qualité.", file: "Cours/airflow/md/1-planification-fiabilite-tests.md" },
      ],
    },
    {
      code: "CRYPTO",
      name: "Cryptographie appliquée",
      emoji: "🔐",
      color: "#a855f7",
      desc: "Hachage et paradoxe des anniversaires, HMAC, AES-GCM (et pourquoi pas ECB), nonces, aléa et dérivation de clés ; RSA et Diffie-Hellman à la main, X25519/Ed25519, certificats X.509, TLS 1.3, post-quantique (ML-KEM) — code exécuté.",
      tags: ["cryptographie", "hachage", "AES", "RSA", "TLS", "post-quantique"],
      modules: [
        { id: "hachage-symetrique", title: "Hachage, intégrité et chiffrement symétrique", badge: "Module 1", desc: "Propriétés du hachage, collisions mesurées, HMAC et pseudonymisation, ECB démontré, AES-GCM, nonces, HKDF, KMS.", file: "Cours/cryptographie/md/0-hachage-symetrique.md" },
        { id: "asymetrique-tls", title: "Asymétrique, signatures, certificats et TLS", badge: "Module 2", desc: "RSA et DH avec petits nombres, X25519 + HKDF + AES-GCM, Ed25519, certificat X.509, TLS 1.3, Shor et ML-KEM.", file: "Cours/cryptographie/md/1-asymetrique-tls-pki.md" },
      ],
    },
    {
      code: "IAC",
      name: "Infrastructure as Code (Terraform)",
      emoji: "🏗️",
      color: "#7c3aed",
      desc: "Décrire l'infrastructure en code : déclaratif vs impératif, Terraform/OpenTofu (providers, ressources, variables, plan, graphe, for_each), état distant verrouillé, dérive, import/moved, modules, environnements, CI avec OIDC, tests.",
      tags: ["IaC", "Terraform", "OpenTofu", "cloud", "DevOps"],
      modules: [
        { id: "terraform-bases", title: "Infrastructure as Code et bases de Terraform", badge: "Module 1", desc: "Pourquoi l'IaC, HCL, cycle init/plan/apply, lire un plan (-/+), graphe de dépendances, for_each vs count.", file: "Cours/iac/md/0-terraform-bases.md" },
        { id: "etat-modules", title: "État distant, modules, environnements et travail en équipe", badge: "Module 2", desc: "État et secrets, backend S3 verrouillé, dérive, import/moved, modules, environnements, CI, policy as code, terraform test.", file: "Cours/iac/md/1-etat-modules-equipe.md" },
      ],
    },
    {
      code: "OBS",
      name: "Observabilité (logs, métriques, traces)",
      emoji: "🔭",
      color: "#f59e0b",
      desc: "Logs structurés, métriques (compteur, jauge, histogramme), percentiles, cardinalité Prometheus, traces OpenTelemetry, RED/USE ; SLI/SLO et budgets d'erreur, alertes par taux de consommation, incidents, dérive des modèles (PSI, KS).",
      tags: ["observabilité", "monitoring", "Prometheus", "OpenTelemetry", "SLO", "MLOps"],
      modules: [
        { id: "logs-metriques-traces", title: "Logs, métriques et traces", badge: "Module 1", desc: "Logs JSON corrélés, types de métriques, la moyenne ment (p99), explosion de cardinalité, spans et OpenTelemetry.", file: "Cours/observabilite/md/0-logs-metriques-traces.md" },
        { id: "slo-alertes", title: "SLI, SLO, alertes, incidents et surveillance des modèles", badge: "Module 2", desc: "Budget d'erreur, burn rate 14,4, post-mortem sans blâme, dérive des données et des prédictions (PSI, KS).", file: "Cours/observabilite/md/1-slo-alertes-incidents.md" },
      ],
    },
    {
      code: "REGEX",
      name: "Expressions régulières",
      emoji: "🔎",
      color: "#0ea5e9",
      desc: "Classes, quantificateurs gloutons/paresseux, ancres, groupes nommés, module re (search, fullmatch, finditer, sub) ; lookarounds, drapeaux, ReDoS, grep/sed (BRE, ERE, PCRE), pandas .str et SQL.",
      tags: ["regex", "Python", "re", "grep", "sed", "pandas", "texte"],
      modules: [
        { id: "bases", title: "Classes, quantificateurs, ancres et groupes", badge: "Module 1", desc: "Chaînes brutes, glouton vs paresseux, groupes nommés, choisir entre search, match, fullmatch, findall, sub et split.", file: "Cours/regex/md/0-bases.md" },
        { id: "avance-outils", title: "Lookarounds, performance, pandas et ligne de commande", badge: "Module 2", desc: "Assertions avant/arrière, drapeaux et Unicode, backtracking catastrophique (ReDoS), grep/sed, .str.extract, PostgreSQL.", file: "Cours/regex/md/1-avance-outils.md" },
      ],
    },
    {
      code: "ARCHI",
      name: "Architecture logicielle",
      emoji: "🏛️",
      color: "#8b5cf6",
      desc: "Couplage et cohésion, monolithe modulaire vs microservices, couches et hexagonale (ports et adaptateurs), loi de Conway ; synchrone vs asynchrone, idempotence, outbox, saga, résilience, cache, loi de Little, CAP, architectures de service de modèles ML, ADR.",
      tags: ["architecture", "microservices", "hexagonale", "scalabilité", "cache", "MLOps"],
      modules: [
        { id: "monolithe-hexagonale", title: "Monolithe, microservices, couches et hexagonale", badge: "Module 1", desc: "Qualités non fonctionnelles, monolithe distribué, loi de Conway, inversion des dépendances avec typing.Protocol.", file: "Cours/architecture-logicielle/md/0-monolithe-couches-hexagonale.md" },
        { id: "communication-scalabilite", title: "Communication, scalabilité et architectures data/IA", badge: "Module 2", desc: "Événements, idempotence, outbox, retries avec jitter, répartition de charge, cache-aside, loi de Little, inférence batch/en ligne, lambda/kappa, ADR.", file: "Cours/architecture-logicielle/md/1-communication-scalabilite.md" },
      ],
    },
    {
      code: "WEB",
      name: "Développement web (HTML/CSS/JS)",
      emoji: "🧑‍💻",
      color: "#f97316",
      desc: "HTML sémantique et accessibilité (RGAA, WCAG), cascade et spécificité, modèle de boîte, flexbox, grid, responsive mobile first ; JavaScript moderne comparé à Python, DOM sans XSS, événements et délégation, boucle d'événements, fetch, CORS, GitHub Pages.",
      tags: ["web", "HTML", "CSS", "JavaScript", "accessibilité", "fetch", "GitHub Pages"],
      modules: [
        { id: "html-css", title: "HTML sémantique, accessibilité et CSS responsive", badge: "Module 1", desc: "Balises sémantiques, a11y, cascade et spécificité, box-sizing, flexbox vs grid, media queries et unités relatives.", file: "Cours/web/md/0-html-css.md" },
        { id: "javascript-dom-fetch", title: "JavaScript, DOM, fetch et publication", badge: "Module 2", desc: "JS pour pythonistes, textContent vs innerHTML, délégation d'événements, microtâches, fetch et response.ok, CORS, GitHub Pages.", file: "Cours/web/md/1-javascript-dom-fetch.md" },
      ],
    },
    {
      code: "DEBUG",
      name: "Débogage & logs",
      emoji: "🐞",
      color: "#ef4444",
      desc: "Méthode scientifique de débogage, exemple minimal, lecture de tracebacks (exceptions chaînées), pdb, post-mortem, débogueur VS Code, pièges pandas ; module logging (handlers, rotation, dictConfig, JSON), git bisect, enquête en production (journalctl, kubectl, jq).",
      tags: ["débogage", "logging", "pdb", "git bisect", "Python", "production"],
      modules: [
        { id: "methode-debogueur", title: "Méthode, stack traces et débogueur", badge: "Module 1", desc: "Reproduire, isoler, hypothèse ; lire une traceback de bas en haut ; pdb, breakpoint(), %debug, points d'arrêt conditionnels ; errors='coerce'.", file: "Cours/debogage/md/0-methode-stack-traces-debogueur.md" },
        { id: "logging-bisect", title: "Logging, git bisect et logs en production", badge: "Module 2", desc: "Niveaux, handlers, rotation, logs JSON et request_id, logger.exception, git bisect run, journalctl, kubectl logs --previous, jq.", file: "Cours/debogage/md/1-logging-bisect-production.md" },
      ],
    },
    {
      code: "PERF",
      name: "Performance & profilage",
      emoji: "🚀",
      color: "#f59e0b",
      desc: "Mesurer avant d'optimiser : loi d'Amdahl, timeit, cProfile/pstats, py-spy, flame graphs, tracemalloc, mémoire des DataFrames ; vectorisation NumPy et broadcasting, structures adaptées, lru_cache et joblib, GIL, threads vs processus vs asyncio, Python free-threaded.",
      tags: ["performance", "profilage", "NumPy", "vectorisation", "parallélisme", "mémoire"],
      modules: [
        { id: "mesurer-profiler", title: "Mesurer et profiler (CPU et mémoire)", badge: "Module 1", desc: "Loi d'Amdahl, timeit répété, tottime vs cumtime, flame graphs, tracemalloc, category/downcast/float32, liste noire en O(n·m).", file: "Cours/performance/md/0-mesurer-profiler.md" },
        { id: "vectorisation-parallelisme", title: "Vectorisation, cache et parallélisme", badge: "Module 2", desc: "Boucle Python vs NumPy, broadcasting, deque/heapq/bisect, lru_cache et ses pièges, GIL, ThreadPoolExecutor, asyncio, groupby au lieu d'une boucle.", file: "Cours/performance/md/1-vectorisation-cache-parallelisme.md" },
      ],
    },
    {
      code: "OS",
      name: "Systèmes d'exploitation",
      emoji: "⚙️",
      color: "#64748b",
      desc: "Noyau, modes utilisateur/noyau, appels système et interruptions, processus et threads, fork/exec/zombies, signaux et PID 1, ordonnancement (FCFS, SJF, round robin, CFS, EEVDF) ; mémoire virtuelle, pagination, TLB, swap, OOM, remplacement de pages et anomalie de Belady, conditions de course, mutex, sémaphores, interblocages.",
      tags: ["système d'exploitation", "processus", "threads", "mémoire virtuelle", "concurrence", "Linux"],
      modules: [
        { id: "processus-ordonnancement", title: "Processus, threads, ordonnancement et appels système", badge: "Module 1", desc: "Mode noyau, syscalls, interruptions, PCB, fork/exec/wait, SIGTERM et PID 1, simulations FCFS/SJF/round robin, nice, cgroups.", file: "Cours/systemes-exploitation/md/0-processus-ordonnancement.md" },
        { id: "memoire-concurrence", title: "Mémoire virtuelle et concurrence", badge: "Module 2", desc: "Traduction d'adresse, TLB, défauts de page, OOMKilled (137), FIFO/LRU/OPT et Belady, course reproduite et corrigée, Queue, Coffman, philosophes.", file: "Cours/systemes-exploitation/md/1-memoire-concurrence.md" },
      ],
    },
    {
      code: "VIRT",
      name: "Virtualisation",
      emoji: "🧊",
      color: "#06b6d4",
      desc: "Hyperviseurs de type 1 et 2, VT-x/AMD-V, paravirtualisation et virtio, VM vs conteneurs vs microVM, surallocation ; VirtualBox, Hyper-V et Proxmox en ligne de commande, modes réseau, formats de disque, copie à l'écriture, snapshots, clones, modèles, sauvegardes 3-2-1, Vagrant.",
      tags: ["virtualisation", "hyperviseur", "VM", "Proxmox", "Hyper-V", "conteneurs"],
      modules: [
        { id: "hyperviseurs-conteneurs", title: "Hyperviseurs, VM et conteneurs", badge: "Module 1", desc: "Type 1 vs type 2, traduction binaire, paravirtualisation, VT-x et EPT, namespaces et cgroups, Firecracker, surallocation CPU/RAM/disque.", file: "Cours/virtualisation/md/0-hyperviseurs-vm-conteneurs.md" },
        { id: "gerer-vm", title: "Créer et gérer des VM : réseau, stockage, snapshots, sauvegardes", badge: "Module 2", desc: "VBoxManage, New-VM, qm ; NAT, pont, host-only ; qcow2 et VHDX ; copie à l'écriture simulée ; clones liés, cloud-init ; 3-2-1 ; Vagrant.", file: "Cours/virtualisation/md/1-gerer-vm-reseau-stockage.md" },
      ],
    },
    {
      code: "PWSH",
      name: "Windows & PowerShell",
      emoji: "🪟",
      color: "#2563eb",
      desc: "Windows PowerShell 5.1 vs PowerShell 7, cmdlets Verbe-Nom, Get-Help/Get-Member, pipeline d'objets, CSV et JSON, chemins et pièges d'encodage ; fonctions avancées, validation, -WhatIf, erreurs terminantes, $LASTEXITCODE, modules et Pester, tâches planifiées, services, WSL2.",
      tags: ["PowerShell", "Windows", "automatisation", "scripts", "WSL"],
      modules: [
        { id: "cmdlets-pipeline", title: "Cmdlets, pipeline d'objets, fichiers et encodages", badge: "Module 1", desc: "5.1 vs 7, Get-Command/Help/Member, Where/Select/Group/Measure, Import-Csv en texte, ConvertTo-Json -Depth, UTF-16/ANSI/BOM, comparaison avec Bash.", file: "Cours/powershell/md/0-cmdlets-pipeline-fichiers.md" },
        { id: "scripts-taches-wsl", title: "Scripts, fonctions, erreurs, tâches planifiées, services et WSL", badge: "Module 2", desc: "Stratégie d'exécution, CmdletBinding et ShouldProcess, -ErrorAction Stop, $LASTEXITCODE, modules, Pester, Register-ScheduledTask, Get-WinEvent, WSL2.", file: "Cours/powershell/md/1-scripts-taches-wsl.md" },
      ],
    },
    {
      code: "CLEAN",
      name: "Clean code, refactoring & SOLID",
      emoji: "🧼",
      color: "#10b981",
      desc: "Nommage, fonctions à un seul niveau d'abstraction, clauses de garde, commentaires utiles, code smells et refactorings sous tests de caractérisation, du notebook au module ; SOLID, DRY/KISS/YAGNI, exceptions métier, EAFP vs LBYL, ruff, mypy, pre-commit, clippy.",
      tags: ["clean code", "refactoring", "SOLID", "ruff", "pre-commit", "qualité"],
      modules: [
        { id: "nommage-refactoring", title: "Nommage, fonctions, code smells et refactoring", badge: "Module 1", desc: "Noms qui révèlent l'intention, E/S séparées du calcul, clauses de garde, smells classiques, tests de caractérisation, notebooks.", file: "Cours/clean-code/md/0-nommage-fonctions-refactoring.md" },
        { id: "solid-outils", title: "SOLID, gestion des erreurs, linters et formatters", badge: "Module 2", desc: "Les cinq principes en Python, règle de trois, hiérarchie d'exceptions métier, from e, ruff check/format, mypy, .pre-commit-config.yaml.", file: "Cours/clean-code/md/1-solid-erreurs-outils.md" },
      ],
    },
    {
      code: "PATTERN",
      name: "Design patterns",
      emoji: "🧱",
      color: "#a855f7",
      desc: "Patterns du Gang of Four adaptés à Python : Factory avec registre, Builder et interface fluide, Singleton (et pourquoi l'éviter), Adapter, Decorator et décorateurs Python, Facade ; Strategy, Observer (callbacks), Command (annulation, migrations), Template Method, Iterator, injection de dépendances, anti-patterns.",
      tags: ["design patterns", "conception", "Python", "injection de dépendances", "anti-patterns"],
      modules: [
        { id: "creation-structure", title: "Création et structure", badge: "Module 1", desc: "Fabrique à registre, builder fluide, singleton = module, adaptateur (XGBClassifier), décorateur avec functools.wraps, façade (Pipeline).", file: "Cours/design-patterns/md/0-creation-structure.md" },
        { id: "comportement-injection", title: "Comportement, injection de dépendances et anti-patterns", badge: "Module 2", desc: "Stratégies d'imputation, arrêt précoce par observateur, commandes annulables, générateurs, horloge injectée, God object, marteau doré, patternite.", file: "Cours/design-patterns/md/1-comportement-injection-antipatterns.md" },
      ],
    },
    {
      code: "REVIEW",
      name: "Revue de code & collaboration",
      emoji: "👀",
      color: "#14b8a6",
      desc: "Objectifs réels de la revue, PR petites et bien décrites, checklist de relecture (dont pièges data/ML), Conventional Comments ; messages de commit, Conventional Commits et SemVer, trunk-based vs GitFlow, squash merge, EditorConfig, pre-commit, CI requise, rulesets, CODEOWNERS, Dependabot.",
      tags: ["revue de code", "pull request", "Git", "Conventional Commits", "CI", "collaboration"],
      modules: [
        { id: "objectifs-pr", title: "Objectifs, pull requests et commentaires", badge: "Module 1", desc: "Standard de Google, taille des PR, description pourquoi/quoi/comment vérifier, fuite de données en revue, Conventional Comments.", file: "Cours/revue-de-code/md/0-objectifs-pr-commentaires.md" },
        { id: "conventions-automatisation", title: "Conventions d'équipe et automatisation", badge: "Module 2", desc: "Commits conventionnels et calcul de version, stratégies de branches et de fusion, hook commit-msg, rulesets, CODEOWNERS, Dependabot.", file: "Cours/revue-de-code/md/1-conventions-automatisation.md" },
      ],
    },
    {
      code: "DOC",
      name: "Documentation technique",
      emoji: "📝",
      color: "#0ea5e9",
      desc: "Diátaxis, README qui permet de démarrer, docstrings Google/NumPy avec doctest, Sphinx et MkDocs Material + mkdocstrings, docs-as-code ; diagrammes Mermaid, modèle C4, ADR, OpenAPI avec FastAPI, contrats d'API, CHANGELOG et CONTRIBUTING.",
      tags: ["documentation", "README", "docstrings", "MkDocs", "Mermaid", "ADR", "OpenAPI"],
      modules: [
        { id: "readme-docstrings", title: "README, docstrings et documentation générée", badge: "Module 1", desc: "Quatre types de documentation, README copiable, docstrings comme contrat, doctest en CI, mkdocs.yml, publication.", file: "Cours/documentation/md/0-readme-docstrings-generation.md" },
        { id: "schemas-adr-api", title: "Schémas Mermaid, ADR et documentation d'API", badge: "Module 2", desc: "Flowchart, séquence, entité-association, C4, ADR jamais réécrits, OpenAPI riche avec Field et responses, Keep a Changelog.", file: "Cours/documentation/md/1-schemas-adr-api.md" },
      ],
    },
    {
      code: "DEVENV",
      name: "Environnement de dev & productivité",
      emoji: "⌨️",
      color: "#6366f1",
      desc: "Raccourcis VS Code, multi-curseur, réglages d'espace de travail, launch.json avec debugpy, WSL, Remote SSH, Dev Containers, terminal efficace (historique, alias, fzf, ripgrep) ; venv, pip-tools, uv, conda-forge, fichiers de verrouillage, variables d'environnement, secrets et rotation, dotfiles.",
      tags: ["VS Code", "terminal", "uv", "environnements virtuels", "secrets", "dotfiles"],
      modules: [
        { id: "vscode-terminal", title: "VS Code, débogueur intégré et terminal efficace", badge: "Module 1", desc: "F2, Ctrl+Shift+P, multi-curseur, .vscode/settings.json, launch.json (module, envFile), devcontainer.json, alias, fzf, ripgrep.", file: "Cours/environnement-dev/md/0-vscode-debogueur-terminal.md" },
        { id: "environnements-secrets", title: "Environnements Python, secrets et dotfiles", badge: "Module 2", desc: "Déclaré vs verrouillé, uv add/sync/run, conda-forge et licence Anaconda, configuration par l'environnement, révoquer un secret, chezmoi, winget.", file: "Cours/environnement-dev/md/1-environnements-secrets-dotfiles.md" },
      ],
    },
    {
      code: "UML",
      name: "Modélisation & conception (UML)",
      emoji: "📐",
      color: "#f43f5e",
      desc: "Besoins fonctionnels et non fonctionnels, cas d'utilisation (include, extend, description textuelle), diagrammes de classes (multiplicités, composition, héritage) et traduction en Python ; diagrammes de séquence et d'activité, MCD/MLD, règles de passage, héritage en base, normalisation, PlantUML.",
      tags: ["UML", "modélisation", "diagramme de classes", "Merise", "SQL", "conception"],
      modules: [
        { id: "cas-utilisation-classes", title: "Besoins, cas d'utilisation et diagrammes de classes", badge: "Module 1", desc: "Besoins vérifiables, include vs extend, scénarios alternatifs, associations et multiplicités, agrégation vs composition, dataclasses.", file: "Cours/uml/md/0-cas-utilisation-classes.md" },
        { id: "sequence-donnees", title: "Séquence, activité et du modèle au schéma de données", badge: "Module 2", desc: "Messages synchrones et asynchrones, fragments, fork/join, Merise vs UML, règles de passage, trois stratégies d'héritage, contraintes SQLite, 3NF.", file: "Cours/uml/md/1-sequence-activite-donnees.md" },
      ],
    },
    // Matières codées sur-mesure : seule l'antisèche est générée depuis le Markdown.
    {
      code: "MATH",
      name: "Mathématiques",
      emoji: "∑",
      color: "#6c8cff",
      page: "matieres/mathematiques/index.html",
      desc: "Maths pour la Data, le Big Data & l'IA : logique, matrices, combinatoire, probas, stats, optimisation, graphes, information.",
      tags: ["Matrices", "Combinatoire", "Probas", "Optimisation"],
      aide: "Cours/mathematiques/md/aide.md",
    },
    {
      code: "DATA",
      name: "Python & Data Science",
      emoji: "🐍",
      color: "#3b82f6",
      page: "matieres/python/index.html",
      desc: "Python avancé puis la stack data : NumPy, Pandas, visualisation, feature engineering, scikit-learn.",
      tags: ["Pandas", "NumPy", "scikit-learn"],
      aide: "Cours/python/md/aide.md",
    },
    {
      code: "SQL",
      name: "Bases de données",
      emoji: "🧮",
      color: "#22c3a6",
      page: "matieres/sql/index.html",
      desc: "SQL de A à Z : SELECT, NULL, agrégation, jointures, sous-requêtes, fenêtrage, DML, transactions & index.",
      tags: ["SQL", "Jointures", "Window functions"],
      aide: "Cours/sql/md/aide.md",
    },
  ],
};
