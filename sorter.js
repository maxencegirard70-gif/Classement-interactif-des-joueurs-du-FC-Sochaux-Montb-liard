
/* FCSM PLAYER SORTER
   Moteur de préférences indirectes
   - Aucun système de points
   - Égalités directes
   - Départages indirects
   - Rangs partagés
   - Détection des cycles contradictoires
*/

export function createSession(players, savedAnswers = []) {
  let answers = [...savedAnswers];

  function pairKey(a, b) {
    return [a.id, b.id].sort().join("|");
  }

  function analyze() {
    const n = players.length;
    const index = new Map(players.map((p, i) => [p.id, i]));

    const reach = Array.from(
      { length: n },
      () => Array(n).fill(false)
    );

    const ties = new Set();

    for (const answer of answers) {
      const i = index.get(answer.a.id);
      const j = index.get(answer.b.id);

      if (i === undefined || j === undefined) continue;

      if (answer.choice === "a") {
        reach[i][j] = true;
      } else if (answer.choice === "b") {
        reach[j][i] = true;
      } else if (answer.choice === "tie") {
        ties.add(pairKey(answer.a, answer.b));
      }
    }

    // Fermeture transitive :
    // A > B et B > C impliquent A > C.
    for (let k = 0; k < n; k++) {
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          if (reach[i][k] && reach[k][j]) {
            reach[i][j] = true;
          }
        }
      }
    }

    // Détection des préférences contradictoires.
    const cycleNodes = new Set();

    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        if (reach[i][j] && reach[j][i]) {
          cycleNodes.add(players[i].id);
          cycleNodes.add(players[j].id);
        }
      }
    }

    if (cycleNodes.size) {
      const conflictingAnswer = [...answers].reverse().find(
        answer =>
          answer.choice !== "tie" &&
          cycleNodes.has(answer.a.id) &&
          cycleNodes.has(answer.b.id)
      );

      return {
        conflict: true,
        duel: conflictingAnswer
          ? { a: conflictingAnswer.a, b: conflictingAnswer.b }
          : {
              a: players.find(p => cycleNodes.has(p.id)),
              b: players.find(p => cycleNodes.has(p.id) &&
                p.id !== [...cycleNodes][0])
            }
      };
    }

    // Recherche du prochain duel réellement nécessaire.
    // Une préférence indirecte suffit à éviter un nouveau duel.
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const a = players[i];
        const b = players[j];

        if (reach[i][j] || reach[j][i]) continue;
        if (ties.has(pairKey(a, b))) continue;

        return {
          done: false,
          duel: { a, b }
        };
      }
    }

    // Classement par niveaux de préférence.
    // Chaque niveau regroupe les joueurs qui ne sont
    // devancés par aucun joueur restant.
    const remaining = new Set(players.map((p, i) => i));
    const ranking = [];
    let position = 1;

    while (remaining.size) {
      const level = [];

      for (const i of remaining) {
        let hasPredecessor = false;

        for (const j of remaining) {
          if (reach[j][i]) {
            hasPredecessor = true;
            break;
          }
        }

        if (!hasPredecessor) {
          level.push(i);
        }
      }

      // Sécurité supplémentaire contre un cycle.
      if (!level.length) {
        return {
          conflict: true,
          done: false,
          duel: null
        };
      }

      level.sort((a, b) => a - b);

      for (const i of level) {
        ranking.push({
          rank: position,
          player: players[i]
        });
        remaining.delete(i);
      }

      position += level.length;
    }

    return {
      done: true,
      ranking
    };
  }

  function getState() {
    const result = analyze();

    return {
      ...result,
      answers: [...answers],
      comparisons: answers.length,
      totalPlayers: players.length
    };
  }

  function choose(choice) {
    if (!["a", "b", "tie"].includes(choice)) {
      throw new Error("Choix invalide");
    }

    const state = analyze();

    if (state.done || !state.duel) {
      throw new Error("Aucun duel disponible");
    }

    const key = pairKey(state.duel.a, state.duel.b);

    // Si un cycle est détecté, le dernier choix impliqué
    // peut être corrigé directement.
    if (state.conflict) {
      const previous = [...answers].reverse().find(
        answer => pairKey(answer.a, answer.b) === key
      );

      if (previous) {
        previous.choice = choice;
        return getState();
      }
    }

    answers.push({
      a: state.duel.a,
      b: state.duel.b,
      choice
    });

    return getState();
  }

  function undo() {
    if (answers.length) answers.pop();
    return getState();
  }

  function reset() {
    answers = [];
    return getState();
  }

  return {
    getState,
    choose,
    undo,
    reset
  };
}
